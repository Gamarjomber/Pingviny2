from build_path import build_path
from pathlib import Path
import json,os,time
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=30000)
 page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
 page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
 page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.art',timeout=20000)
 page.keyboard.press('Tab')
 import math
 for i in range(50):
  a=i*.21;page.mouse.move(640+260*math.cos(a),400+190*math.sin(a));
  if i in (9,30):page.keyboard.press('Space')
  if i in (18,40):page.keyboard.press('F')
  page.wait_for_timeout(250)
  if page.locator('#mastery-confirm').is_visible():
   for button in page.locator('#mastery-panel button[data-branch="a"]').all():button.click()
   if page.locator('#mastery-confirm').is_enabled():page.locator('#mastery-confirm').click()
 state=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim;return {time:s.time,hp:s.squad.leader.hp,kills:sc.kills,autoSpawn:s.autoSpawn,god:!!s.squad.godMode,enemies:s.enemies.list.length,gameOver:s.gameOver,level:s.mastery.level};}''')
 assert state['time']>3 and state['autoSpawn'] and not state['god'] and not errors,(state,errors)
 page.screenshot(path=str(root/'verification'/'rc3719-live.png'));(root/'verification'/'rc3719-live-browser.json').write_text(json.dumps({'pass':True,'state':state,'errors':errors},indent=2)+'\n');print(state);b.close()
