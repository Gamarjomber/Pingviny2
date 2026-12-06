from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
build_dir=Path(sys.argv[1]);out=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True,timeout=10000)
 for profile in ('balanced','horde','tactical'):
  result={'profile':profile,'errors':[],'pass':False};out.append(result)
  page=b.new_page(viewport={'width':1366,'height':768},accept_downloads=True);page.on('pageerror',lambda e,result=result:result['errors'].append(str(e)))
  try:
   page.set_content((build_dir/f'Shadow-alpha-0.01-RC10-{profile}.html').read_text(),wait_until='domcontentloaded',timeout=18000)
   page.wait_for_function('window.__game && window.__game.scene.getScenes(true).some(s=>s.sys.settings.key==="MainMenu")',timeout=15000)
   result['textures']=page.evaluate('window.__game.textures.getTextureKeys().length')
   page.evaluate('''()=>{let g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}''');page.wait_for_function('window.__formationDebug && window.__formationDebug()',timeout=15000)
   for x,y in [(1120,360),(710,100),(310,160),(190,400),(760,660)]:page.mouse.move(x,y);page.wait_for_timeout(400)
   # Confirm both shortcuts change the setting and reflect it in the panel.
   label=page.locator('[data-act=chain]');initial=label.inner_text();page.keyboard.press('C');after=label.inner_text();page.keyboard.press('N');restored=label.inner_text();assert initial!=after and restored==initial,(initial,after,restored)
   label.click();assert label.inner_text()!=initial;label.click();assert label.inner_text()==initial
   result['formationToggle']=True
   result['state']=page.evaluate('window.__formationDebug()');result['scene']=page.evaluate('window.__game.scene.getScenes(true).map(s=>s.sys.settings.key)')
   result['pass']=not result['errors'] and 'Endless' in result['scene'] and bool(result['state'])
   if profile=='balanced':
    page.screenshot(path=str(build_dir/'RC10-clean-preview.png'))
    with page.expect_download(timeout=5000) as d:page.keyboard.press('F8')
    result['download']=d.value.suggested_filename
   print(profile,result['pass'],result['errors'],flush=True)
  except Exception as e:result['error']=str(e);result['pass']=False;print(profile,result['error'],flush=True)
  finally:page.close()
 b.close()
Path(sys.argv[2]).write_text(json.dumps(out,ensure_ascii=False,indent=2))
