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
 page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader;sc.scene.pause();s.autoSpawn=false;s.enemies.clear();s.combat.clear();sc.cameras.main.resetFX();q.godMode=false;const z=s.arena.zones.find(z=>z.id==='banditCamp'),x=z.x,y=z.y;sc.cameras.main.centerOn(x,y);Object.assign(h,{x:x-23,y,heading:0,skillCd:999,atkCd:999,hp:h.maxHp,speed:0,classId:'warrior'});for(const [i,u] of q.chain.entries())Object.assign(u,{x:x-45-i*20,y:y+5,atkCd:999,skillCd:999});window.dominoEvents=[];s.bus.on('dominoImpact',e=>window.dominoEvents.push(e));const a=s.enemies.spawn('gnollRaider',x,y),b=s.enemies.spawn('gnollRaider',x+18,y);s.enemies.spawn('gnollRaider',x+36,y);for(const e of s.enemies.list){e.state='recover';e.stateTime=0;}s.enemies.rebuildGrid();window.testDomino={a,b};window.renderDomino=()=>{sc.view.renderAlpha=1;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud()};document.getElementById('panel').classList.add('hidden');window.renderDomino();}''')
 page.wait_for_timeout(250);page.screenshot(path=str(root/'verification/rc3769-domino-before.png'))
 result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,h=s.squad.leader,{a,b}=window.testDomino;const hp=b.hp;s.enemies.burn(a);s.warrior.sweep(h,30,12,250,1);for(let i=0;i<90&&!window.dominoEvents.length;i++)s.enemies.update(1/120);window.renderDomino();return {events:window.dominoEvents,beforeHP:hp,afterHP:b.hp,burning:b.burnUntil>s.enemies.clock,fx:s.combat.skills.effects.map(e=>e.kind),godMode:s.squad.godMode};}''')
 print(result,flush=True)
 assert result['events'] and result['events'][0]['kind']=='body' and result['afterHP']<result['beforeHP'] and result['burning'] and 'fire' in result['fx'] and not result['godMode'],result
 page.wait_for_timeout(200);page.screenshot(path=str(root/'verification/rc3769-domino-contact.png'));assert not errors,errors
 result['pass']=True;result['errors']=errors;(root/'verification/rc3769-domino-browser.json').write_text(json.dumps(result,indent=2));b.close()
