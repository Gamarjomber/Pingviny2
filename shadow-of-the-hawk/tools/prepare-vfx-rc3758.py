#!/usr/bin/env python3
"""Import selected matched Aseprite sheets; derive stable clip-wide visible bounds and pivots."""
from pathlib import Path
from PIL import Image
import json, zipfile, hashlib, io, re, sys
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; base=assets/'vfx/rc3757'; src=root/'src/engine/bootstrap-assets.js'; data=src.read_text(); manifest=json.loads((assets/'manifest.json').read_text()); mapping=json.loads((root/'docs/RC37.57-vfx-mapping.json').read_text()); clips=json.loads(re.search(r'var VFX_CLIPS = (\{[^\n]+\});',data).group(1)); z=zipfile.ZipFile(sys.argv[1]); p=zipfile.ZipFile(sys.argv[2]);
# Keep original chunky melee/field art; flight is improved by the matched original sheets.
imports={'orb':('fireball',2,False),'arrow':('arrow',2,False),'fire_arrow':('arrow',2,True),'bullet':('bullet-tracer',2,False),'fire_bullet':('bullet-tracer',2,True),'tracer':('bullet-tracer',2,False)}
# same stable coordinate canvas for every frame; sample at 15fps, preserving elapsed clip time.
for key,(name,stride,warm) in imports.items():
 d=json.loads(z.read(name+'.json')); sheet=Image.open(p.open(d['meta']['image'])).convert('RGBA'); frames=d['frames']; pics=[]; durations=[]
 for i in range(0,len(frames),stride):
  f=frames[i]; r=f['frame']; assert not f['rotated'] and not f['trimmed']; x,y,w,h=[r[k] for k in ('x','y','w','h')];assert x+w<=sheet.width and y+h<=sheet.height
  im=sheet.crop((x,y,x+w,y+h));im=im.resize((w//2,h//2),Image.Resampling.NEAREST)
  if warm:
   import numpy as np
   a=np.array(im); l=(.25*a[:,:,0]+.55*a[:,:,1]+.20*a[:,:,2]); a[:,:,0]=np.minimum(255,l*1.65+32);a[:,:,1]=np.minimum(255,l*.78+12);a[:,:,2]=np.minimum(255,l*.32+4);im=Image.fromarray(a)
  pics.append(im);durations.append(sum(f['duration'] for f in frames[i:i+stride]))
 # Remove previous marker entries and old frames for this key; re-register.
 data=re.sub(r'^    '+re.escape(key)+r'(?:_\d+)?: "__SHADOW_ASSET_vfx/rc3757/[^\n]+\n','',data,flags=re.M)
 for mid,m in list(manifest.items()):
  if re.fullmatch(r'vfx/rc3757/'+re.escape(key)+r'(?:_\d+)?\.png',m['file']):
   (assets/m['file']).unlink(missing_ok=True);del manifest[mid]
 entries=[]
 for suffix,im in [('',pics[0])]+[(f'_{i}',im) for i,im in enumerate(pics)]:
  nameout=key+suffix; file=f'vfx/rc3757/{nameout}.png'; path=assets/file; im.save(path,optimize=True); mid='vfx58_'+nameout;manifest[mid]={'file':file,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'width':im.width,'height':im.height,'mode':'RGBA'};entries.append(f'    {nameout}: "__SHADOW_ASSET_{file}__",\n')
 data=data.replace('var combatArtTextures = {','var combatArtTextures = {\n'+''.join(entries),1)
 total=sum(durations); ends=[];t=0
 for dur in durations:t+=dur;ends.append(round(t/total,6))
 clips[key]={'ends':ends,'ms':round(total),'loop':True,'aspect':pics[0].width/pics[0].height};mapping[key]={'source':'matched JSON+PNG: '+name,'frames':len(pics),'native_ms':round(total),'loop':True,'crop':[0,0,pics[0].width,pics[0].height]}
# Each clip uses one stable visible box, NEVER frame-by-frame centering (would introduce jitter).
anchors={'arrow':(.89,.50),'fire_arrow':(.89,.50),'bullet':(.92,.50),'tracer':(.92,.50),'fire_bullet':(.92,.50),'orb':(.83,.50),'holy_bolt':(.88,.50),'sound':(.80,.50),'spear':(.92,.50),'shot':(.18,.50),'cast_gunner':(.18,.50),'meteor':(.52,.89),'field_fire':(.50,.78),'fire':(.50,.62),'holy':(.50,.84),'field_holy':(.50,.70),'field_song':(.50,.78),'song':(.50,.58),'field_trap':(.50,.73),'snare':(.50,.78),'cast_holy':(.50,.78),'cast_song':(.50,.75),'revive':(.50,.84),'levelup':(.50,.78),'campfire':(.50,.90),'landing':(.50,.68),'split':(.50,.68),'rejoin':(.50,.68),'dash':(.50,.65)}
layouts={}
for key,m in mapping.items():
 images=[Image.open(base/f'{key}_{i}.png').convert('RGBA') for i in range(m['frames'])];w,h=images[0].size;assert all(im.size==(w,h) for im in images)
 boxes=[im.getchannel('A').point(lambda v:255 if v>=12 else 0).getbbox() for im in images];boxes=[b for b in boxes if b];assert boxes,key
 x0=min(b[0] for b in boxes);y0=min(b[1] for b in boxes);x1=max(b[2] for b in boxes);y1=max(b[3] for b in boxes);ax,ay=anchors.get(key,(.5,.5));
 layouts[key]={'w':x1-x0,'h':y1-y0,'ox':round((x0+(x1-x0)*ax)/w,6),'oy':round((y0+(y1-y0)*ay)/h,6),'tw':w,'th':h}
# Ground impact anchor is measured on the first actual explosion frame (6), not the trailing smoke envelope.
 im=None
 if key=='meteor':
  im=images[6]; bb=im.getchannel('A').point(lambda v:255 if v>=32 else 0).crop((0,int(h*.70),w,h)).getbbox();assert bb;layouts[key]['ox']=round((bb[0]+bb[2])/2/w,6);layouts[key]['oy']=round((int(h*.70)+bb[3]-2)/h,6)
data=re.sub(r'var VFX_CLIPS = \{[^\n]+\};','var VFX_CLIPS = '+json.dumps(clips,separators=(',',':'))+';\nvar VFX_LAYOUT = '+json.dumps(layouts,separators=(',',':'))+';',data,count=1)
src.write_text(data);(assets/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(root/'docs/RC37.58-vfx-mapping.json').write_text(json.dumps(mapping,indent=2)+'\n');(root/'docs/RC37.58-vfx-layout.json').write_text(json.dumps(layouts,indent=2)+'\n');print(len(mapping),sum(m['frames'] for m in mapping.values()), 'frames',layouts['meteor'])
