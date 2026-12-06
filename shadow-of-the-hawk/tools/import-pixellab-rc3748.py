from pathlib import Path
from zipfile import ZipFile
from PIL import Image
import numpy as np, io, json, re, hashlib, struct, base64, sys
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; raw=root/'art-source/pixellab-rc3748';raw.mkdir(parents=True,exist_ok=True)
# Reviewed source indices in the supplied ZIP's sorted listing, contact frame zero-based.
# Keep all actual frames except gunner aiming: the purported marching sheet fires on frame 3.
selections={
0:('mage','skill_hold',4),1:('mage','down',0),2:('mage','basic_hold',6),3:('mage','idle',0),4:('mage','skill_move',7),5:('mage','basic_move',6),
6:('archer','basic_move',7),7:('archer','down',0),8:('archer','f_trap',5),
9:('gunner','f_aim',2),10:('gunner','f_exit',0),12:('gunner','f_fire',3),13:('gunner','down',0),14:('gunner','basic_hold',4),15:('gunner','idle',0),16:('gunner','basic_move',4),
17:('knight','f_enter',0),18:('knight','idle',0),19:('knight','basic_move',5),22:('knight','skill_move',4),23:('knight','down',0),24:('knight','skill_hold',4),25:('knight','basic_hold',5),
27:('rogue','basic_move',3),28:('rogue','idle',0),29:('rogue','basic_hold',2),30:('rogue','f_feint',0),31:('rogue','down',0),32:('rogue','skill_move',3),
34:('swordsman','skill_move',3),35:('swordsman','basic_hold',2),36:('swordsman','f_finish',3),37:('swordsman','skill_hold',2),38:('swordsman','basic_move',5),39:('swordsman','f_enter',0),40:('swordsman','down',0),41:('swordsman','idle',0),42:('swordsman','f_walk',0),
43:('bard','down',0),44:('bard','basic_hold',4),45:('bard','idle',0),46:('bard','basic_move',4),
47:('warrior','f_run',0),48:('warrior','basic_hold',5),49:('warrior','basic_move',4),50:('warrior','down',0),51:('warrior','skill_hold',4),52:('warrior','idle',0),53:('warrior','skill_move',3),
}
maskfile=root/'src/data/hair-masks.js'; txt=maskfile.read_text(); pals=json.loads(re.search(r'var HAIR_PALETTES = (.*?);',txt).group(1)); masks=json.loads(re.search(r'var HAIR_MASKS = (.*?);',txt).group(1)); pal=np.array(pals['original_blonde']);lut=np.array([[round(np.interp(i,[0,85,170,255],pal[:,j])) for j in range(3)] for i in range(256)],dtype=np.uint8)
manifestfile=assets/'manifest.json'; manifest=json.loads(manifestfile.read_text()); old={v['file']:v for v in manifest.values() if not v['file'].startswith('sprites/pl_')};masks={k:v for k,v in masks.items() if not k.startswith('spr_pl_')};meta={};sources=[];lines=[]
with ZipFile(sys.argv[1]) as z:
 names=sorted(n for n in z.namelist() if n.endswith('.png'));assert len(names)==54
 for i,name in enumerate(names):
  data=z.read(name); sheet=Image.open(io.BytesIO(data)).convert('RGBA');assert sheet.size==(384,384)
  source=raw/name.split('/')[-2];source.mkdir(exist_ok=True);(source/Path(name).name).write_bytes(data)
  if i not in selections:
   sources.append({'index':i,'source':name,'status':'alternate / not assigned'});continue
  cls,kind,contact=selections[i]; folder=f'pl_{kind}_{cls}';outdir=assets/'sprites'/folder;outdir.mkdir(parents=True,exist_ok=True);files=[];n=3 if i==9 else 9
  for j in range(n):
   x,y=j%3*128,j//3*128;a=np.array(sheet.crop((x,y,x+128,y+128)));r,g,b,al=a.transpose(2,0,1).astype(float);m=(al>0)&(g>r*1.12+4)&(g>b*1.13+4)&(g>20);t=np.clip((g-30)/210*255,0,255).astype(np.uint8);t=t//8*8;inds=np.flatnonzero(m.ravel());ts=t.ravel()[inds];chunks=[];k=0
   while k<len(inds):
    q=1
    while k+q<len(inds) and q<16 and inds[k+q]==inds[k]+q and ts[k+q]==ts[k]:q+=1
    chunks.append(int(inds[k])|((q-1)<<20)|(int(ts[k])<<24));k+=q
   assert chunks and np.any(al); masks[f'spr_{folder}_{j}']=base64.b64encode(struct.pack('<'+'I'*len(chunks),*chunks)).decode();before=a.copy();a[m,:3]=lut[t[m]];assert np.array_equal(a[~m],before[~m]);assert np.array_equal(a[:,:,3],before[:,:,3]);dest=outdir/f'{j:02}.png';Image.fromarray(a).save(dest,optimize=True);rel=dest.relative_to(assets).as_posix();old[rel]={'file':rel,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'width':128,'height':128,'mode':'RGBA'};files.append(f'__SHADOW_ASSET_{rel}__')
  lines.append('    '+folder+': '+json.dumps(files)+',');meta[folder]={'count':n,'contact':contact};sources.append({'index':i,'source':name,'clip':folder,'frames':n,'contact':contact})
boot=root/'src/engine/bootstrap-assets.js';code=boot.read_text();code=re.sub(r'(?m)^    pl_.*\n','',code);code=code.replace('var spriteFrames = {','var spriteFrames = {\n'+'\n'.join(lines),1);boot.write_text(code);maskfile.write_text(re.sub(r'var HAIR_MASKS = .*?;',lambda _: 'var HAIR_MASKS = '+json.dumps(masks,separators=(',',':'))+';',txt));manifestfile.write_text(json.dumps({str(i):v for i,v in enumerate(old.values())},indent=2)+'\n');(root/'src/data/pixellab-clips.js').write_text('var PIXEL_CLIPS = '+json.dumps(meta,separators=(',',':'))+';\n');(raw/'mapping.json').write_text(json.dumps(sources,indent=2));print('clips',len(meta),'frames',sum(v['count'] for v in meta.values()),'assets',len(old))
