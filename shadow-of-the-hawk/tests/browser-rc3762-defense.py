from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1];r={'pass':False,'errors':[]}
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':1366,'height':768});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=45000)
  page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=30000)
  page.evaluate('''()=>{const g=window.__game;for(const sc of g.scene.getScenes(true))g.scene.stop(sc.scene.key);g.scene.start('Endless',{seed:123,wing:['knight','warrior','mage','priest']})}''')
  page.wait_for_function('window.__game.scene.getScene("Endless").combatAudio?.stats()',timeout=30000)
  page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader;sc.scene.pause();s.autoSpawn=false;s.enemies.clear();s.combat.clear();sc.cameras.main.resetFX();q.tactical=true;q.godMode=false;const z=s.arena.zones.find(z=>z.id==='banditCamp'),x=z.x,y=z.y;sc.cameras.main.centerOn(x,y);Object.assign(h,{x,y,heading:0,skillCd:1,atkCd:0,hp:h.maxHp,speed:0});q.chain.length=0;q.groups.length=0;for(const c of ['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard'])q.addUnit(c);const n=q.chain.length;for(let i=0;i<n;i++){const a=2*Math.PI*(n-1-i)/n,xx=x+40*Math.cos(a),yy=y+40*Math.sin(a);q.sendCd=0;if(!q.sendTail(xx,yy))throw Error('send failed '+i);const g=q.groups.at(-1);Object.assign(g.units[0],{x:xx,y:yy,atkCd:0,skillCd:1});q.deployTravel(g);g.launchLocked=false;g.leftContact=true;}for(let i=0;i<20;i++){const a=2*Math.PI*i/20;s.enemies.spawn('gnollRaider',x+95*Math.cos(a),y+95*Math.sin(a));}s.enemies.rebuildGrid();window.defense={casts:{},down:0,t:0};s.bus.on('classSkill',e=>{const a=window.defense.casts;a[e.classId]=(a[e.classId]??0)+1});s.bus.on('unitDown',()=>window.defense.down++);window.defenseStep=(n)=>{const d=window.defense;for(let i=0;i<n;i++){for(const u of [h,...q.aliveUnits()]){u.hurtGrace=Math.max(0,(u.hurtGrace??0)-1/120);u.fieldShieldTime=Math.max(0,(u.fieldShieldTime??0)-1/120);if(!u.fieldShieldTime)u.fieldShield=0;}s.enemies.update(1/120);s.combat.update(1/120);d.t+=1/120;}sc.view.renderAlpha=1;sc.view.draw();sc.enemyView.draw();sc.combatView.draw();sc.drawHud();return {t:d.t,casts:d.casts,down:d.down,leader:h.hp,held:q.groups.map(g=>({classId:g.units[0].classId,hp:g.units[0].hp})),enemies:s.enemies.list.filter(e=>!e.dead).length,fields:s.combat.skills.fields.length,effects:s.combat.skills.effects.length,godMode:q.godMode};};document.getElementById('panel').classList.add('hidden');}''')
  r['combat']=page.evaluate('window.defenseStep(360)');page.wait_for_timeout(180);page.screenshot(path=str(root/'verification/rc3762-defense-combat.png'))
  r['20s']=page.evaluate('window.defenseStep(2040)');r['30s']=page.evaluate('window.defenseStep(1200)');page.wait_for_timeout(180);page.screenshot(path=str(root/'verification/rc3762-defense-after.png'))
  assert r['30s']['leader']>0 and r['30s']['down']==0 and len(r['30s']['held'])==9 and r['30s']['enemies']==0,r
  assert all(c in r['30s']['casts'] for c in ['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard']),r
  assert not r['30s']['godMode'] and not r['errors'],r
  r['pass']=True;b.close()
except Exception as e:r['error']=repr(e)
finally:
 (root/'verification/rc3762-defense-browser.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,ensure_ascii=False),flush=True)
raise SystemExit(0 if r['pass'] else 1)
