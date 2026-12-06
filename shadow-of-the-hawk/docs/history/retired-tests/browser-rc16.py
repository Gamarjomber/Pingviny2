from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
root=Path(sys.argv[1]);old=Path(sys.argv[2]);out=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True,timeout=10000)
 for label,html in [('RC15-reproduction',old),('balanced',root/'dist'/'Shadow-alpha-0.01-RC16-pristine-balanced.html')]:
  r={'profile':label,'errors':[],'pass':False};out.append(r);page=b.new_page(viewport={'width':1366,'height':768});page.on('pageerror',lambda e,r=r:r['errors'].append(str(e)))
  try:
   page.set_content(html.read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.getScenes(true).some(s=>s.sys.settings.key==="MainMenu")',timeout=15000)
   page.evaluate('''()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}''')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   r['clicks']=[]
   for iteration in range(2 if label.startswith('RC15') else 4):
    row=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim;s.autoSpawn=false;s.squad.godMode=true;s.enemies.clear();let n=()=>s.squad.trackedUnitCount();let start=n();document.querySelector('[data-act=rm]').click();let removed=start-n();document.querySelector('[data-act=add]').click();let added=n()-(start-removed);return {start,removed,added,end:n()};}''')
    r['clicks'].append(row)
    if iteration<(1 if label.startswith('RC15') else 3):
     page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless');window.__previousSim=sc.sim;sc.scene.restart();}''')
     page.wait_for_function('window.__game.scene.getScene("Endless").sim!==window.__previousSim && window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   if label.startswith('RC15'):
    assert r['clicks'][1]['removed']==2 and r['clicks'][1]['added']==2,r
   else:
    assert all(x['added']==x['removed']==1 and x['start']==x['end'] for x in r['clicks']),r
    r['bounce']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,old=q.world.solids;const prev={x:h.x,y:h.y,heading:h.heading,speed:h.speed,bounce:q.bounceLeft};q.world.solids=[{kind:'rect',x:h.x+6,y:h.y-60,w:25,h:120}];h.heading=0;h.speed=63;q.bounceLeft=0;let score=s.trance.score,value=s.trance.value;q.resolveLeaderCollisions();const result={score:s.trance.score-score,trance:s.trance.value-value,action:s.trance.lastAction};q.world.solids=old;h.x=prev.x;h.y=prev.y;h.heading=prev.heading;h.speed=prev.speed;q.bounceLeft=prev.bounce;return result;}''')
    assert r['bounce']['score']==50 and r['bounce']['trance']==8 and r['bounce']['action']=='bounce',r
    page.wait_for_timeout(220);r['hud']=page.locator('#trancehud').inner_text();assert 'Рикошет' in r['hud'],r
    # A scene switch exercises cleanup across the shared panel, not only restart.
    page.evaluate('''()=>{const g=window.__game;g.scene.stop('Endless');g.scene.start('SnakeDemo');}''')
    page.wait_for_function('window.__game.scene.isActive("SnakeDemo") && window.__game.scene.getScene("SnakeDemo").sim?.squad?.chain?.length>1',timeout=15000)
    r['sandbox']=page.evaluate('''()=>{const s=window.__game.scene.getScene('SnakeDemo').sim;let n=()=>s.squad.trackedUnitCount(),a=n();document.querySelector('[data-act=rm]').click();let b=n();document.querySelector('[data-act=add]').click();return {removed:a-b,added:n()-b};}''')
    assert r['sandbox']=={'removed':1,'added':1},r
   assert not r['errors'],r
   r['pass']=True
  except Exception as e:r['error']=str(e)
  finally:page.close()
  print(r,flush=True)
 b.close()
(root/'verification'/'browser-rc16.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));sys.exit(0 if all(r['pass'] for r in out) else 1)
