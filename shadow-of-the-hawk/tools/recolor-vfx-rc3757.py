"""One-time palette migration for class-specific VFX. Preserves alpha and bright edge contrast.
Run on the originally imported RC37.57 frames only (not on already recolored art).
"""
from pathlib import Path
from PIL import Image
import json,hashlib,re
root=Path(__file__).resolve().parents[1]; assets=root/'assets'; p=assets/'manifest.json'; manifest=json.loads(p.read_text())
# Color ramps: dark/saturated body, pale impact highlight. Neutral hits stay neutral.
ramps={
 'cleave':((171,47,55),(255,224,210)), 'cast_warrior':((171,47,55),(255,224,210)),
 'cross':((46,148,150),(219,255,246)), 'quickdraw':((46,148,150),(219,255,246)), 'cast_swordsman':((46,148,150),(219,255,246)),
 'shield':((59,119,190),(221,241,255)), 'cast_knight':((59,119,190),(221,241,255)),
 'dagger':((124,75,180),(234,216,255)), 'cast_rogue':((124,75,180),(234,216,255)),
 'cast_song':((202,104,102),(255,222,202)), 'song_impact':((202,104,102),(255,222,202)),
 'field_trap':((113,157,65),(226,243,170)), 'cast_archer':((113,157,65),(226,243,170))}
count=0
for a in manifest.values():
 f=a['file'];m=re.fullmatch(r'vfx/rc3757/(\w+?)(?:_\d+)?\.png',f)
 if not m or m[1] not in ramps:continue
 lo,hi=ramps[m[1]]; im=Image.open(assets/f).convert('RGBA');pix=[]
 for r,g,b,alpha in im.getdata():
  v=max(r,g,b)/255; t=max(0,(v-.62)/.38); c=[round(lo[i]*min(1,v/.62)*(1-t)+hi[i]*t) for i in range(3)]
  pix.append((*c,alpha) if alpha else (0,0,0,0))
 im.putdata(pix);im.save(assets/f,optimize=True);a['sha256']=hashlib.sha256((assets/f).read_bytes()).hexdigest();count+=1
p.write_text(json.dumps(manifest,indent=2)+'\n');print('Recolored',count,'class-specific textures')
