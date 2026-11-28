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
 result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,es=s.enemies;sc.scene.pause();s.autoSpawn=false;s.mastery.enabled=false;es.clear();s.combat.clear();q.godMode=false;sc.cameras.main.resetFX();const z=s.arena.zones.find(z=>z.id==='banditCamp'),x=z.x,y=z.y;sc.cameras.main.centerOn(x,y);Object.assign(h,{x:x+80,y,heading:0,speed:0,atkCd:999,skillCd:999,classId:'knight',hp:200,maxHp:200});q.chain.length=0;q.groups.length=0;q.trail.seedStraight(h.x,h.y,0,800,q.cfg.trailResampleStep);const e=es.spawn('guardianBeast',x,y);es.rebuildGrid();const events=[];s.bus.on('bossImpact',d=>events.push(d));es.step(0,1/120);for(let i=0;i<75;i++){es.clock+=1/120;es.step(0,1/120);}sc.view.renderAlpha=1;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud();document.getElementById('panel').classList.add('hidden');window.__bossCheck={sc,s,e,h,events};return {state:e.state,kind:e.bossAttack?.kind,windup:e.bossAttack?.windup,hp:h.hp,version:window.__alphaVersion};}''')
 print(result,flush=True);assert result['state']=='windup' and result['kind']=='stomp',result
 page.wait_for_timeout(250);page.evaluate('()=>{const {sc}=window.__bossCheck;sc.view.draw();sc.enemyView.draw();sc.combatView.draw()}');page.wait_for_timeout(200);page.screenshot(path=str(root/'verification/rc3772-boss-warning.png'))
 impact=page.evaluate('''()=>{const {sc,s,e,h,events}=window.__bossCheck;const es=s.enemies;for(let i=0;i<65;i++){es.clock+=1/120;es.step(0,1/120);}for(const f of s.combat.skills.effects)f.life=f.duration*.8;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud();return {state:e.state,hp:h.hp,events,fx:s.combat.skills.effects.length};}''')
 print(impact,flush=True);assert impact['state']=='recover' and len(impact['events'])==1 and impact['fx']>0 and impact['hp']<result['hp'],impact
 page.wait_for_timeout(200);page.screenshot(path=str(root/'verification/rc3772-boss-impact.png'))
 assert not errors,errors
 (root/'verification/rc3772-boss-browser.json').write_text(json.dumps({'warning':result,'impact':impact,'errors':errors,'pass':True},indent=2));b.close()
