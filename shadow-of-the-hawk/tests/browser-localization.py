from build_path import build_path
import os
from pathlib import Path
import json, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
rows=[];errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        html=(build_path()).read_text()
        for lang,heading,ency in [('en','Settings','Encyclopedia'),('ja','設定','図鑑'),('be','Налады','Энцыклапедыя'),('ru','Настройки','Энциклопедия'),('uk','Налаштування','Енциклопедія'),('pl','Ustawienia','Encyklopedia')]:
            page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:errors.append(str(e)))
            # This environment blocks browser navigation, so provide the persisted language
            # via an in-memory localStorage implementation before the actual game boots.
            shim='<script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>k==="shadow.language.v1"?'+json.dumps(lang)+':null,setItem:()=>{},removeItem:()=>{}}});</script>'
            page.set_content(html.replace('<head>','<head>'+shim,1),wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
            page.evaluate("()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('Settings')}")
            page.wait_for_function('window.__game?.scene.isActive("Settings")')
            labels=page.evaluate("()=>{let s=window.__game.scene.getScene('Settings');return s.children.list.flatMap(c=>c.list?c.list.map(x=>x.text).filter(Boolean):[c.text]).filter(Boolean)}")
            assert heading in labels,(lang,labels)
            assert page.locator('html').get_attribute('lang')==lang
            page.evaluate("()=>{const g=window.__game;g.scene.stop('Settings');g.scene.start('MainMenu')}")
            page.wait_for_function('window.__game.scene.isActive("MainMenu")')
            page.evaluate("()=>window.__game.scene.getScene('MainMenu').activate('encyclopedia')")
            page.locator('dialog.hero-dossier[open]').wait_for(timeout=10000)
            assert page.locator('.dossier-header h1').inner_text()==ency
            assert page.locator('.dossier-tab').count()==9
            page.locator('.dossier-tab').nth(4).click()
            assert page.locator('.dossier-info h2').inner_text()
            rows.append({'locale':lang,'pass':True,'heading':heading,'encyclopedia':ency});print(rows[-1],flush=True)
            if lang!='pl':page.close()
            else:page.keyboard.press('Escape')
        page.evaluate('''()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}''')
        page.wait_for_function('window.__game.scene.getScene("Endless").reactions?.bar.cells.size>1',timeout=20000)
        result=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions;s.scene.pause();r.rx.current=null;r.rx.pending=null;r.rx.lastGlobal=-999;r.rx.lastByCat={};r.hide();r.started=true;const c=q.chain[0];c.hurtGrace=0;c.shield=0;q.godMode=false;q.damageUnit(c,c.hp-c.maxHp*.2);s.chainBar.update();r.update(.5);return {text:r.active?.text,emotion:r.active?.emotion,debug:s.panel.el?.innerText||document.body.innerText}}''')
        assert result['emotion']=='hurt' and result['text'],result
        rows.append({'name':'Polish low HP reaction','pass':True,'text':result['text']});print(rows[-1],flush=True)
        assert not errors,errors
    except Exception as e:
        rows.append({'pass':False,'error':str(e)});print('FAIL',repr(e),flush=True)
    finally:b.close()
(ROOT/'verification/localization-browser.json').write_text(json.dumps({'results':rows,'pageErrors':errors},ensure_ascii=False,indent=2))
raise SystemExit(0 if all(r['pass'] for r in rows) and not errors else 1)
