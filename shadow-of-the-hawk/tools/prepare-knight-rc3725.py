from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, json,re,base64,struct,hashlib,shutil
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; raw=root/'art-source/animation-reset/knight';raw.mkdir(parents=True,exist_ok=True)
sources={'attack_move_knight':'1795692094321','attack_knight':'1795692152876','deployed_knight':'1795692263943','leader_knight':'1795692212949','idle_knight':'1795692331942'}
maskfile=root/'src/data/hair-masks.js'; orig=maskfile.read_text(); pals=json.loads(re.search(r'var HAIR_PALETTES = (.*?);',orig).group(1)); masks=json.loads(re.search(r'var HAIR_MASKS = (.*?);',orig).group(1)); pal=np.array(pals['ash_blonde']);lut=np.array([[round(np.interp(i,[0,85,170,255],pal[:,j])) for j in range(3)] for i in range(256)],dtype=np.uint8)
manifestfile=assets/'manifest.json'; manifest=json.loads(manifestfile.read_text()); old={v['file']:v for v in manifest.values()}; boot=root/'src/engine/bootstrap-assets.js'; code=boot.read_text(); previews=[]; meta={}
for folder,pattern in sources.items():
 src=raw/(folder+'-source.png');
 if not src.exists(): shutil.copy(next(Path('/mnt/data').glob('*'+pattern+'*.png')),src)
 sheet=Image.open(src).convert('RGBA');assert sheet.size==(384,384); outdir=assets/'sprites'/folder;outdir.mkdir(parents=True,exist_ok=True); files=[]; frames=[];n=8 if folder=='idle_knight' else 9
 for i in range(n):
  x,y=i%3*128,i//3*128; frame=sheet.crop((x,y,x+128,y+128)); frame.save(raw/f'{folder}-{i:02}.png');
  a=np.array(frame);assert set(np.unique(a[:,:,3]))<={0,255}; im=Image.new('RGBA',(480,400));im.paste(frame.resize((384,384),Image.Resampling.NEAREST),(48,8)); a=np.array(im);r,g,b,al=a.transpose(2,0,1).astype(float);m=(al>0)&(g>r*1.12+4)&(g>b*1.13+4)&(g>20);t=np.clip((g-30)/210*255,0,255).astype(np.uint8);t=t//8*8;inds=np.flatnonzero(m.ravel()); ts=t.ravel()[inds]; chunks=[];j=0
  while j<len(inds):
   k=1
   while j+k<len(inds) and k<16 and inds[j+k]==inds[j]+k and ts[j+k]==ts[j]:k+=1
   chunks.append(int(inds[j])|((k-1)<<20)|(int(ts[j])<<24));j+=k
  masks[f'spr_{folder}_{i}']=base64.b64encode(struct.pack('<'+'I'*len(chunks),*chunks)).decode();before=a.copy();a[m,:3]=lut[t[m]];assert np.array_equal(a[~m],before[~m]);assert np.array_equal(a[:,:,3],before[:,:,3]);
  dest=outdir/f'{i:02}.png';Image.fromarray(a).save(dest,optimize=True); rel=dest.relative_to(assets).as_posix(); old[rel]={'file':rel,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'width':480,'height':400,'mode':'RGBA'};files.append(f'__SHADOW_ASSET_{rel}__'); frames.append(frame)
  # contact preview uses the original native pixel frames
 previews.append((folder,frames));meta[folder]={'frames':n,'source':src.name}
 line=f'    {folder}: '+json.dumps(files)+','
 if re.search(r'^    '+folder+r': .*$',code,re.M):code=re.sub(r'^    '+folder+r': .*$',line,code,flags=re.M)
 else:code=code.replace('    attack_knight:',line+'\n    attack_knight:',1)
boot.write_text(code); maskfile.write_text(re.sub(r'var HAIR_MASKS = .*?;',lambda _: 'var HAIR_MASKS = '+json.dumps(masks,separators=(',',':'))+';',orig));manifestfile.write_text(json.dumps({str(i):v for i,v in enumerate(old.values())},indent=2)+'\n')
board=Image.new('RGB',(9*128,5*154),'#211e29');d=ImageDraw.Draw(board)
for j,(name,frames) in enumerate(previews):
 d.text((6,j*154+4),name,fill='white')
 for i,frame in enumerate(frames):board.paste(frame,(i*128,j*154+22),frame)
board.save(root/'verification/RC37.25-knight-preview.png');(raw/'animation.json').write_text(json.dumps(meta,indent=2));print('native frames',sum(len(f) for _,f in previews),'manifest',len(old))
