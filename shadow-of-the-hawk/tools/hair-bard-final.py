"""Final bard material separation: exclude red ribbons and cape, keep hair shading."""
from pathlib import Path
import re,json,base64,struct
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import binary_closing,binary_fill_holes,label
exec(Path(__file__).with_name('hair-material-polish.py').read_text().split('raw=ROOT/')[0])
new=dict(encoded); oldtxt=(ROOT/'art-source/material-polish-original/rc3721-hair-mask-registry.js').read_text();oldreg=json.loads(re.search(r'HAIR_MASKS = (.*?);\n',oldtxt).group(1));encoded=oldreg
# Old masks plus the original hair material, not a per-pixel hard cutoff on highlights.
# The cape and ribbons have much stronger red than yellow; remove only those definite pixels.
raw=ROOT/'art-source/material-polish-original';k='bard';batch=[]
for j in range(12):
 p=keypath(k,j);im=Image.open(raw/(p.parent.name+'-'+p.name)).convert('RGBA');a=np.array(im);r,g,b,al=a.transpose(2,0,1).astype(float);L=.299*r+.587*g+.114*b;key=keyname(k,j);m,L=refine(im,k,j,decode(key,a.shape[:2])[0]);
 red=(r-g>44)&((g-b)<(r-g)*.32)&(L>65)
 m &= ~red
 # Fill very small interior gaps, not any large region or outer background.
 m=binary_closing(m,structure=np.ones((3,3)))&(al>0)
 holes=binary_fill_holes(m)&~m; labs,_=label(holes);size=np.bincount(labs.ravel());valid=size<100;valid[0]=False;m|=valid[labs]&(al>0)
 batch.append((p,key,a,m,L,j))
vals=np.concatenate([L[m] for _,_,a,m,L,j in batch]);lo,hi=np.percentile(vals,[2,98]);lo=max(20,lo-12);hi=min(255,hi+12)
ref=np.array(Image.open(S/k/'00.png').convert('RGBA'));rm,_=decode('spr_'+k+'_0',ref.shape[:2]);
for p,key,a,m,L,j in batch:
 t=np.clip((L-lo)/max(1,hi-lo)*255,0,255).round().astype('uint8');new[key]=encode(m,t);base=harmonize(a,m,ref,rm);Image.fromarray(base).save(p,optimize=True)
SRC.write_text('var HAIR_PALETTES = '+json.dumps(palettes,separators=(',',':'))+';\nvar HAIR_MASKS = '+json.dumps(new,separators=(',',':'))+';\n');manifest=json.loads((A/'manifest.json').read_text());
for v in manifest.values():v['sha256']=hashlib.sha256((A/v['file']).read_bytes()).hexdigest()
(A/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
encoded=new;review=Image.open(OUT/'RC37.22-hair-mask-review.png').convert('RGB');compare=Image.open(OUT/'RC37.22-material-comparison.png').convert('RGB');d=ImageDraw.Draw(review);dc=ImageDraw.Draw(compare);row=8;d.rectangle((0,row*130,1199,1169),fill='#35313a');dc.rectangle((154,row*145,769,1304),fill='#28242e')
for j in range(12):
 im=Image.open(keypath(k,j)).convert('RGBA');a=np.array(im);m,t=decode(keyname(k,j),a.shape[:2]);b=Image.fromarray(recolor(a,m,t,'midnight_raven'));b=b.crop(b.getbbox());b.thumbnail((98,108),Image.Resampling.NEAREST);review.paste(b,(j*100+(100-b.width)//2,row*130+18),b)
 if j in [0,2,6,10]:
  b=Image.fromarray(recolor(a,m,t,'original_blonde'));b=b.crop(b.getbbox());b.thumbnail((150,125),Image.Resampling.NEAREST);col={0:1,2:2,6:3,10:4}[j];compare.paste(b,(col*154+(154-b.width)//2,row*145+15),b)
d.text((0,row*130),k,fill='white');review.save(OUT/'RC37.22-hair-mask-review.png');compare.save(OUT/'RC37.22-material-comparison.png')
