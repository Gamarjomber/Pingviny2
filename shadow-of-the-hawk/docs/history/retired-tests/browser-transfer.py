from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
root=Path(sys.argv[1]);out=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True,timeout=10000)
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'errors':[],'pass':False};out.append(r);page=b.new_page(viewport={'width':1366,'height':768})
  page.on('pageerror',lambda e,r=r:r['errors'].append(str(e)))
  try:
   page.set_content((root/'dist'/f'Shadow-alpha-0.01-RC12-{profile}.html').read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.getScenes(true).some(s=>s.sys.settings.key==="MainMenu")',timeout=15000)
   page.evaluate('''()=>{let g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}''')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
   r['state']=page.evaluate('''()=>{const scene=window.__game.scene.getScene('Endless'),q=scene.sim.squad;scene.sim.autoSpawn=false;scene.sim.enemies.clear();q.world.solids.length=0;const ids=q.chain.map(u=>u.id);const ok=q.splitAt(1),g=q.groups[0];return {ok,ids,classes:g?.units.map(u=>u.classId),effects:q.transferEffects.length,radius:g?.radius}}''')
   assert r['state']['ok'],r['state'];page.wait_for_timeout(100)
   if profile=='balanced':page.screenshot(path=str(root/'dist'/'RC12-transfer-preview.png'))
   r['rejoin']=page.evaluate('''()=>{const q=window.__game.scene.getScene('Endless').sim.squad,g=q.groups[0];if(!g)return null;g.cx=q.leader.x;g.cy=q.leader.y+q.groupRadius(g)+q.cfg.leaderRadius-.1;g.units.forEach(u=>{u.x=g.cx+g.slots[u.slot].x;u.y=g.cy+g.slots[u.slot].y});g.age=2;g.leftContact=true;q.prevHead={x:q.leader.x,y:q.leader.y-2};q.checkRejoin();return {remaining:q.groups.length,ids:q.chain.map(u=>u.id),effects:q.transferEffects.filter(f=>f.kind==='rejoin').length}}''')
   page.wait_for_timeout(500);assert r['rejoin'] and r['rejoin']['remaining']==0 and r['rejoin']['ids']==r['state']['ids'],r['rejoin'];assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=str(e)
  finally:page.close()
  print(r,flush=True)
 b.close()
(root/'verification'/'browser-transfer.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
