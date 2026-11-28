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
   r['combos']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,k=s.combat.skills;s.autoSpawn=false;q.godMode=true;q.world.solids=[];const out=[];for(const [pre,post,kind] of [['mage','warrior','fireBurst'],['knight','rogue','execution'],['warrior','gunner','piercingShock'],['archer','swordsman','deepCut'],['rogue','knight','shieldWave'],['swordsman','archer','bindingVolley'],['archer','mage','flashover']]){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];const a=q.addUnit(pre),c=q.addUnit(post);const x=q.leader.x,y=q.leader.y;Object.assign(a,{x:x+5,y,skillCd:0});Object.assign(c,{x:x+8,y,skillCd:0});const e=s.enemies.spawn('wolf',x+25,y);e.hp=e.maxHp=1000;const f=s.enemies.spawn('wolf',x+36,y+1);f.hp=f.maxHp=1000;f.state='windup';s.enemies.rebuildGrid();const events=[];const off=q.bus.on('catalyst',e=>events.push(e));k.hit(a,e,5,0);k.hit(c,e,5,0);off();sc.view.draw();sc.combatView.draw();out.push({kind,events,nearHp:f.hp,nearSlow:f.slowTime});}return out;}''')
   assert all(x['events'] and x['events'][0]['kind']==x['kind'] for x in r['combos']),r['combos'];assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification/rc36-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
