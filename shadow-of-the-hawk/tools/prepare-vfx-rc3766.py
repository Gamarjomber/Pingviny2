from pathlib import Path
from PIL import Image
import numpy as np, json, zipfile, hashlib, re
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; src=root/'src/engine/bootstrap-assets.js'; data=src.read_text(); manifest=json.loads((assets/'manifest.json').read_text()); mapping=json.loads((root/'docs/RC37.58-vfx-mapping.json').read_text()); layouts=json.loads((root/'docs/RC37.58-vfx-layout.json').read_text()); clips=json.loads(re.search(r'var VFX_CLIPS = (\{[^\n]+\});',data).group(1)); z=zipfile.ZipFile('/mnt/data/fireball.zip'); p=zipfile.ZipFile('/mnt/data/magic-missile.zip')
# Source art, preserving stable untrimmed canvas and the full animation sequence.
# hue tint applied by blending RGB with luminance-preserving target; alpha untouched.
select={
'warrior_spin':('spin-slash',(.98,.45,.29),False), 'knight_bash':('blunt-hit',None,False), 'samurai_arc':('sword-slash',(.38,.93,.83),False), 'hunter_volley':('arrow-shot',None,False), 'mage_tornado':('fire-tornado',None,False), 'mage_breath':('fire-breath',None,False), 'holy_pillar':('holy-pillar',None,False), 'rifle_skill':('pistol-shots',None,False), 'bard_burst':('sunburst',(1,.54,.43),False), 'rogue_flurry':('dagger-flurry',(.67,.45,.92),False), 'sound':('arcane-missiles',(1,.52,.43),True)}
anchors={'warrior_spin':(.5,.5),'mage_breath':(.07,.5),'hunter_volley':(.15,.5),'rifle_skill':(.1,.5),'holy_pillar':(.5,.95),'mage_tornado':(.5,.9),'sound':(.85,.5)}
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
