from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=45000)
 page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
 page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{seed:123,waveLab:false,wing:["warrior","knight","mage","gunner"]})}')
 page.wait_for_function('window.__game.scene.getScene("Endless").enemyView?.images',timeout=30000)
 page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless');sc.sim.autoSpawn=false;sc.sim.squad.godMode=true;sc.cameras.main.resetFX();document.getElementById('panel').classList.add('hidden');}''')
 page.wait_for_timeout(500)
 # pause simulation, retain scene rendering and real textures, test the current runtime boss definitions
 result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,ev=sc.enemyView;sc.scene.pause();s.autoSpawn=false;s.enemies.clear();const x=h.x,y=h.y;const out=[];for(const cls of ['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard']){const e=s.enemies.spawn('koboldKnife',x+30,y);e.hp=e.maxHp=1000;s.enemies.hurt(e,1,x,y,140,'melee',{classId:cls,id:1,x,y});ev.draw();const i=ev.images.get(e.id);out.push({cls,kick:e.kx,hp:e.hp,angle:i.angle,scaleX:i.scaleX,scaleY:i.scaleY,tinted:i.isTinted,alpha:i.alpha});s.enemies.clear();ev.draw();}const boss=s.enemies.spawn('guardianBeast',x+65,y);for(let j=0;j<10;j++)s.enemies.hurt(boss,1,x,y,90,'ranged',{classId:'gunner',id:1,x,y});const bossKick=Math.hypot(boss.kx,boss.ky);s.enemies.clear();ev.draw();return {out,bossKick};}''')
 assert len(result['out'])==9 and all(i['hp']==999 and i['angle']==0 and abs(i['scaleX']-i['scaleY'])<.0001 and not i['tinted'] and i['alpha']==1 for i in result['out']),result
 assert result['bossKick']<=35.001,result
 # Native engine battle: warrior sweep over several gnolls, render sequential stages.
 setup=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,ev=sc.enemyView,c=sc.cameras.main;const z=s.arena.zones.find(z=>z.id==='banditCamp');const x=z.x,y=z.y;c.centerOn(x,y);h.x=x-12;h.y=y;h.heading=0;for(const [i,u] of q.chain.entries()){u.x=x-34-21*i;u.y=y+7;u.atkCd=999;u.skillCd=999;}h.atkCd=999;h.skillCd=999;s.autoSpawn=false;s.enemies.clear();s.combat.clear();q.godMode=true;for(let i=0;i<5;i++){const e=s.enemies.spawn('gnollRaider',x+7+Math.abs(i-2)*4,y+(i-2)*11);e.hp=i===2?1:e.maxHp;e.hitCd=999;}s.enemies.rebuildGrid();return {x,y};}''')
 page.wait_for_timeout(250);page.evaluate("()=>{const sc=window.__game.scene.getScene('Endless');sc.view.renderAlpha=1;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud()}");page.wait_for_timeout(150);page.screenshot(path=str(root/'verification/rc3760-before.png'))
 result['sweep']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,h=s.squad.leader;const before=s.enemies.list.map(e=>({id:e.id,x:e.x,y:e.y,hp:e.hp}));s.warrior.sweep(h,45,12,220,5);sc.view.draw();sc.enemyView.draw();sc.combatView.draw();return {before,after:s.enemies.list.map(e=>({id:e.id,hp:e.hp,kick:Math.hypot(e.kx,e.ky),dead:e.dead})),bodies:s.enemies.corpses.length};}''')
 assert result['sweep']['bodies']==1 and sum(i['kick']>0 for i in result['sweep']['after'])>=3,result
 page.wait_for_timeout(180);page.screenshot(path=str(root/'verification/rc3760-contact.png'))
 result['fall']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,ev=sc.enemyView;for(let j=0;j<30;j++)s.enemies.update(1/120);sc.view.draw();ev.draw();sc.combatView.draw();const c=s.enemies.corpses[0],i=ev.images.get(c.id);return {id:c.id,angle:i.angle,alpha:i.alpha,tinted:i.isTinted,alive:s.enemies.list.length};}''')
 assert result['fall']['alpha']==1 and not result['fall']['tinted'] and result['fall']['alive']==4,result
 page.wait_for_timeout(160);page.screenshot(path=str(root/'verification/rc3760-after.png'))
 result['clean']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,ev=sc.enemyView;const id=s.enemies.corpses[0].id;s.enemies.updateCorpses(.9);ev.draw();return !ev.images.has(id)&&!s.enemies.corpses.length;}''')
 assert result['clean'] and not errors,errors
 result['pass']=True;result['errors']=errors;(root/'verification/rc3760-impact-browser.json').write_text(json.dumps(result,indent=2));print(json.dumps(result),flush=True);b.close()
