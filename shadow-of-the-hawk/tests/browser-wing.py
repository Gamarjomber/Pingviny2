from build_path import build_path
from pathlib import Path
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ('balanced','horde','tactical'):
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r)
  page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('window.__game.scene.getScene("MainMenu").activate("endless")')
   page.wait_for_function('window.__game.scene.isActive("EndlessWing") && window.__game.scene.getScene("EndlessWing").slots?.length===4',timeout=10000)
   page.wait_for_timeout(500)
   for _ in range(4):page.mouse.click(637,494);page.wait_for_timeout(120)
   r['selection']=page.evaluate('window.__game.scene.getScene("EndlessWing").slots');assert r['selection']==['gunner']*4,r
   if profile=='balanced':page.screenshot(path=str(ROOT/'verification/wing-preview.png'),timeout=8000)
   page.mouse.click(1101,653)
   page.wait_for_function('window.__game.scene.isActive("Endless") && window.__game.scene.getScene("Endless").sim?.squad?.chain.length===3',timeout=15000)
   r['run']=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad;s.sim.autoSpawn=false;q.godMode=true;return {leader:q.leader.classId,hud:s.chainBar.leaderClass,chain:q.chain.map(u=>u.classId),names:[q.leader,...q.chain].map(u=>u.name),leaderId:q.leader.id};}''')
   assert r['run']['leader']==r['run']['hud']=='gunner' and r['run']['chain']==['gunner']*3,r
   assert len(set(r['run']['names']))==4,r
   page.keyboard.press('r')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.autoSpawn===true && window.__game.scene.getScene("Endless").sim.squad.chain.length===3',timeout=10000)
   r['restart']=page.evaluate('window.__game.scene.getScene("Endless").wing');assert r['restart']==['gunner']*4,r
   assert not r['errors'],r;r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r,ensure_ascii=False),flush=True)
 b.close()
(ROOT/'verification/wing-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
