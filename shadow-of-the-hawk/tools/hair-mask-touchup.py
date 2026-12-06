"""Second visual review, precise regions for long hair and ornaments. Applied to RC37.22 draft."""
from pathlib import Path
import re,json,base64,struct
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import binary_closing,binary_fill_holes,label
# Share the same material and packing implementation without re-running first pass.
exec((Path(__file__).with_name('hair-material-polish.py')).read_text().split('raw=ROOT/')[0])
# Full contours in enlarged review coordinates. The face, scarf and cape remain outside.
R=[
[(101,35),(116,54),(151,39),(166,65),(179,90),(169,117),(155,127),(141,113),(131,92),(119,111),(111,132),(98,131),(83,113),(65,123),(51,142),(31,159),(14,172),(5,163),(14,142),(30,128),(40,111),(60,94),(65,74),(88,52)],
[(108,37),(124,53),(150,40),(166,65),(172,83),(163,108),(151,120),(144,110),(133,88),(120,102),(114,123),(98,121),(83,108),(73,91),(60,69),(76,43)],
[(103,35),(119,52),(134,41),(147,60),(151,77),(151,93),(141,104),(131,103),(126,86),(117,82),(109,91),(99,86),(88,78),(78,79),(64,77),(47,73),(28,76),(26,64),(39,56),(57,54),(76,59),(91,50)],
[(99,35),(116,54),(151,40),(166,65),(179,90),(170,116),(155,128),(141,113),(131,92),(120,112),(112,132),(98,131),(83,113),(65,123),(51,142),(31,162),(18,180),(11,171),(17,146),(30,128),(40,111),(60,94),(65,74),(88,52)],
[(95,35),(114,53),(150,39),(166,62),(179,90),(169,118),(155,128),(141,115),(131,94),(120,113),(111,132),(99,131),(82,115),(64,125),(51,145),(31,164),(20,182),(16,173),(20,149),(31,128),(44,112),(61,94),(64,73),(86,52)],
[(111,35),(127,52),(151,39),(167,59),(176,82),(169,106),(159,124),(145,112),(138,93),(127,109),(117,123),(102,117),(96,102),(76,108),(57,119),(40,116),(40,103),(58,90),(76,83),(84,72),(91,58)],
[(103,34),(119,51),(135,40),(148,59),(153,78),(149,96),(140,105),(131,103),(126,86),(116,83),(110,91),(99,85),(88,79),(78,80),(65,76),(47,74),(27,78),(26,64),(39,57),(57,54),(76,59),(91,50)],
[(96,35),(115,53),(151,40),(168,66),(180,91),(171,119),(155,130),(142,115),(132,94),(120,113),(111,132),(98,133),(83,114),(65,126),(51,145),(33,166),(22,184),(17,174),(21,149),(31,128),(44,112),(61,94),(65,73),(87,52)],
[(94,35),(112,53),(151,40),(165,64),(179,91),(171,120),(156,131),(141,114),(131,94),(119,114),(110,134),(97,134),(83,116),(65,127),(52,147),(35,166),(21,185),(15,176),(20,151),(33,128),(44,112),(61,94),(65,73),(87,52)],
[(104,35),(122,52),(150,40),(167,60),(176,81),(168,108),(158,124),(144,113),(137,94),(125,109),(114,125),(100,116),(91,105),(73,110),(56,124),(40,136),(20,137),(16,126),(31,111),(55,96),(74,87),(82,72),(89,58)],
[(106,35),(123,51),(139,40),(153,60),(159,77),(152,96),(142,106),(133,104),(128,87),(118,84),(109,94),(99,86),(89,78),(76,79),(63,76),(49,74),(32,78),(28,68),(39,59),(57,56),(77,60),(94,51)],
[(96,35),(114,53),(151,40),(169,66),(180,91),(170,120),(155,132),(141,115),(132,94),(120,113),(111,132),(98,134),(83,115),(65,127),(51,146),(33,166),(22,185),(17,176),(21,149),(31,128),(44,112),(61,94),(65,73),(87,52)]]
# Accurate gunner fringe and braids based on second review; hands and stock excluded.
# Reuse the validated standing frames, correct all kneeling/aiming poses.
G[1]=([(65,86),(80,70),(99,62),(113,70),(118,82),(110,87),(106,76),(98,85),(89,81),(82,95),(72,101),(62,96)],[(66,95),(80,93),(86,102),(79,110),(67,114),(60,109)])
G[2]=([(46,87),(58,69),(76,60),(89,67),(96,78),(90,87),(82,76),(76,88),(66,89),(57,101),(48,98),(44,92)],[(48,99),(62,95),(72,103),(67,113),(53,122),(44,118),(43,110)])
G[5]=([(65,87),(81,71),(100,62),(115,72),(120,86),(110,88),(105,77),(96,86),(88,83),(80,99),(67,105),(61,97)],[(66,100),(81,97),(88,105),(82,115),(68,121),(58,117),(58,109)])
G[6]=([(46,91),(60,72),(78,65),(91,73),(97,87),(89,90),(82,79),(76,90),(66,91),(57,104),(48,101),(44,95)],[(48,103),(63,98),(73,106),(68,117),(53,124),(43,120),(42,112)])
G[9]=([(63,91),(80,73),(99,65),(113,73),(119,87),(110,91),(103,79),(96,88),(87,85),(79,99),(67,104),(60,97)],[(65,102),(80,100),(87,109),(77,121),(63,130),(47,139),(34,149),(25,141),(29,132),(44,122),(57,111)])
G[10]=([(48,93),(62,76),(80,67),(94,75),(101,87),(94,94),(87,81),(79,91),(70,88),(62,102),(50,108),(44,100)],[(50,103),(66,100),(74,109),(65,122),(51,131),(35,140),(22,149),(13,144),(16,134),(31,126),(43,115)])
# The final priestess poses have a different braid placement; follow individual locks.
P[9]=(P[9][0],[(66,108),(89,111),(91,125),(79,139),(67,155),(54,174),(41,189),(27,199),(18,193),(25,181),(36,167),(45,150),(51,131),(58,118)],P[9][2])
P[10]=(P[10][0],[(51,88),(73,87),(84,105),(70,118),(59,132),(49,146),(37,162),(28,176),(16,190),(7,183),(11,168),(21,153),(30,138),(37,123),(42,105)],(70,78))
P[11]=(P[11][0],[(57,91),(84,90),(90,112),(76,130),(63,149),(51,168),(44,188),(30,205),(18,209),(12,201),(24,185),(35,165),(41,145),(42,125),(49,105)],P[11][2])
# Preserve anti-aliased edges: restrict chroma correction to source pixels;
# never add alpha, highlights, geometric details or new pixels.
raw=ROOT/'art-source/material-polish-original'
# First-pass masks were kept for non-problematic classes; replace problem masks.
new=dict(encoded);stats=[]
for k in ['rogue','gunner','priest','mage','bard']:
 batch=[]
 for j in range(12):
  p=keypath(k,j);backup=raw/(p.parent.name+'-'+p.name);im=Image.open(backup).convert('RGBA');a=np.array(im);r,g,b,al=a.transpose(2,0,1).astype(float);L=.299*r+.587*g+.114*b;key=keyname(k,j)
  if k=='rogue':
   roi=review_poly(im,R[j]); col=(b>g*1.01)&(r>=g*.96)&(b>=r*.71)&(L>29)
   m=roi&col&(al>0)
  elif k in ['priest','gunner']:
   # Refine actual contour; remove warm skin via local chroma where possible.
   m,L=refine(im,k,j,np.zeros_like(L,dtype=bool))
  elif k=='bard':
   m,_=decode(key,a.shape[:2]); # exclude red ribbon and cloak, which are red not blonde
   col=((g-b)>(r-g)*.47)&(g>b+3)&(r>g+3)&(L>40)
   m=m&col
  else:
   m,_=decode(key,a.shape[:2]); # exclude peach inner ear / bright skin
   m=m&~((L>169)&((r-g)<65))
   # Remove observed cape overlaps in strike poses, below head/lock boundary.
   if j in (2,6,10):
    # green leakage is behind the shoulder on the lower left; cut cape edge.
    cut=review_poly(im,[(0,134),(48,126),(87,117),(118,119),(120,260),(0,260)])
    m &= ~cut
  m=binary_closing(m,structure=np.ones((3,3)))&(al>0)
  holes=binary_fill_holes(m)&~m; labs,_=label(holes);size=np.bincount(labs.ravel());valid=size<22;valid[0]=False;m|=valid[labs]&(al>0)
  batch.append((p,key,a,m,L,j))
 vals=np.concatenate([L[m] for _,_,a,m,L,j in batch]);lo,hi=np.percentile(vals,[2,98]);lo=max(20,lo-12);hi=min(255,hi+12)
 ref=np.array(Image.open(S/k/'00.png').convert('RGBA'));rm,_=decode('spr_'+k+'_0',ref.shape[:2])
 for p,key,a,m,L,j in batch:
  t=np.clip((L-lo)/max(1,hi-lo)*255,0,255).round().astype('uint8');new[key]=encode(m,t);base=harmonize(a,m,ref,rm);Image.fromarray(base).save(p,optimize=True)
 print(k,'touchup',flush=True)
SRC.write_text('var HAIR_PALETTES = '+json.dumps(palettes,separators=(',',':'))+';\nvar HAIR_MASKS = '+json.dumps(new,separators=(',',':'))+';\n')
manifest=json.loads((A/'manifest.json').read_text());
for v in manifest.values():v['sha256']=hashlib.sha256((A/v['file']).read_bytes()).hexdigest()
(A/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
# Re-render actual final image and masks from the saved registry.
encoded=new;review=Image.new('RGB',(1200,1170),'#35313a');d=ImageDraw.Draw(review);compare=Image.new('RGB',(770,1305),'#28242e');dc=ImageDraw.Draw(compare)
for row,k in enumerate(classes):
 for j in range(12):
  im=Image.open(keypath(k,j)).convert('RGBA');a=np.array(im);m,t=decode(keyname(k,j),a.shape[:2]);b=Image.fromarray(recolor(a,m,t,'midnight_raven'));b=b.crop(b.getbbox());b.thumbnail((98,108),Image.Resampling.NEAREST);review.paste(b,(j*100+(100-b.width)//2,row*130+18),b)
  if j in [0,2,6,10]:
   b=Image.fromarray(recolor(a,m,t,'original_blonde'));b=b.crop(b.getbbox());b.thumbnail((150,125),Image.Resampling.NEAREST);col={0:1,2:2,6:3,10:4}[j];compare.paste(b,(col*154+(154-b.width)//2,row*145+15),b)
 a=np.array(Image.open(S/k/'00.png').convert('RGBA'));m,t=decode('spr_'+k+'_0',a.shape[:2]);b=Image.fromarray(recolor(a,m,t,'original_blonde'));b=b.crop(b.getbbox());b.thumbnail((150,125),Image.Resampling.NEAREST);compare.paste(b,((154-b.width)//2,row*145+15),b);d.text((0,row*130),k,fill='white');dc.text((0,row*145),k,fill='white')
review.save(OUT/'RC37.22-hair-mask-review.png');compare.save(OUT/'RC37.22-material-comparison.png')
