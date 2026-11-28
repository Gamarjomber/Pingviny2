from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  row={'profile':profile,'pass':False,'errors':[]};rows.append(row);pg=b.new_page(viewport={'width':1280,'height':800});pg.on('pageerror',lambda e:row['errors'].append(str(e)))
  try:
   pg.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
   pg.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
   pg.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["knight","warrior","mage","priest"]})}')
   pg.wait_for_function('window.__game.scene.getScene("Endless").combatView',timeout=25000)
   row['checks']=pg.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,c=s.combat,h=q.leader;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];const out=[];for(const id of ['knight','warrior','swordsman','rogue','archer','mage','gunner','bard']){c.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];Object.assign(h,{classId:'knight',x:480,y:500,hp:30});const u=q.addUnit(id),a=q.addUnit('knight');Object.assign(u,{x:500,y:500,hp:30,atkCd:0,skillCd:999});Object.assign(a,{x:520,y:500,hp:30});const ranged=['archer','mage','gunner','bard'].includes(id),e=s.enemies.spawn('wolf',ranged?575:515,500);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();c.updateUnit(u,.01);if(ranged)c.updateProjectiles(.65);if(!(e.hp<1000&&u.hp>30))throw Error('no self healing '+id);if(ranged&&!(a.hp===32&&h.hp===32))throw Error('no ally heal '+id);if(!ranged&&a.hp!==30)throw Error('melee ally heal '+id);sc.view.draw();sc.combatView.draw();out.push({id,self:u.hp,ally:a.hp,leader:h.hp});}return out;}''')
   assert not row['errors'],row['errors'];row['pass']=True
  except Exception as e:row['error']=repr(e)
  finally:pg.close()
  print(json.dumps(row),flush=True)
 b.close()
(root/'verification'/'rc3729-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
