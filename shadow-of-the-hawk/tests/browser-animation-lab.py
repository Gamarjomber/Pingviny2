from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 page=b.new_page(viewport={'width':1600,'height':1000}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=60000)
 page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
 page.evaluate('window.__game.scene.getScene("MainMenu").finishIntro(false)')
 page.evaluate('window.__game.scene.getScene("MainMenu").activate("animationLab")')
 page.wait_for_selector('#combat-animation-lab',timeout=15000)
 page.locator('[data-cal=gallery]').click()
 page.wait_for_selector('#animation-lab .al-card',timeout=15000)
 assert page.locator('.al-card').count()==9
 page.locator('[data-al=compare]').select_option('basic_hold');assert any('pl_basic_hold_bard' in x for x in page.locator('.al-id').all_text_contents())
 page.locator('[data-al=compare]').select_option('walk');assert all(x.startswith('walk_') for x in page.locator('.al-id').all_text_contents())
 page.locator('[data-al=pause]').click()
 frames=page.locator('.al-meta span').all_text_contents();page.wait_for_timeout(250);assert frames==page.locator('.al-meta span').all_text_contents()
 page.locator('[data-al=next]').click();assert frames!=page.locator('.al-meta span').all_text_contents()
 page.locator('[data-al=flip]').click();assert page.locator('[data-al=flip]').inner_text()=='Face right'
 page.locator('[data-al=ground]').select_option('checker');assert page.locator('.al-card canvas').first.get_attribute('data-ground')=='checker'
 page.locator('[data-al=ground]').select_option('forest');page.locator('[data-al=flip]').click()
 page.screenshot(path=str(ROOT/'verification'/'rc3764-roster.png'))
 page.locator('[data-al=view]').select_option('clips');n=page.locator('.al-card').count();assert n>=80,n
 result=page.evaluate('''()=>{const g=window.__game;const cards=[...document.querySelectorAll('.al-card')];let total=0,missing=[];for(const c of cards){const id=c.querySelector('.al-id').textContent.split(' · ')[0],count=Number(c.querySelector('input').max)+1;for(let i=0;i<count;i++){total++;if(!g.textures.exists('spr_'+id+'_'+i))missing.push(id+'_'+i)}}return {clips:cards.length,frames:total,missing}}''');assert not result['missing'],result
 page.locator('[data-al=view]').select_option('effects');assert page.locator('.al-card').count()==70
 effects=page.evaluate('''()=>{const g=window.__game;const cards=[...document.querySelectorAll('.al-card')];let total=0,missing=[];for(const c of cards){const id=c.querySelector('.al-id').textContent,count=Number(c.querySelector('input').max)+1;for(let i=0;i<count;i++){total++;if(!g.textures.exists('vfx_'+id+'_'+i))missing.push(id+'_'+i)}}return {clips:cards.length,frames:total,missing}}''');assert not effects['missing'],effects
 page.locator('[data-al=class]').select_option('bard');assert page.locator('.al-card').count()==6
 page.locator('[data-al=restart]').click();page.locator('[data-al=pause]').click();page.wait_for_timeout(350);page.locator('[data-al=pause]').click();page.screenshot(path=str(ROOT/'verification'/'rc3764-bard-vfx.png'))
 page.locator('[data-al=view]').select_option('clips');assert all('bard' in v for v in page.locator('.al-id').all_text_contents())
 page.keyboard.press('Escape');page.wait_for_function('!document.querySelector("#animation-lab") && window.__game.scene.isActive("MainMenu")')
 page.evaluate('window.__game.scene.getScene("MainMenu").activate("animationLab")');page.wait_for_selector('#combat-animation-lab');page.locator('[data-cal=gallery]').click();page.wait_for_selector('#animation-lab .al-card');assert page.locator('.al-card').count()==9
 page.locator('[data-al=exit]').click();page.wait_for_function('!document.querySelector("#animation-lab") && window.__game.scene.isActive("MainMenu")')
 assert not errors,errors
 print(json.dumps({'pass':True,'characters':result,'effects':effects,'errors':errors},ensure_ascii=False))
 b.close()
