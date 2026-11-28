"""Re-import source clips; preserve every frame, source durations and RGBA alpha."""
from pathlib import Path
from PIL import Image
import numpy as np, json, zipfile, hashlib, re
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; src=root/'src/engine/bootstrap-assets.js'; data=src.read_text(); manifest=json.loads((assets/'manifest.json').read_text()); mapping=json.loads((root/'docs/RC37.58-vfx-mapping.json').read_text()); layouts=json.loads((root/'docs/RC37.58-vfx-layout.json').read_text()); clips=json.loads(re.search(r'var VFX_CLIPS = (\{[^\n]+\});',data).group(1)); z=zipfile.ZipFile('/mnt/data/fireball.zip'); p=zipfile.ZipFile('/mnt/data/magic-missile.zip'); foundry=zipfile.ZipFile('/mnt/data/pvfx-foundry-thirteen-spritesheets.zip')
# palette uses maximum channel as brightness, preserves neutral hot cores, never changes alpha
select={
 'warrior_spin':('spin-slash',(1,.53,.24),False,(.5,.5)),
 'cleave':('sword-slash',(1,.58,.31),False,(.5,.5)),
 'cast_warrior':('spin-slash',(1,.53,.24),False,(.5,.5)),
 'knight_bash':('melee/shield-bash',None,False,None),
 'holy':('heal-aoe',(1,.86,.49),False,(.5,.82)),
 'field_holy':('heal-aoe',(1,.86,.49),True,(.5,.82)),
 'heal_rise':('blessing',None,False,(.5,.94)),
 'holy_pillar':('holy/holy-heal',None,False,None),
 'cast_holy':('blessing',None,False,(.5,.94)),
 'fire_impact':('projectiles/fireball-impact',None,False,None),
 'cross':('double-slash',(.40,1,.86),False,(.5,.5)),
 'song_impact':('hit-spark',(1,.50,.38),False,(.5,.5)),
}
for key,(name,tint,loop,anchor) in select.items():
 pics=[]; durations=[]; pivot=None
 if '/' in name:
  prefix=f'effects/{name}/lit/grid/';d=json.loads(foundry.read(prefix+'manifest.json')); sheet=Image.open(foundry.open(prefix+'sprite-sheet.png')).convert('RGBA');pivot=d['pivot']; frames=d['frames'];
  # Projectile contact starts at the explosion; flight already has an independent renderer.
  if key=='fire_impact':frames=frames[5:]
  for f in frames:
   r=f['sheet'];x,y,w,h=[r[k] for k in ('x','y','width','height')];pics.append(sheet.crop((x,y,x+w,y+h)));durations.append(f['duration']['numerator_ms']/f['duration']['denominator'])
 else:
  d=json.loads(z.read(name+'.json'));sheet=Image.open(p.open(d['meta']['image'])).convert('RGBA')
  for f in d['frames']:
   r=f['frame'];assert not f['rotated'] and not f['trimmed'];x,y,w,h=[r[k] for k in ('x','y','w','h')];assert x+w<=sheet.width and y+h<=sheet.height;pics.append(sheet.crop((x,y,x+w,y+h)));durations.append(f['duration'])
 if tint:
  for i,im in enumerate(pics):
   a=np.array(im);rgb=a[:,:,:3].astype(float)/255.;v=rgb.max(axis=2);sat=(v-rgb.min(axis=2))/np.maximum(v,1e-5);mix=np.maximum(sat,.5*(1-v));col=v[:,:,None]*(1-mix[:,:,None]*(1-np.array(tint)));a[:,:,:3]=np.clip(col*255,0,255).astype('uint8');pics[i]=Image.fromarray(a)
 data=re.sub(r'^    '+re.escape(key)+r'(?:_\d+)?: "__SHADOW_ASSET_vfx/rc3757/[^\n]+\n','',data,flags=re.M)
 for mid,m in list(manifest.items()):
  if re.fullmatch(r'vfx/rc3757/'+re.escape(key)+r'(?:_\d+)?\.png',m['file']): (assets/m['file']).unlink(missing_ok=True);del manifest[mid]
 # prefer bright visible contact rather than broad smoke tail for peak timing
 peak=max(range(len(pics)),key=lambda i:float((np.array(pics[i])[:,:,3].astype(float)*(np.array(pics[i])[:,:,:3].max(axis=2)/255.)**2).sum()))
 entries=[]
 for suffix,im in [('',pics[peak])]+[(f'_{i}',im) for i,im in enumerate(pics)]:
  nameout=key+suffix;file=f'vfx/rc3757/{nameout}.png';path=assets/file;im.save(path,compress_level=3);manifest['vfx59_'+nameout]={'file':file,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'width':im.width,'height':im.height,'mode':'RGBA'};entries.append(f'    {nameout}: "__SHADOW_ASSET_{file}__",\n')
 data=data.replace('var combatArtTextures = {','var combatArtTextures = {\n'+''.join(entries),1)
 total=sum(durations);ends=[];t=0
 for dur in durations:t+=dur;ends.append(round(t/total,6))
 w,h=pics[0].size;boxes=[im.getchannel('A').point(lambda v:255 if v>=12 else 0).getbbox() for im in pics];boxes=[b for b in boxes if b];x0=min(b[0] for b in boxes);y0=min(b[1] for b in boxes);x1=max(b[2] for b in boxes);y1=max(b[3] for b in boxes)
 if pivot:ox,oy=pivot[0]/w,pivot[1]/h
 else:ax,ay=anchor;ox,oy=(x0+(x1-x0)*ax)/w,(y0+(y1-y0)*ay)/h
 layouts[key]={'w':x1-x0,'h':y1-y0,'ox':round(ox,6),'oy':round(oy,6),'tw':w,'th':h};clips[key]={'ends':ends,'ms':round(total),'loop':loop,'aspect':w/h,'smooth':True,'peak':round((ends[peak]+(ends[peak-1] if peak else 0))/2,6)};mapping[key]={'source':('Foundry lit: ' if '/' in name else 'matched original JSON+PNG: ')+name,'frames':len(pics),'native_ms':round(total),'loop':loop,'crop':[0,0,w,h]};print(key,name,len(pics),peak)
data=re.sub(r'var VFX_CLIPS = \{[^\n]+\};','var VFX_CLIPS = '+json.dumps(clips,separators=(',',':'))+';',data,count=1);data=re.sub(r'var VFX_LAYOUT = \{[^\n]+\};','var VFX_LAYOUT = '+json.dumps(layouts,separators=(',',':'))+';',data,count=1);src.write_text(data);(assets/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(root/'docs/RC37.58-vfx-mapping.json').write_text(json.dumps(mapping,indent=2)+'\n');(root/'docs/RC37.58-vfx-layout.json').write_text(json.dumps(layouts,indent=2)+'\n')
