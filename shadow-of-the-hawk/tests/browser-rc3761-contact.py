from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json,sys,os
root=Path(__file__).resolve().parents[1]
r={'pass':False,'errors':[]}
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':1366,'height':768});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=45000)
  page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=30000)
  page.keyboard.press('Shift')
  page.evaluate('()=>{const g=window.__game;for(const sc of g.scene.getScenes(true))g.scene.stop(sc.scene.key);g.scene.start("Endless",{seed:123,wing:["gunner","knight","mage","warrior"]})}')
  page.wait_for_function('window.__game.scene.getScene("Endless").combatAudio?.stats()',timeout=30000)
  page.keyboard.press('Shift');page.wait_for_function('window.__game.scene.getScene("Endless").combatAudio.stats().state==="running"',timeout=15000)
  page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader;sc.scene.pause();s.autoSpawn=false;s.enemies.clear();s.combat.clear();sc.cameras.main.resetFX();const z=s.arena.zones.find(z=>z.id==='banditCamp');const x=z.x,y=z.y;sc.cameras.main.centerOn(x,y);Object.assign(h,{x:x-20,y,heading:0,hp:h.maxHp,skillCd:999,atkCd:999});for(const [i,u] of q.chain.entries()){Object.assign(u,{x:x-48-i*18,y:y+10,atkCd:999,skillCd:999});}q.godMode=true;document.getElementById('panel').classList.add('hidden');sc.view.renderAlpha=1;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud();}''')
  page.wait_for_timeout(200)
  r['shots']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader;const z=s.arena.zones.find(z=>z.id==='banditCamp'),x=z.x,y=z.y;q.world.solids=[];const u=q.chain.find(u=>u.classId==='gunner')??h;Object.assign(u,{x:x-25,y,heading:0,atkCd:0,skillCd:999,mode:u===h?u.mode:'travel',speed:63});const e=s.enemies.spawn('gnollRaider',x+35,y);e.hp=e.maxHp=1000;e.hitCd=999;s.enemies.rebuildGrid();const events=[];const a=s.bus.on('attack',e=>{if(e.classId==='gunner')events.push({kind:e.kind,pose:s.combat.actionSnapshot(u),audio:sc.combatAudio.stats(),x:e.x,y:e.y});});const old=sc.combatAudio.stats().serial;for(let i=0;i<150&&!events.length;i++){if(u===h)q.prevHead={x:u.x-63/120,y:u.y};else q.motionOrigins.set(u,{x:u.x-63/120,y:u.y});s.combat.update(1/120);}sc.view.draw();sc.enemyView.draw();sc.combatView.draw();const sprite=sc.view.sprites.get(u===h?0:u.id);a();return {events,old,after:sc.combatAudio.stats(),texture:sprite.texture.key,tint:sprite.isTinted,angle:sprite.angle,scaleX:sprite.scaleX,scaleY:sprite.scaleY,alpha:sprite.alpha,unitX:u.x,visualX:sprite.x,projectiles:s.combat.projectiles.length};}''')
  assert len(r['shots']['events'])==1,r['shots']
  assert r['shots']['events'][0]['pose']['frame']==4,r['shots']
  assert r['shots']['after']['serial']>r['shots']['old'] and r['shots']['after']['buffers']>=1,r['shots']
  assert r['shots']['angle']==0 and not r['shots']['tint'] and r['shots']['alpha']==1 and abs(r['shots']['scaleX']-r['shots']['scaleY'])<1e-7,r['shots']
  page.wait_for_timeout(180);page.screenshot(path=str(root/'verification/rc3761-contact.png'))
  r['impact']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim;const before=sc.combatAudio.stats();let impacts=[];const off=s.bus.on('projectileImpact',e=>impacts.push(e));for(let i=0;i<80&&s.combat.projectiles.length;i++)s.combat.updateProjectiles(1/120);off();sc.view.draw();sc.enemyView.draw();sc.combatView.draw();return {before,after:sc.combatAudio.stats(),impacts,enemyHp:s.enemies.list[0].hp};}''')
  assert r['impact']['enemyHp']<1000 and r['impact']['impacts'] and not r['impact']['impacts'][0]['wall'],r['impact']
  assert r['impact']['after']['serial']>r['impact']['before']['serial'],r['impact']
  page.wait_for_timeout(160);page.screenshot(path=str(root/'verification/rc3761-impact.png'))
  # Actual game graph accepts the nine distinct cue buffers and has a hard polyphony cap.
  r['mix']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),a=sc.combatAudio,c=sc.cameras.main.worldView;const before=a.stats();let accepted=0;for(const cls of ['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard'])if(a.play(cls,{x:c.centerX,y:c.centerY}))accepted++;for(let i=0;i<60;i++)a.play('blast',{x:c.centerX+(i%9-4)*24,y:c.centerY+(Math.floor(i/9)-3)*24});return {before,after:a.stats(),accepted};}''')
  assert r['mix']['accepted']>=8 and r['mix']['after']['voices']<=24,r['mix']
  page.wait_for_timeout(650)
  r['cleanup']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless');window.__oldAudio=sc.combatAudio;window.__oldBus=sc.sim.bus;const before=sc.combatAudio.stats();sc.scene.resume();sc.scene.restart({seed:123,wing:['gunner','knight','mage','warrior']});return before;}''')
  assert r['cleanup']['voices']==0,r['cleanup']
  page.wait_for_function('window.__game.scene.getScene("Endless").combatAudio!==window.__oldAudio && window.__game.scene.getScene("Endless").combatAudio?.stats()',timeout=30000)
  r['restart']=page.evaluate('''()=>{const a=window.__oldAudio,b=window.__oldBus,sc=window.__game.scene.getScene('Endless'),before=a.stats();b.emit('attack',{kind:'projectile',classId:'gunner',x:sc.sim.squad.leader.x,y:sc.sim.squad.leader.y});return {before,after:a.stats(),fresh:sc.combatAudio.stats()};}''')
  assert r['restart']['before']['closed'] and r['restart']['before']['serial']==r['restart']['after']['serial'],r['restart']
  assert not r['errors'],r['errors'];r['pass']=True;b.close()
except Exception as e:r['error']=repr(e)
finally:
 (root/'verification/rc3761-contact-browser.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,ensure_ascii=False),flush=True)
raise SystemExit(0 if r['pass'] else 1)
