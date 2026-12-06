"""RC37.22: recolor by indexed mask, retain source alpha and luminance ordering.
Run once on RC37.21 assets; original action files remain in art-source/material-polish-original.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, cv2, json, base64, struct, re, hashlib, shutil
from scipy.ndimage import binary_fill_holes, binary_closing, binary_dilation, label, distance_transform_edt
from scipy.spatial import cKDTree
ROOT=Path(__file__).resolve().parents[1]; A=ROOT/'assets'; S=A/'sprites'; SRC=ROOT/'src/data/hair-masks.js'; OUT=Path('/mnt/data')
classes=['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard']
text=SRC.read_text(); palettes=json.loads(re.search(r'HAIR_PALETTES = (.*?);\n',text).group(1)); encoded=json.loads(re.search(r'HAIR_MASKS = (.*?);\n',text).group(1));
palettes['original_blonde']=[[64,46,37],[113,87,62],[160,130,92],[198,169,125]]
# Moderately warm sandy blonde, not orange/yellow or bleached highlights.
def lut(p):
 return np.array([[round(np.interp(i,[0,85,170,255],palettes[p],axis=0))] for i in []]) if False else np.stack([np.interp(np.arange(256),[0,85,170,255],np.array(palettes[p])[:,i]) for i in range(3)],axis=1).round().astype('uint8')
def decode(key,shape):
 vals=np.frombuffer(base64.b64decode(encoded[key]),dtype='<u4');mask=np.zeros(np.prod(shape),bool);tone=np.zeros(np.prod(shape),np.uint8)
 for v in vals:
  v=int(v);i=v&0xfffff;n=((v>>20)&15)+1;mask[i:i+n]=1;tone[i:i+n]=v>>24
 return mask.reshape(shape),tone.reshape(shape)
def encode(mask,tone):
 inds=np.flatnonzero(mask.ravel()); ts=tone.ravel()[inds].astype(int); chunks=[];i=0
 while i<len(inds):
  n=1
  while i+n<len(inds) and n<16 and inds[i+n]==inds[i]+n and ts[i+n]==ts[i]:n+=1
  chunks.append(int(inds[i])|((n-1)<<20)|(int(ts[i])<<24));i+=n
 return base64.b64encode(np.array(chunks,dtype='<u4').tobytes()).decode()
def recolor(a,m,t,p):
 b=a.copy();b[m,:3]=lut(p)[t[m]];return b
# Coordinates in the 200x260 enlarged review tile. Hand-selected contours
# for braids, fringe, and separate exclusion of facial skin and ornaments.
P=[ # head contour, braid contour, flower center, face polygon (per authored pose)
 ([(70,60),(89,78),(111,70),(131,87),(135,106),(122,101),(113,89),(105,108),(91,119),(82,122),(83,104),(59,99),(60,79)],[(57,106),(78,109),(80,130),(66,146),(65,164),(54,181),(47,193),(34,211),(25,203),(34,185),(43,166),(41,144),(49,123)],(62,97)),
 ([(73,71),(87,82),(103,78),(124,85),(131,107),(120,113),(115,97),(103,120),(91,126),(82,120),(81,103),(63,101)],[(61,115),(82,113),(90,127),(75,141),(68,156),(52,175),(45,191),(28,203),(21,190),(32,171),(45,148),(50,130)],(66,103)),
 ([(72,36),(87,47),(109,39),(119,53),(119,72),(109,73),(105,61),(91,77),(79,80),(74,67),(58,65)],[(55,77),(78,75),(86,88),(75,100),(60,103),(45,116),(22,125),(9,132),(4,122),(15,109),(38,97)],(62,65)),
 ([(69,58),(89,76),(108,69),(131,85),(135,106),(122,101),(112,89),(104,108),(91,119),(82,121),(82,103),(58,98),(60,78)],[(55,108),(79,108),(80,132),(65,150),(63,166),(53,183),(47,197),(35,213),(26,205),(34,185),(43,165),(41,143),(49,125)],(62,94)),
 ([(75,62),(92,78),(111,73),(132,87),(138,109),(124,105),(115,91),(106,112),(93,122),(85,125),(85,108),(62,102),(61,83)],[(59,111),(80,113),(82,135),(67,150),(66,168),(55,186),(45,200),(33,207),(27,201),(35,184),(42,164),(42,143),(50,127)],(67,102)),
 ([(72,72),(87,86),(105,76),(125,87),(133,112),(122,114),(112,99),(103,120),(92,130),(83,125),(82,109),(61,106)],[(63,118),(83,119),(88,134),(75,151),(66,167),(52,185),(46,196),(34,204),(25,196),(36,176),(46,157),(48,140),(55,127)],(66,108)),
 ([(70,39),(87,50),(107,40),(120,55),(121,72),(112,75),(106,62),(93,80),(80,83),(73,70),(58,69)],[(56,77),(78,77),(87,90),(74,102),(60,109),(46,122),(23,137),(12,152),(3,145),(13,130),(35,111)],(62,68)),
 ([(73,61),(92,77),(113,72),(134,89),(137,108),(124,103),(114,91),(104,110),(92,121),(83,125),(85,107),(61,102)],[(60,111),(80,112),(81,132),(66,151),(63,170),(51,188),(44,204),(33,211),(26,204),(34,186),(43,164),(42,143),(50,126)],(65,101)),
 ([(87,39),(104,57),(127,42),(144,63),(149,90),(133,85),(121,69),(110,95),(98,104),(91,100),(90,83),(62,78),(68,59)],[(64,88),(91,90),(95,112),(77,132),(68,151),(55,170),(49,188),(35,205),(18,211),(13,203),(29,185),(37,163),(42,142),(43,119),(54,104)],(73,84)),
 ([(93,59),(110,74),(129,60),(145,78),(147,104),(132,102),(121,87),(110,112),(98,120),(88,116),(88,100),(65,96),(71,78)],[(70,103),(94,108),(97,128),(81,148),(69,163),(58,182),(46,197),(32,207),(21,201),(26,187),(42,166),(49,145),(52,128),(60,113)],(76,96)),
 ([(86,43),(104,60),(125,45),(139,64),(144,88),(130,86),(120,72),(110,94),(97,103),(89,100),(88,83),(63,77),(69,59)],[(59,88),(87,89),(93,111),(76,131),(61,149),(51,168),(40,186),(19,200),(9,194),(19,179),(30,159),(40,140),(43,119),(50,104)],(70,79)),
 ([(86,43),(106,58),(126,43),(142,63),(148,89),(134,87),(121,73),(111,95),(98,106),(89,101),(89,85),(63,80)],[(61,88),(89,91),(95,114),(79,135),(66,156),(54,174),(47,193),(32,208),(20,210),(15,201),(28,184),(36,165),(43,144),(44,121),(54,103)],(73,84))]
G=[ # fringe & braid: no hood or inner ear
 ([(77,95),(92,76),(114,69),(130,79),(134,92),(126,96),(117,83),(112,99),(104,95),(94,108),(81,113),(73,104)],[(84,112),(101,110),(105,127),(108,145),(114,158),(105,171),(94,163),(89,148),(86,130)]),
 ([(73,88),(86,70),(104,61),(118,71),(123,83),(115,91),(108,77),(100,90),(89,96),(76,103)],[(77,99),(88,98),(96,108),(87,117),(75,122),(65,113)]),
 ([(65,87),(80,65),(96,60),(107,73),(111,86),(102,90),(97,76),(88,90),(78,95),(68,101)],[(69,97),(83,95),(89,108),(79,120),(67,122),(61,114)]),
 ([(77,93),(92,76),(113,69),(130,79),(134,91),(125,96),(117,83),(111,99),(102,95),(94,109),(81,113),(73,105)],[(84,111),(102,110),(106,128),(108,145),(114,157),(104,170),(93,163),(89,147),(85,129)]),
 ([(76,94),(94,75),(115,71),(131,82),(135,94),(126,97),(117,84),(112,101),(102,96),(92,110),(79,114),(73,105)],[(84,114),(103,112),(107,129),(110,149),(116,162),(104,173),(93,164),(89,149),(86,130)]),
 ([(74,90),(87,72),(107,65),(121,76),(127,88),(117,94),(110,80),(101,97),(89,103),(76,110),(68,102)],[(76,104),(93,102),(101,114),(88,127),(73,132),(65,122)]),
 ([(63,90),(78,71),(95,65),(109,76),(115,88),(106,93),(98,80),(90,96),(78,101),(66,109),(60,101)],[(68,104),(83,101),(91,113),(79,128),(65,128),(58,119)]),
 ([(76,93),(94,76),(114,70),(131,81),(134,94),(126,97),(117,84),(111,100),(103,96),(93,109),(79,113),(73,105)],[(84,112),(102,111),(106,129),(109,147),(115,159),(105,172),(93,165),(89,148),(85,131)]),
 ([(78,99),(95,81),(116,75),(131,86),(137,98),(128,101),(118,89),(112,105),(103,101),(95,114),(82,118),(74,109)],[(85,117),(104,116),(108,134),(111,150),(116,164),(106,177),(94,168),(89,150),(86,136)]),
 ([(75,90),(90,73),(109,69),(122,80),(127,91),(118,96),(110,82),(101,99),(90,103),(77,110),(69,103)],[(77,104),(90,104),(97,114),(84,126),(68,135),(54,141),(35,151),(26,145),(30,136),(49,124),(64,115)]),
 ([(64,91),(80,74),(97,67),(110,79),(115,91),(107,95),(99,81),(90,99),(79,104),(66,110),(59,102)],[(68,104),(83,102),(90,113),(77,126),(61,136),(44,145),(27,153),(14,148),(19,137),(38,128),(54,117)]),
 ([(78,99),(95,81),(116,75),(131,86),(137,98),(128,101),(118,89),(112,105),(103,101),(95,114),(82,118),(74,109)],[(85,117),(104,116),(108,134),(111,150),(116,164),(106,177),(94,168),(89,150),(86,136)])]

def review_poly(im,pts):
 b=im.getbbox(); w=b[2]-b[0];h=b[3]-b[1];sc=min(98/w,108/h,1); tw=int(w*sc);ox=(100-tw)//2
 reg=Image.new('L',im.size); d=ImageDraw.Draw(reg);d.polygon([(round(b[0]+(x/2-ox)/sc),round(b[1]+(y/2-18)/sc)) for x,y in pts],fill=255);return np.array(reg)>0

def refine(im,k,j,old):
 a=np.array(im);rgb=a[:,:,:3].astype(float);r,g,b=rgb.transpose(2,0,1);al=a[:,:,3]; lum=.299*r+.587*g+.114*b
 # Start from deliberately traced contours for the two most difficult classes.
 if k=='priest':
  head,braid,flower=P[j];roi=review_poly(im,head)|review_poly(im,braid)
  cx,cy=flower; flower_mask=review_poly(im,[(cx+18*np.cos(t),cy+18*np.sin(t)) for t in np.linspace(0,2*np.pi,40)])
  roi &= ~flower_mask
  # Keep only cream hair; exclude robe shadows, staff and skin if clearly warmer.
  col=(r>=g-3)&(g>=b-5)&(r-g<52)&(g-b<63)&(lum>44)
 elif k=='gunner':
  head,braid=G[j];roi=review_poly(im,head)|review_poly(im,braid)
  col=(r>=g-4)&(g>=b-5)&(r-g<57)&(g-b<60)&(lum>48)
 else:
  # Existing hand-selected seed masks are expanded only to adjacent, similar
  # hair material. This recovers clipped strands and dark shaded clusters.
  roi=binary_dilation(old,iterations=8)
  if k in ('knight','warrior'):col=(r>=g-5)&(g>=b-5)&(r-g<38)&(g-b<32)&(lum>45)
  elif k=='rogue':col=(b>=g*.99)&(r>=g*.96)&(b>=r*.72)&(lum>30)
  elif k in ('mage','bard'):col=(r>g*1.06)&(g>b*.99)&(r-g<104)&(lum>34)&(lum<241)
  else:col=(r>=g-3)&(g>=b-5)&(r-g<50)&(g-b<45)&(lum>30)&(lum<177)
 candidate=roi&col&(al>0)
 # Reject small specks disconnected from the main hair/locks, fill internal
 # pinholes but do not fill big areas (skin, ears, flower, empty gaps).
 candidate=binary_closing(candidate,structure=np.ones((3,3))) & (al>0)
 filled=binary_fill_holes(candidate);holes=filled&~candidate;labs,n=label(holes)
 sizes=np.bincount(labs.ravel());small=(sizes<35);small[0]=False;candidate|=small[labs]&(al>0)
 labs,n=label(candidate);sizes=np.bincount(labs.ravel());valid=sizes>=12;valid[0]=False;candidate=valid[labs]
 # No shade thresholding after material selection: original gradients survive.
 # Avoid creating new highlights; common shade domain is calibrated per class.
 return candidate,lum

def lab(arr):return cv2.cvtColor(arr.astype(np.float32).reshape(-1,1,3)/255,cv2.COLOR_RGB2LAB).reshape(-1,3)
def rgb(arr):return np.clip(cv2.cvtColor(arr.astype(np.float32).reshape(-1,1,3),cv2.COLOR_LAB2RGB).reshape(-1,3)*255,0,255).round().astype('uint8')
# Reference color harmonization: smooth chroma correction toward the actual
# PixelLab material palette, NEVER add lightness, sharpen or draw new detail.
# Use local neighbors in color space rather than quantizing texture to swatches.
def harmonize(a,mask,ref,refmask):
 src=a.copy();good=(a[:,:,3]>0)&~mask; refgood=(ref[:,:,3]>220)&~refmask
 colors,inv=np.unique(a[good,:3],axis=0,return_inverse=True);reference=np.unique(ref[refgood,:3],axis=0)
 if not len(colors) or not len(reference):return src
 x=lab(colors);y=lab(reference); tree=cKDTree(y*np.array([1.35,1,1])); ds,ii=tree.query(x*np.array([1.35,1,1]),k=min(8,len(y)))
 weight=np.exp(-ds**2/100)+1e-8;target=(y[ii]*weight[:,:,None]).sum(1)/weight.sum(1)[:,None];delta=target-x
 # keep luminance completely intact; no extra highlights, no loss of shadow structure
 x[:,1:]+=np.clip(delta[:,1:],-12,12)*.72
 src[good,:3]=rgb(x)[inv];return src

def keypath(k,j):return S/(['attack_','leader_','deployed_'][j//4]+k)/f'{j%4:02}.png'
def keyname(k,j):return 'spr_'+['attack_','leader_','deployed_'][j//4]+k+'_'+str(j%4)
raw=ROOT/'art-source/material-polish-original';raw.mkdir(exist_ok=True)
new={}; stats=[]; review=Image.new('RGB',(12*100,9*130),'#35313a');dr=ImageDraw.Draw(review); compare=Image.new('RGB',(5*154,9*145),'#28242e');dc=ImageDraw.Draw(compare)
for row,k in enumerate(classes):
 # The new PixelLab key images retain exact source shading and pixel boundaries.
 rawidle=Image.open(ROOT/'art-source/walk-revamp'/f'{k}-idle.png').convert('RGBA'); aa=np.array(rawidle);r,g,b,al=aa.transpose(2,0,1).astype(float)
 # Exact original key chroma; include dark green edge pixels, exclude skin and olive clothing.
 def newgreen(im):
  a=np.array(im);r,g,b,al=a.transpose(2,0,1).astype(float);m=(al>0)&(g>r*1.12+4)&(g>b*1.13+4)&(g>20)
  t=np.clip((g-30)/210*255,0,255).round().astype('uint8');return a,m,t
 def canvas(im):
  out=Image.new('RGBA',(480,400));out.paste(im.resize((384,384),Image.Resampling.NEAREST),(48,8));return out
 def default(k):return {'knight':'ash_blonde','warrior':'ash_blonde','swordsman':'dark_brown','rogue':'raven_black','archer':'warm_chestnut','gunner':'original_blonde','mage':'auburn','priest':'original_blonde','bard':'honey_brown'}[k]
 # Preserve RC37.21 frame selection and source pixel geometry.
 walk=Image.open(ROOT/'art-source/walk-revamp'/f'{k}-walk.png').convert('RGBA');frames=[0,2,4,5,7,9,11,12] if k=='knight' else list(range(0,16,2))
 ims=[(f'spr_{k}_0',S/k/'00.png',canvas(rawidle))]+[(f'spr_walk_{k}_{i}',S/f'walk_{k}'/f'{i:02}.png',canvas(walk.crop((n%5*128,n//5*128,n%5*128+128,n//5*128+128)))) for i,n in enumerate(frames)]
 for key,path,im in ims:
  a,m,t=newgreen(im);new[key]=encode(m,t);Image.fromarray(recolor(a,m,t,default(k))).save(path,optimize=True)
 ref,refmask,reft=newgreen(ims[0][2]);
 # Use all 12 authored poses to share one calibration instead of stretching each frame independently.
 batch=[]
 for j in range(12):
  p=keypath(k,j);backup=raw/(p.parent.name+'-'+p.name)
  if not backup.exists():shutil.copy2(p,backup)
  im=Image.open(backup).convert('RGBA');a=np.array(im);key=keyname(k,j);old,ot=decode(key,a.shape[:2]);m,L=refine(im,k,j,old);batch.append((p,key,a,m,L,j,int(old.sum())))
 vals=np.concatenate([L[m] for _,_,a,m,L,j,o in batch]);lo,hi=np.percentile(vals,[2,98]);lo=max(20,lo-12);hi=min(255,hi+12)
 for p,key,a,m,L,j,oldsize in batch:
  t=np.clip((L-lo)/max(1,hi-lo)*255,0,255).round().astype('uint8');new[key]=encode(m,t)
  # Harmonize ONLY base material pixels; hair remains separate and has exact source alpha.
  base=harmonize(a,m,ref,refmask);Image.fromarray(base).save(p,optimize=True)
  out=Image.fromarray(recolor(base,m,t,'midnight_raven'));out=out.crop(out.getbbox());out.thumbnail((98,108),Image.Resampling.NEAREST);review.paste(out,(j*100+(100-out.width)//2,row*130+18),out)
  assert np.array_equal(a[:,:,3],base[:,:,3]);stats.append({'key':key,'old':oldsize,'new':int(m.sum()),'alpha_same':True})
  if j in [0,2,6,10]:
   tile=Image.fromarray(recolor(base,m,t,'original_blonde'));tile=tile.crop(tile.getbbox());tile.thumbnail((150,125),Image.Resampling.NEAREST);col={0:1,2:2,6:3,10:4}[j];compare.paste(tile,(col*154+(154-tile.width)//2,row*145+15),tile)
 tile=Image.fromarray(recolor(ref,refmask,reft,'original_blonde'));tile=tile.crop(tile.getbbox());tile.thumbnail((150,125),Image.Resampling.NEAREST);compare.paste(tile,((154-tile.width)//2,row*145+15),tile)
 dr.text((0,row*130),k,fill='white');dc.text((0,row*145),k,fill='white')
 print(k,'shade',round(lo),round(hi),'mask range',min(x[3].sum() for x in batch),max(x[3].sum() for x in batch),flush=True)
# Update registry, source hashes and review sheets.
assert len(new)==189
SRC.write_text('var HAIR_PALETTES = '+json.dumps(palettes,separators=(',',':'))+';\nvar HAIR_MASKS = '+json.dumps(new,separators=(',',':'))+';\n')
manifest=json.loads((A/'manifest.json').read_text());
for v in manifest.values():
 p=A/v['file'];v['sha256']=hashlib.sha256(p.read_bytes()).hexdigest()
(A/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
review.save(OUT/'RC37.22-hair-mask-review.png');compare.save(OUT/'RC37.22-material-comparison.png');(ROOT/'verification/rc3722-material-audit.json').write_text(json.dumps(stats,indent=2)+'\n')
print('189 masks, 108 corrected action frames')
