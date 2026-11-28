from build_path import build_path
from pathlib import Path
import json, os, sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.mastery?.enabled',timeout=15000)
   page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim;s.autoSpawn=false;s.squad.godMode=true;for(let i=0;i<80;i++){const e=s.enemies.spawn('wolf',s.squad.leader.x+120,s.squad.leader.y+120);s.enemies.hurt(e,9999,0,0,0)}}''')
   page.locator('#mastery-panel button').first.wait_for(state='visible',timeout=10000)
   time=lambda:page.evaluate('window.__game.scene.getScene("Endless").sim.time')
   before=time();page.wait_for_timeout(350);assert time()==before
   assert page.locator('#mastery-panel button[data-branch]').count()==8
   assert page.locator('#mastery-confirm').is_disabled()
   if profile=='balanced':page.screenshot(path=str(root/'verification'/'rc37-mastery-preview.png'))
   choices=page.locator('#mastery-panel button[data-branch="a"]')
   for i in range(4):
    choices.nth(i).click()
    assert time()==before
   assert page.locator('#mastery-confirm').is_enabled()
   assert page.evaluate('window.__game.scene.getScene("Endless").sim.mastery.spent')==0
   page.locator('#mastery-confirm').click();page.locator('#mastery-panel').wait_for(state='hidden');page.wait_for_timeout(350)
   assert time()>before
   r['choice']=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim;return {levels:s.mastery.heroes().map(u=>u.mastery.level),xp:s.mastery.xp,spent:s.mastery.spent,cost:s.mastery.cost,level:s.mastery.level}}''')
   assert r['choice']=={'levels':[2,2,2,2],'xp':0,'spent':1,'cost':325,'level':2},r['choice']
   assert page.locator('[data-unit="leader"] .mastery-level').inner_text()=='Lv2'
   page.evaluate('window.__game.scene.getScene("Endless").sim.mastery.earn(325)')
   page.locator('#mastery-confirm').wait_for(state='visible');assert page.locator('#mastery-confirm').is_enabled()
   page.locator('#mastery-confirm').click();page.locator('#mastery-panel').wait_for(state='hidden')
   assert page.evaluate('window.__game.scene.getScene("Endless").sim.mastery.heroes().every(u=>u.mastery.level===3)')
   page.evaluate('window.__game.scene.getScene("Endless").restartRun()')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim.mastery.spent===0 && !window.__game.scene.getScene("Endless").sim.squad.leader.mastery')
   assert page.locator('#mastery-panel').count()==1 and page.locator('#mastery-xp').count()==1
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification/rc37-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
