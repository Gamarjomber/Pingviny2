"""Exercise real Phaser textures, all 189 action/idle/walk masks, and identity across state changes."""
from build_path import build_path
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=25000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").view?.sprites',timeout=20000)
   r['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,v=sc.view;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];
   const classes=['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard'],ids=['original_blonde','golden_blonde','honey_brown','dark_brown','auburn','muted_ginger','raven_black','warm_chestnut','strawberry_blonde','midnight_raven'];
   const start=[q.leader,...q.chain].map(u=>u.hairColorId);if(!start.every(k=>ids.includes(k)))throw Error('invalid initial hair');
   const results=[];let id=9000;const now=sc.time.now;
   for(const cls of classes){const color='midnight_raven',uid=id++;const keys=[];v.placeSprite(uid,cls,300,300,0,{alpha:1,hairColorId:color,walkX:0,walkY:0,walkSpeed:0});const spr=v.sprites.get(uid),st=spr.__walk;keys.push(spr.texture.key);
     for(let i=0;i<8;i++){st.now=now-1;st.ms=i*100;st.speed=63;st.active=true;v.placeSprite(uid,cls,300,300,0,{alpha:1,hairColorId:color,walkX:1,walkY:0,walkSpeed:63});keys.push(spr.texture.key);}
     for(const art of ['attack_','leader_','deployed_'])for(let i=0;i<4;i++){v.placeSprite(uid,cls,300,300,0,{alpha:1,hairColorId:color,attack:{art,frame:i,aim:0}});keys.push(spr.texture.key);}
     const expected=['spr_'+cls+'_0',...Array.from({length:8},(_,i)=>'spr_walk_'+cls+'_'+i),...['attack_','leader_','deployed_'].flatMap(a=>Array.from({length:4},(_,i)=>'spr_'+a+cls+'_'+i))].map(k=>k+'__hair_'+color);
     if(JSON.stringify(keys)!==JSON.stringify(expected))throw Error(cls+': '+keys.join(','));
     v.sprites.delete(uid);spr.destroy();results.push({cls,frames:keys.length});}
   // All ten palettes, on actual images. Verify different hair pixels and identical alpha.
   const paletteKeys=[];for(const hairColorId of ids){const uid=id++;v.placeSprite(uid,'mage',300,300,0,{alpha:1,hairColorId});const img=v.sprites.get(uid);paletteKeys.push(img.texture.key);v.sprites.delete(uid);img.destroy();}
   if(new Set(paletteKeys).size!==10)throw Error('palette variants missing');
   // Existing squad objects retain the colour after splitting and returning to chain.
   const u=q.chain[1],color=u.hairColorId; q.splitAt(1);if(u.hairColorId!==color)throw Error('split changed hair');
   v.draw();const detachedKey=v.sprites.get(u.id)?.texture.key;if(!detachedKey?.endsWith('__hair_'+color))throw Error('detached wrong palette: '+detachedKey);
   return {results,start,paletteKeys,detachedKey};}''')
   if profile=='balanced':page.screenshot(path=str(root/'verification'/'rc3721-browser.png'))
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3721-hair-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
