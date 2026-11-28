from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import label
import shutil,json
root=Path(__file__).resolve().parents[1]
raw=root/'art-source/animation-reset/warrior';raw.mkdir(parents=True,exist_ok=True)
src=raw/'attack-source.png'
ref=Image.open(root/'art-source/walk-revamp/warrior-idle.png').convert('RGBA');ra=np.array(ref)
def isgreen(a):
 r,g,b=a[:,:,:3].astype(float).transpose(2,0,1);return (g>r*1.12+4)&(g>b*1.13+4)&(g>20)
refgreen=isgreen(ra);refsolid=ra[:,:,3]>200
pals=[np.unique(ra[refsolid&(~refgreen),:3],axis=0),np.unique(ra[refsolid&refgreen,:3],axis=0)];trees=[cKDTree(p.astype(float)) for p in pals]
sheet=Image.open(src).convert('RGBA');result=[];boxes=[]; scale=.285
# Vertical gaps determined from alpha, not equal grid.
for j in range(8):
 row,col=divmod(j,4);xs=[[0,430,850,1310,1774],[0,445,918,1340,1774]][row];crop=sheet.crop((xs[col],row*443,xs[col+1],887 if row else 443));a=np.array(crop)
 mask=a[:,:,3]>=180;labels,num=label(mask);counts=np.bincount(labels.ravel());counts[0]=0;mask=labels==counts.argmax();a[~mask]=0;a[mask,3]=255
 im=Image.fromarray(a);bbox=im.getbbox();im=im.crop(bbox);w,h=im.size;nw,nh=round(w*scale),round(h*scale);assert nw<=126 and nh<=125
 a=np.array(im.resize((nw,nh),Image.Resampling.NEAREST));m=a[:,:,3]>0;g=isgreen(a)
 for kind,sel in enumerate([m&~g,m&g]):
  if sel.any():a[sel,:3]=pals[kind][trees[kind].query(a[sel,:3].astype(float))[1]]
 # Ground anchor stays fixed. No frame-specific scaling.
 feet=np.where(m[max(0,nh-10):,:])[1];center=float(np.median(feet));x=max(1,min(127-nw,round(64-center)));y=125-nh
 out=Image.new('RGBA',(128,128));out.paste(Image.fromarray(a),(x,y));out.save(raw/f'attack_{j:02}.png');result.append(out);boxes.append([j,bbox,nw,nh,x,y])
print(boxes)
board=Image.new('RGB',(4*256,2*284+144),'#221f29');d=ImageDraw.Draw(board)
for i,im in enumerate(result):
 x=i%4*256;y=i//4*284;thumb=im.resize((256,256),Image.Resampling.NEAREST);board.paste(thumb,(x,y+24),thumb);d.text((x+8,y+5),f'{i+1} / 8',fill='white')
board.paste(ref,(0,568),ref);d.text((140,610),'Original PixelLab idle (128 x 128)',fill='white');board.save(root/'verification/RC37.24-warrior-attack-preview.png')
frames=[]
for im in result:
 bg=Image.new('RGBA',(128,128),'#221f29');bg.alpha_composite(im);frames.append(bg.resize((384,384),Image.Resampling.NEAREST).convert('RGB'))
frames[0].save(root/'verification/RC37.24-warrior-attack.gif',save_all=True,append_images=frames[1:],duration=[100,120,140,60,80,110,110,80],loop=0,disposal=2)
(raw/'animation.json').write_text(json.dumps({'class':'warrior','type':'basic_attack','size':[128,128],'frames':8,'fps':10,'contactFrame':3,'durationsMs':[100,120,140,60,80,110,110,80],'pivot':[64,125],'source':'generated sheet, nearest-neighbor, original palette, binary alpha'},indent=2)+'\n')
