from pathlib import Path
from PIL import Image
import numpy as np, json, zipfile, hashlib, re
root=Path('/mnt/data/rc3758_work'); assets=root/'assets'; src=root/'src/engine/bootstrap-assets.js'; data=src.read_text(); manifest=json.loads((assets/'manifest.json').read_text()); mapping=json.loads((root/'docs/RC37.58-vfx-mapping.json').read_text()); layouts=json.loads((root/'docs/RC37.58-vfx-layout.json').read_text()); clips=json.loads(re.search(r'var VFX_CLIPS = (\{[^\n]+\});',data).group(1)); z=zipfile.ZipFile('/mnt/data/fireball.zip'); p=zipfile.ZipFile('/mnt/data/magic-missile.zip')
# Source art, preserving stable untrimmed canvas and the full animation sequence.
# hue tint applied by blending RGB with luminance-preserving target; alpha untouched.
select={
'cleave':('sword-slash',(.95,.32,.24),False), 'cross':('double-slash',(.30,.95,.86),False), 'shadow':('dagger-flurry',(.68,.43,1),False),'dagger':('dagger-flurry',(.68,.43,1),False),'quickdraw':('sword-slash',(.35,.94,.88),False),'shield':('blunt-hit',(.38,.65,1),False),'control':('heavy-landing',None,False),'fire':('fire-ring',None,False),'holy':('heal-aoe',(1,.88,.54),False),'song':('mana-burst',(1,.48,.43),False),'snare':('thorns',(.65,.82,.35),False),'hit':('hit-spark',None,False),'crit':('crit-hit',None,False),'parry':('parry',(.55,.81,1),False),'bullet_impact':('bullet-impact',None,False),'fire_impact':('small-explosion',None,False),'revive':('resurrection',None,False),'barrier':('divine-shield',(.52,.72,1),True),'aegis':('divine-shield',(.52,.72,1),False),'field_fire':('fire-ring',None,True),'field_holy':('heal-aoe',(1,.88,.54),True),'cast_fire':('spell-charge',(1,.48,.18),False),'cast_holy':('blessing',None,False),'cast_song':('spell-charge',(1,.53,.47),False),'cast_warrior':('spin-slash',(1,.4,.29),False),'cast_swordsman':('double-slash',(.35,.94,.88),False),'landing':('heavy-landing',None,False),'holy_impact':('smite',None,False),'song_impact':('mana-burst',(1,.48,.43),False),'orb':('fireball',None,True),'arrow':('arrow',None,True),'bullet':('bullet-tracer',None,True),'tracer':('bullet-tracer',None,True),'fire_arrow':('arrow',(1,.58,.22),True),'fire_bullet':('bullet-tracer',(1,.58,.22),True)}
anchors={'cleave':(.5,.5),'quickdraw':(.5,.5),'fire':(.5,.65),'holy':(.5,.72),'field_fire':(.5,.65),'field_holy':(.5,.72),'revive':(.5,.82),'snare':(.5,.8),'landing':(.5,.74),'control':(.5,.74),'holy_impact':(.5,.8),'cast_holy':(.5,.8),'orb':(.83,.5),'arrow':(.89,.5),'fire_arrow':(.89,.5),'bullet':(.92,.5),'tracer':(.92,.5),'fire_bullet':(.92,.5)}
for key,(name,tint,loop) in select.items():
 d=json.loads(z.read(name+'.json')); sheet=Image.open(p.open(d['meta']['image'])).convert('RGBA'); frames=d['frames']; pics=[]; durations=[]
 # 30fps on short clips; 15fps on long ones, without dropping any portion of source timeline.
 stride=1 if len(frames)<=55 else 2
 for i in range(0,len(frames),stride):
  f=frames[i]; r=f['frame']; assert not f['rotated'] and not f['trimmed']; x,y,w,h=[r[k] for k in ('x','y','w','h')];assert x+w<=sheet.width and y+h<=sheet.height
  im=sheet.crop((x,y,x+w,y+h));
  if tint:
   a=np.array(im); rgb=a[:,:,:3].astype(float); v=rgb.max(axis=2)/255.; strength=(rgb.max(axis=2)-rgb.min(axis=2))/255.; t=np.array(tint); color=255*v[:,:,None]*(1-strength[:,:,None]*(1-t)); a[:,:,:3]=np.clip(color,0,255).astype('uint8'); im=Image.fromarray(a)
  pics.append(im);durations.append(sum(f['duration'] for f in frames[i:i+stride]))
 data=re.sub(r'^    '+re.escape(key)+r'(?:_\d+)?: "__SHADOW_ASSET_vfx/rc3757/[^\n]+\n','',data,flags=re.M)
 for mid,m in list(manifest.items()):
  if re.fullmatch(r'vfx/rc3757/'+re.escape(key)+r'(?:_\d+)?\.png',m['file']):
   (assets/m['file']).unlink(missing_ok=True);del manifest[mid]
 # Peak still for non-animated use; source frame order never shifted.
 peak=max(range(len(pics)),key=lambda i:sum(pics[i].getchannel('A').histogram()[128:]))
 entries=[]
 for suffix,im in [('',pics[peak])]+[(f'_{i}',im) for i,im in enumerate(pics)]:
  nameout=key+suffix; file=f'vfx/rc3757/{nameout}.png'; path=assets/file; im.save(path,compress_level=3); mid='vfx59_'+nameout;manifest[mid]={'file':file,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'width':im.width,'height':im.height,'mode':'RGBA'};entries.append(f'    {nameout}: "__SHADOW_ASSET_{file}__",\n')
 data=data.replace('var combatArtTextures = {','var combatArtTextures = {\n'+''.join(entries),1)
 total=sum(durations); ends=[];t=0
 for dur in durations:t+=dur;ends.append(round(t/total,6))
 w,h=pics[0].size; boxes=[im.getchannel('A').point(lambda v:255 if v>=12 else 0).getbbox() for im in pics];boxes=[b for b in boxes if b];x0=min(b[0] for b in boxes);y0=min(b[1] for b in boxes);x1=max(b[2] for b in boxes);y1=max(b[3] for b in boxes);ax,ay=anchors.get(key,(.5,.5));layouts[key]={'w':x1-x0,'h':y1-y0,'ox':round((x0+(x1-x0)*ax)/w,6),'oy':round((y0+(y1-y0)*ay)/h,6),'tw':w,'th':h}; clips[key]={'ends':ends,'ms':round(total),'loop':loop,'aspect':w/h,'smooth':True,'peak':round((ends[peak]+(ends[peak-1] if peak else 0))/2,6)}; mapping[key]={'source':'matched original JSON+PNG: '+name,'frames':len(pics),'native_ms':round(total),'loop':loop,'crop':[0,0,w,h]}
data=re.sub(r'var VFX_CLIPS = \{[^\n]+\};','var VFX_CLIPS = '+json.dumps(clips,separators=(',',':'))+';',data,count=1);data=re.sub(r'var VFX_LAYOUT = \{[^\n]+\};','var VFX_LAYOUT = '+json.dumps(layouts,separators=(',',':'))+';',data,count=1);src.write_text(data);(assets/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(root/'docs/RC37.58-vfx-mapping.json').write_text(json.dumps(mapping,indent=2)+'\n');(root/'docs/RC37.58-vfx-layout.json').write_text(json.dumps(layouts,indent=2)+'\n');print(len(select),sum(m['frames'] for m in mapping.values()), 'frames')
