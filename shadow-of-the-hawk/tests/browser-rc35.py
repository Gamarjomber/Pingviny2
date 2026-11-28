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
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   r['casts']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,k=s.combat.skills;s.autoSpawn=false;q.godMode=true;q.world.solids=[];const out=[];for(const id of ['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard']){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];q.leader.fieldShield=0;q.leader.fieldShieldTime=0;q.leader.songCharge=0;q.leader.skillRally=0;const u=q.addUnit(id),a=q.addUnit('archer'),b=q.addUnit('gunner');const x=q.leader.x,y=q.leader.y;for(const z of [u,a,b])Object.assign(z,{x:x+8,y,skillCd:0,unsettled:false,hp:z.maxHp*.5});for(const [dx,dy] of [[15,0],[20,5],[-18,0]]){const e=s.enemies.spawn('wolf',x+dx,y+dy);e.hp=500;e.maxHp=1000;e.state='windup';}s.enemies.rebuildGrid();const events=[];const off=q.bus.on('roleArt',e=>events.push(e));const cast=k.cast(u);off();sc.view.draw();sc.combatView.draw();out.push({id,cast,events});}return out;}''')
   assert all(x['cast'] and x['events'] and x['events'][0]['role']=='guard' for x in r['casts']),r['casts'];assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(r,flush=True)
 b.close()
(root/'verification/rc35-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
