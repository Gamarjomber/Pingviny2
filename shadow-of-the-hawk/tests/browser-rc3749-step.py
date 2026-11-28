from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
row={'profile':'balanced','pass':False,'errors':[]}
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':960,'height':540});page.on('pageerror',lambda e:row['errors'].append(str(e)))
  page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=30000)
  page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=25000)
  page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
  page.wait_for_function('window.__game.scene.getScene("Endless").view?.sprites.size>0',timeout=20000)
  row['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,v=sc.view;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];const out=[],dt=1/120;
  for(const cls of ['knight','warrior','swordsman','rogue','archer','gunner','mage','bard']){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];q.transferEffects=[];Object.assign(h,{classId:'priest',x:500,y:500,hp:h.maxHp,atkCd:999,skillCd:999});const u=q.addUnit(cls);Object.assign(u,{x:520,y:500,mode:'travel',skillCd:999,atkCd:0,unsettled:false});const e=s.enemies.spawn('wolf',530,500);e.hp=e.maxHp=10000;s.enemies.rebuildGrid();let frames=[],keys=[],started=false,walk=null;
  for(let i=0;i<180;i++){q.motionOrigins.set(u,{x:u.x-63*dt,y:u.y});s.combat.update(dt);const a=s.combat.actionSnapshot(u);v.draw();const key=v.sprites.get(u.id)?.texture.key;if(a.type==='basic'&&a.frame!==null){started=true;if(frames.at(-1)!==a.frame){frames.push(a.frame);keys.push(key);}}if(started&&a.phase===null){walk=key;break;}}
  out.push({cls,frames,keys,walk});}return out;}''')
  for c in row['cases']:
   cls=c['cls'];assert c['frames']==list(range(9)),c
   for i,key in enumerate(c['keys']):assert key.startswith(f'spr_pl_basic_move_{cls}_{i}__hair_'),c
   assert c['walk'].startswith('spr_walk_'+cls+'_'),c
  assert not row['errors'],row['errors'];row['pass']=True;b.close()
except Exception as e:row['error']=repr(e)
finally:
 (ROOT/'verification'/'rc3749-step-browser.json').write_text(json.dumps(row,indent=2));print(json.dumps(row,ensure_ascii=False))
raise SystemExit(0 if row['pass'] else 1)
