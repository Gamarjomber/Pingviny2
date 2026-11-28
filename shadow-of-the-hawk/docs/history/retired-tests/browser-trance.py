from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
root=Path(sys.argv[1]);out=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True,timeout=10000)
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'errors':[],'pass':False};out.append(r);page=b.new_page(viewport={'width':1366,'height':768});page.on('pageerror',lambda e,r=r:r['errors'].append(str(e)))
  try:
   page.set_content((root/'dist'/f'Shadow-alpha-0.01-RC16-pristine-{profile}.html').read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.getScenes(true).some(s=>s.sys.settings.key==="MainMenu")',timeout=15000)
   page.evaluate('''()=>{let g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}''')
   page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1 && document.querySelector("#trancehud")',timeout=15000)
   page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,h=s.squad.leader;s.autoSpawn=false;s.enemies.clear();s.squad.godMode=true;s.arena.solids.length=0;for(let i=0;i<200;i++){let a=i*2.399963,r=35+80*Math.sqrt((i+.5)/200);s.enemies.spawn('wolf',h.x+Math.cos(a)*r,h.y+Math.sin(a)*r);}s.enemies.rebuildGrid();}''')
   page.mouse.move(1100,400);page.keyboard.press('f');page.wait_for_timeout(1700)
   r['state']=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim;return {ability:s.warrior.abilityActive,score:s.trance.score,rank:s.trance.rank.name,enemyCount:s.enemies.list.length,hud:document.querySelector('#trancehud').innerText,debug:window.__alphaReport().trance,fx:s.warrior.sweeps.length}}''')
   assert r['state']['ability'] and r['state']['score']>0 and r['state']['debug'] and not r['errors'],r
   if profile=='balanced':page.screenshot(path=str(root/'dist'/'RC16-trance-preview.png'))
   r['pass']=True
  except Exception as e:r['error']=str(e)
  finally:page.close()
  print(r,flush=True)
 b.close()
(root/'verification'/'browser-trance.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));sys.exit(0 if all(r['pass'] for r in out) else 1)
