from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=90000)
 page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=60000)
 page.evaluate('''()=>{const g=window.__game;for(const sc of g.scene.getScenes(true))g.scene.stop(sc.scene.key);g.scene.start('Endless',{seed:123,wing:['warrior','mage','knight','gunner']})}''')
 page.wait_for_function('window.__game.scene.getScene("Endless").combatAudio?.stats()',timeout=30000)
 result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader;sc.scene.pause();s.autoSpawn=false;s.mastery.enabled=false;s.enemies.clear();s.combat.clear();q.godMode=false;sc.cameras.main.resetFX();const z=s.arena.zones.find(z=>z.id==='banditCamp'),x=z.x,y=z.y;sc.cameras.main.centerOn(x,y);Object.assign(h,{x:x-60,y:y-35,heading:0,speed:63,atkCd:999,skillCd:999,classId:'knight'});q.chain.length=0;q.groups.length=0;q.trail.seedStraight(h.x,h.y,0,800,q.cfg.trailResampleStep);const a=q.addUnit('gunner'),b=q.addUnit('gunner');Object.assign(a,{x:x-45,y,unsettled:false,atkCd:0,skillCd:999});Object.assign(b,{x:x+45,y,atkCd:999,skillCd:999});const e=s.enemies.spawn('gnollRaider',x,y);e.hp=e.maxHp=10000;e.state='recover';e.stateTime=0;s.enemies.rebuildGrid();const events=[];s.bus.on('damage',d=>{if(d.kind==='enemy')events.push(d)});s.combat.updateUnit(a,0);for(let i=0;i<120&&!events.length;i++)s.combat.updateProjectiles(1/120);const first=events.at(-1);a.atkCd=999;for(let i=0;i<84;i++)s.update(1/120,{targetAngle:0,ability:false,dash:false,brake:false});const route=s.enemies.routeDistance;Object.assign(b,{x:e.x+55,y:e.y,unsettled:false,atkCd:0,skillCd:999});s.enemies.rebuildGrid();s.combat.updateUnit(b,0);for(let i=0;i<120&&!events.some(d=>d.movingCrossfire);i++)s.combat.updateProjectiles(1/120);const last=events.at(-1);sc.view.renderAlpha=1;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud();document.getElementById('panel').classList.add('hidden');return {first,last,route,events,marks:e.crossfireMarks,units:[a,b].map(u=>({mode:u.mode,unsettled:u.unsettled})),heroHP:h.hp,version:window.__alphaVersion};}''')
 print(json.dumps(result,ensure_ascii=False),flush=True)
 assert result['route']>=28 and result['first'] and not result['first']['crossfire'] and result['last']['movingCrossfire'],result
 assert not errors,errors
 page.wait_for_timeout(200);page.screenshot(path=str(root/'verification/rc3771-crowd-flank.png'))
 result['pass']=True;result['errors']=errors;(root/'verification/rc3771-crowd-browser.json').write_text(json.dumps(result,indent=2));b.close()
