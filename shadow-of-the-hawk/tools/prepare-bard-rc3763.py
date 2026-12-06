from pathlib import Path
from PIL import Image
import numpy as np, json, zipfile, hashlib, re
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; src=root/'src/engine/bootstrap-assets.js'; data=src.read_text(); manifest=json.loads((assets/'manifest.json').read_text()); mapping=json.loads((root/'docs/RC37.58-vfx-mapping.json').read_text()); layouts=json.loads((root/'docs/RC37.58-vfx-layout.json').read_text()); clips=json.loads(re.search(r'var VFX_CLIPS = (\{[^\n]+\});',data).group(1)); z=zipfile.ZipFile('/mnt/data/fireball.zip'); p=zipfile.ZipFile('/mnt/data/magic-missile.zip')
# Source art only. Warm coral hue with a pale highlight, preserving alpha and source luminance.
select={'field_song':('heal-aoe',True,(.5,.74)), 'song':('sunburst',False,(.5,.5)), 'song_impact':('hit-spark',False,(.5,.5)), 'song_buff':('halo',True,(.5,.55))}
for key,(name,loop,anchor) in select.items():
 d=json.loads(z.read(name+'.json')); sheet=Image.open(p.open(d['meta']['image'])).convert('RGBA'); frames=d['frames']; pics=[]; durations=[]
 for f in frames:
  r=f['frame']; x,y,w,h=[r[k] for k in ('x','y','w','h')]; assert not f['rotated'] and not f['trimmed']; im=sheet.crop((x,y,x+w,y+h)); a=np.array(im); rgb=a[:,:,:3].astype(float)/255.; v=rgb.max(axis=2); sat=v-rgb.min(axis=2); # coral shadows, warm white peak, no gray/pink flattening
  weight=np.clip(sat*1.35,0,1); target=np.array([1.,.55,.42]); a[:,:,:3]=np.round(255*v[:,:,None]*(1-weight[:,:,None]*(1-target))).clip(0,255).astype('uint8'); pics.append(Image.fromarray(a));durations.append(f['duration'])
 data=re.sub(r'^    '+re.escape(key)+r'(?:_\d+)?: "__SHADOW_ASSET_vfx/rc3757/[^\n]+\n','',data,flags=re.M)
 for mid,m in list(manifest.items()):
  if re.fullmatch(r'vfx/rc3757/'+re.escape(key)+r'(?:_\d+)?\.png',m['file']): (assets/m['file']).unlink(missing_ok=True);del manifest[mid]
 peak=max(range(len(pics)),key=lambda i:sum(pics[i].getchannel('A').histogram()[128:])); entries=[]
 for suffix,im in [('',pics[peak])]+[(f'_{i}',im) for i,im in enumerate(pics)]:
  nm=key+suffix;file=f'vfx/rc3757/{nm}.png';path=assets/file;im.save(path,compress_level=3);manifest['vfx63_'+nm]={'file':file,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'width':im.width,'height':im.height,'mode':'RGBA'};entries.append(f'    {nm}: "__SHADOW_ASSET_{file}__",\n')
 data=data.replace('var combatArtTextures = {','var combatArtTextures = {\n'+''.join(entries),1)
 total=sum(durations); ends=[]; t=0
 for dur in durations:t+=dur;ends.append(round(t/total,6))
 w,h=pics[0].size; boxes=[im.getchannel('A').point(lambda v:255 if v>=12 else 0).getbbox() for im in pics]; boxes=[b for b in boxes if b]; x0=min(b[0] for b in boxes);y0=min(b[1] for b in boxes);x1=max(b[2] for b in boxes);y1=max(b[3] for b in boxes);ax,ay=anchor; layouts[key]={'w':x1-x0,'h':y1-y0,'ox':round((x0+(x1-x0)*ax)/w,6),'oy':round((y0+(y1-y0)*ay)/h,6),'tw':w,'th':h}; clips[key]={'ends':ends,'ms':round(total),'loop':loop,'aspect':w/h,'smooth':True,'peak':round((ends[peak]+(ends[peak-1] if peak else 0))/2,6)};mapping[key]={'source':'matched original JSON+PNG: '+name,'frames':len(pics),'native_ms':round(total),'loop':loop,'crop':[0,0,w,h]}
 print(key,len(pics),w,h,peak,clips[key]['peak'])
data=re.sub(r'var VFX_CLIPS = \{[^\n]+\};','var VFX_CLIPS = '+json.dumps(clips,separators=(',',':'))+';',data,count=1);data=re.sub(r'var VFX_LAYOUT = \{[^\n]+\};','var VFX_LAYOUT = '+json.dumps(layouts,separators=(',',':'))+';',data,count=1);src.write_text(data);(assets/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(root/'docs/RC37.58-vfx-mapping.json').write_text(json.dumps(mapping,indent=2)+'\n');(root/'docs/RC37.58-vfx-layout.json').write_text(json.dumps(layouts,indent=2)+'\n')
