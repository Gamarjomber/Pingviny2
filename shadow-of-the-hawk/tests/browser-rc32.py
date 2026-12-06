from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=25000)
 page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=15000)
 page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
 page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
 results=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,w=s.warrior,q=s.squad,h=q.leader;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];const out=[];for(const cls of ['warrior','swordsman','archer','mage']){w.clearEffects();w.abilityCooldownLeft=0;w.abilityHeld=false;w.slashCd=100;s.combat.skills.clear();s.enemies.clear();Object.assign(h,{x:500,y:500,speed:63,classId:cls});const e=s.enemies.spawn('wolf',['archer','mage'].includes(cls)?600:536,500);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();w.update(.01,{ability:true});for(let i=0;i<6;i++){h.x+=12;w.update(.1,{ability:false});sc.combatView.draw();}const mid=e.hp;for(let i=0;i<45;i++){w.update(.1,{ability:false});sc.combatView.draw();}out.push({cls,mid,hp:e.hp,style:s.trance.value});}return out;}''')
 assert all(r['hp']<1000 for r in results),results
 assert next(r for r in results if r['cls']=='swordsman')['mid']==1000,results
 assert not errors,errors
 b.close()
(root/'verification/rc32-browser-paths.json').write_text(json.dumps({'results':results,'errors':errors},indent=2));print(results)
