from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np, json, hashlib, base64, re, shutil, struct
ROOT=Path(__file__).resolve().parents[1]; DATA=Path('/mnt/data'); A=ROOT/'assets'; S=A/'sprites'
# Original PixelLab sheets supplied by the user; row-major, final repeated closing frame excluded.
walks={'archer':'1795686629987','rogue':'1795629422048','priest':'1795629511979','mage':'1795629788660','warrior':'1795629275139','swordsman':'1795628766541','gunner':'1795630091980','bard':'1795630209413','knight':'1795685989093(1)'}
idles={'swordsman':'1795625722949','archer':'1795625357371','bard':'1795625387894','gunner':'1795625408814','knight':'1795625622471','mage':'1795625641943','priest':'1795625673987','rogue':'1795625703412','warrior':'1795625743940'}
classes=['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard']
# Local coordinates in a 100x130 review tile, with image fit to 98x108 at y=18.
# Head regions were selected independently for each authored pose. Polygon avoids weapons/cloth.
boxes={
'knight':[(29,76,17,52),(34,80,17,52),(25,72,17,46),(29,76,17,52),(28,76,17,53),(39,86,17,52),(35,83,17,47),(30,76,17,52),(29,77,17,51),(34,82,17,51),(35,85,17,48),(29,77,17,51)],
'warrior':[(27,67,17,51),(24,67,44,78),(26,68,17,42),(28,67,17,51),(25,68,17,51),(43,86,17,53),(45,83,17,42),(27,70,17,51),(25,68,17,51),(35,80,17,55),(45,86,17,43),(27,72,17,51)],
'swordsman':[(9,80,17,69),(5,68,17,64),(1,62,17,50),(9,80,17,69),(10,82,17,70),(9,79,17,70),(4,69,17,51),(9,82,17,70),(8,80,17,69),(6,78,17,69),(1,68,17,52),(7,84,17,70)],
'rogue':[(2,85,17,90),(28,81,17,60),(11,81,17,46),(5,85,17,90),(6,85,17,91),(12,80,17,57),(9,79,17,47),(5,85,17,90),(4,85,17,88),(6,84,17,57),(8,82,17,48),(5,86,17,89)],
'archer':[(23,80,17,58),(25,69,17,52),(27,67,17,51),(23,80,17,58),(29,83,17,57),(31,89,17,57),(39,91,17,52),(27,80,17,58),(24,82,17,58),(40,92,17,56),(40,92,17,56),(24,83,17,59)],
'gunner':[(35,69,33,74),(30,61,29,62),(25,57,28,62),(35,69,33,74),(35,69,33,74),(28,64,30,64),(25,57,29,61),(35,69,33,74),(35,70,31,76),(24,63,29,72),(15,59,27,66),(35,70,31,76)],
'mage':[(9,86,17,82),(7,87,17,82),(6,83,17,65),(10,86,17,82),(8,86,17,82),(8,87,17,82),(5,84,17,65),(10,86,17,82),(5,88,17,83),(4,89,17,83),(4,86,17,67),(5,88,17,83)],
'priest':[(10,64,17,107),(10,65,17,108),(2,57,17,62),(10,65,17,107),(10,64,17,108),(7,68,17,108),(3,58,17,62),(10,65,17,108),(7,64,17,109),(7,66,17,108),(4,62,17,90),(7,66,17,108)],
'bard':[(5,82,17,82),(7,86,17,73),(5,82,17,65),(5,83,17,82),(6,84,17,80),(8,86,17,73),(4,80,17,66),(5,83,17,82),(4,83,17,80),(6,85,17,73),(4,82,17,66),(5,84,17,82)]}
# More precise hair silhouettes for long-haired classes, in thumbnail coords. Exclude face, clothes, ornaments.
# Polygons adapted by class-specific region, not a whole-sprite color filter.
polys={
 'mage':[(0,0),(1,0),(1,.55),(.75,.63),(.64,.41),(.53,.42),(.48,.63),(.31,.66),(.25,.95),(0,1)],
 'bard':[(0,0),(1,0),(1,.48),(.83,.63),(.70,.44),(.58,.41),(.56,.67),(.38,.68),(.25,.96),(0,1)],
 'priest':[(0,0),(1,0),(1,.43),(.76,.55),(.63,.37),(.53,.38),(.48,.51),(.34,.70),(.31,1),(0,1)],
 'rogue':[(0,0),(1,0),(1,.48),(.78,.60),(.69,.40),(.58,.46),(.54,.57),(.34,.68),(.29,.92),(0,1)],
}
# Palette in dark-to-light order. Blond sampled below from original gunner's braid.
palettes={'original_blonde':['514033','967B52','C9AC77','E8D4AB'],'ash_blonde':['49443C','817767','B1A48C','D4C9B3'],'honey_brown':['493020','80532F','B48048','D9AA69'],'dark_brown':['241B1B','42302A','644637','896653'],'auburn':['412322','773C2D','A85837','CE8050'],'muted_ginger':['593525','92502F','C07841','DDA267'],'raven_black':['19171F','302C38','48434F','615B68'],'warm_chestnut':['493027','78503A','A67550','CC9B70'],'strawberry_blonde':['654039','A36C57','D09B7B','EAC2A1'],'midnight_raven':['10131E','192235','29354D','414F6A']}
# Sample original marks from the gunner, before overwriting idle. Hair is braid, not skin or rifle.
orig_path=ROOT/'art-source/original-gunner-blonde.png'
if not orig_path.exists(): Image.open(S/'gunner/00.png').save(orig_path)
orig=Image.open(orig_path).convert('RGBA')
# inspect original crop in normalized coordinates; braid centered x~255 around y120-190.
a=np.array(orig); r,g,b,al=a.transpose(2,0,1).astype(float); yy,xx=np.indices(r.shape)
# Four tone samples from the actual original gunner's braid (manual region x=213..250, y=139..205).
palettes['original_blonde']=['9C6950','D1965A','EAB278','F2C38F']
sel=(xx>=213)&(xx<=250)&(yy>=139)&(yy<=205)&(al>220)
print('blonde',palettes['original_blonde'], 'samples',sel.sum())
RGB={k:np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in v]) for k,v in palettes.items()}
def lut(k):
 return np.array([[round(np.interp(i,[0,85,170,255],RGB[k][:,j])) for j in range(3)] for i in range(256)],dtype=np.uint8)
def greenmask(im):
 a=np.array(im); r,g,b,al=a.transpose(2,0,1).astype(float)
 mask=(al>0)&(g>r*1.12+4)&(g>b*1.13+4)&(g>20)
 # Green key's luminance is deliberately bright; use G, including its shaded clusters.
 tone=np.clip((g-30)/210*255,0,255).astype(np.uint8)
 return mask,tone

def oldmask(im,k,j):
 a=np.array(im);r,g,b,al=a.transpose(2,0,1).astype(float); bb=im.getbbox(); w=bb[2]-bb[0];h=bb[3]-bb[1]; sc=min(98/w,108/h,1); tw=int(w*sc);th=int(h*sc); ox=(100-tw)//2;oy=18
 x1,x2,y1,y2=boxes[k][j];
 # mask mapped back to pixel coordinates of original canvas
 import runpy
 manual=runpy.run_path(str(ROOT/'tools/hair-polygons.py'))
 reg=Image.new('L',im.size);draw=ImageDraw.Draw(reg)
 def plot(pts,val=255):draw.polygon([(round(bb[0]+(x-ox)/sc),round(bb[1]+(y-oy)/sc)) for x,y in pts],fill=val)
 if k in ['mage','bard']:
  plot(manual['HAIR_POLYGONS'][k][j])
 elif k in ['priest','gunner']:
  coords=manual['PRIEST' if k=='priest' else 'GUNNER'][j]
  a1,a2,b1,b2,braid=coords[:5]
  # Forelock plus outer ear, avoid the lower face.
  plot([(a1,b1),(a2,b1),(a2,b1+(b2-b1)*.72),(a2-7,b1+(b2-b1)*.5),(a1+12,b1+(b2-b1)*.72),(a1+8,b2),(a1,b2)])
  plot(braid)
  if k=='priest':
   cx,cy=coords[5];rx,ry=8,8
   draw.ellipse([(round(bb[0]+(cx-rx-ox)/sc),round(bb[1]+(cy-ry-oy)/sc)),(round(bb[0]+(cx+rx-ox)/sc),round(bb[1]+(cy+ry-oy)/sc))],fill=0)
  else:
   # The outer fur of the two ears can match the hair palette, keeping inner ear skin.
   # The old hood artwork often uses dark cloth for the ear outline, so do not tint hood.
   pass
 elif k in polys:
  plot([(x1+u*(x2-x1),y1+v*(y2-y1)) for u,v in polys[k]])
 else:plot([(x1,y1),(x2,y1),(x2,y2),(x1,y2)])
 roi=np.array(reg)>0
 # Reject dark line-art and warm skin, plus class-specific material exclusions.
 lum=.299*r+.587*g+.114*b
 if k in ['knight','warrior']:
  col=(r>=g-3)&(g>=b-4)&(r-g<32)&(g-b<28)&(r-b<57)&(lum>66)
  lo,hi=65,232
 elif k in ['swordsman','archer']:
  col=(r>=g+3)&(g>=b-4)&(r-g<43)&(g-b<36)&(lum>40)&(lum<147)
  lo,hi=43,144
 elif k=='rogue':
  col=(b>=g*1.035)&(r>=g*.98)&(b>=r*.78)&(lum>40)&(lum<175)
  lo,hi=42,160
 elif k=='gunner':
  col=(r>g+5)&(g>b+3)&(r-g<39)&(g-b<41)&(lum>98)&(lum<235)
  lo,hi=90,226
 elif k=='mage':
  col=(r>g*1.13)&(g>b*1.02)&(r-g>11)&(lum>42)&(lum<204)
  lo,hi=42,190
 elif k=='priest':
  col=(r>g+3)&(g>b+2)&(r-g<38)&(g-b<50)&(lum>91)&(lum<239)
  lo,hi=88,235
 else:
  col=(r>g*1.04)&(g>b*1.06)&(r-g<70)&(lum>60)&(lum<238)
  lo,hi=65,220
 mask=roi&col&(al>0)
 tone=np.clip((lum-lo)/(hi-lo)*255,0,255).astype(np.uint8)
 return mask,tone

def recolor(im,mask,tone,p):
 a=np.array(im); a[mask,:3]=lut(p)[tone[mask]];return Image.fromarray(a)
# RLE mask: one 32-bit entry for up to 16 equal-shade pixels: 20-bit offset, 4-bit length, 8-bit shade.
# Quantized to 32 levels for compactness, the original alpha channel is untouched.
maskdata={}
def encode(key,mask,tone):
 # pack 20 bit offset, 4 bit length-1, 8 bit shade
 inds=np.flatnonzero(mask.ravel()); ts=(tone.ravel()[inds]//8*8).astype(int); chunks=[];i=0
 while i<len(inds):
  n=1
  while i+n<len(inds) and n<16 and inds[i+n]==inds[i]+n and ts[i+n]==ts[i]:n+=1
  chunks.append(int(inds[i]) | ((n-1)<<20) | (int(ts[i])<<24));i+=n
 maskdata[key]=base64.b64encode(struct.pack('<'+'I'*len(chunks),*chunks)).decode()
 return len(inds)
def default(k):return {'knight':'ash_blonde','warrior':'ash_blonde','swordsman':'dark_brown','rogue':'raven_black','archer':'warm_chestnut','gunner':'original_blonde','mage':'auburn','priest':'original_blonde','bard':'honey_brown'}[k]
def source(pattern):return next(p for p in DATA.glob('pixellab*.png') if pattern in p.name)
def canvas128(im):
 out=Image.new('RGBA',(480,400));out.paste(im.resize((384,384),Image.Resampling.NEAREST),(48,8));return out
manifest=json.loads((A/'manifest.json').read_text()); files={v['file']:v for v in manifest.values()}
# Save original sheets for future reprocessing, avoid duplicate filenames.
raw=ROOT/'art-source/walk-revamp';raw.mkdir(exist_ok=True)
preview=Image.new('RGB',(9*128,10*138),'#28242e');d=ImageDraw.Draw(preview)
for y,k in enumerate(classes):
 p=raw/(k+'-walk.png'); ip=raw/(k+'-idle.png')
 if not p.exists():shutil.copy(source(walks[k]),p)
 if not ip.exists():shutil.copy(source(idles[k]),ip)
 sheet=Image.open(p).convert('RGBA'); frames=[0,2,4,5,7,9,11,12] if k=='knight' else list(range(0,16,2));
 for f in (S/f'walk_{k}').glob('*.png'):f.unlink()
 for i,idx in enumerate(frames):
  im=canvas128(sheet.crop((idx%5*128,idx//5*128,idx%5*128+128,idx//5*128+128))); m,t=greenmask(im); encode(f'spr_walk_{k}_{i}',m,t); out=recolor(im,m,t,default(k));out.save(S/f'walk_{k}'/f'{i:02}.png',optimize=True)
 im=canvas128(Image.open(ip).convert('RGBA')); m,t=greenmask(im); encode(f'spr_{k}_0',m,t);out=recolor(im,m,t,default(k));out.save(S/k/'00.png',optimize=True)
 for j,pal in enumerate(palettes):
  thumb=recolor(im,m,t,pal).resize((160,133),Image.Resampling.NEAREST).crop((16,0,144,133));preview.paste(thumb,(y*128,j*138),thumb)
 print(k,'walk',frames,'idle mask',m.sum())
preview.save('/mnt/data/RC37.21-hair-palette-preview.png')
# Attack/F/deployed use original generated images and preserve all nonmasked pixels.
review=Image.new('RGB',(12*100,9*130),'#35313a');draw=ImageDraw.Draw(review)
for y,k in enumerate(classes):
 for j in range(12):
  folder=['attack_','leader_','deployed_'][j//4]+k; path=S/folder/f'{j%4:02}.png';im=Image.open(path).convert('RGBA');m,t=oldmask(im,k,j); cnt=encode(f'spr_{folder}_{j%4}',m,t);out=recolor(im,m,t,'midnight_raven'); bb=im.getbbox();out=out.crop(bb);out.thumbnail((98,108));review.paste(out,(j*100+(100-out.width)//2,y*130+18),out)
  if cnt<100:print('LOW',folder,j,cnt)
 draw.text((0,y*130),k,fill='white')
review.save('/mnt/data/RC37.21-attack-mask-preview.png')
# Rebuild manifest: preserve every nonwalk asset, refresh hashes and dimensions, discard unused frames.
for file in list(files):
 if file.startswith('sprites/walk_') and not (A/file).exists():del files[file]
for p in S.glob('*/*.png'):
 f=p.relative_to(A).as_posix(); im=Image.open(p);files[f]={'file':f,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'width':im.width,'height':im.height,'mode':im.mode}
(A/'manifest.json').write_text(json.dumps({str(i):v for i,v in enumerate(files.values())},indent=2)+'\n')
# Build source mask registry. Keep all arrays in a single module, not per-frame textures on disk.
(ROOT/'src/data/hair-masks.js').write_text('var HAIR_PALETTES = '+json.dumps({k:v.tolist() for k,v in RGB.items()},separators=(',',':'))+';\nvar HAIR_MASKS = '+json.dumps(maskdata,separators=(',',':'))+';\n')
# Standardize walk metadata + asset placeholders.
p=ROOT/'src/engine/bootstrap-assets.js';s=p.read_text();
for k in classes:
 line='walk_'+k+': ['+', '.join('"__SHADOW_ASSET_sprites/walk_'+k+'/'+f'{i:02}'+'.png__"' for i in range(8))+']'
 s=re.sub(r'walk_'+k+r': \[[^\n]*?\]',line,s,count=1)
start=s.index('const walkInfo =');end=s.index('\nfunction spriteScale',start)
s=s[:start]+'const walkInfo = Object.fromEntries([...rosterKeys].map(k=>[k,{ratio:1,ox:.5,oy:.5,times:Array(8).fill(100),total:800}]));\n'+s[end:];p.write_text(s)
print('masks',len(maskdata),'packed chars',sum(map(len,maskdata.values())))
