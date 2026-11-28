from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    for profile in ('balanced','horde','tactical'):
        page=browser.new_page(viewport={'width':960,'height':540}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        row={'profile':profile,'pass':False};rows.append(row)
        try:
            # Sandbox disallows navigation; use the same inline browser harness as earlier releases.
            # about:blank has no origin storage, so inject a test-only Storage shim.
            page.evaluate("""()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}""")
            page.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
            page.evaluate('''()=>{const g=window.__game;localStorage.removeItem('shadow.controlMode');g.scene.stop('MainMenu');g.scene.start('Settings');}''')
            page.wait_for_function('window.__game.scene.isActive("Settings")')
            page.wait_for_timeout(600)
            page.mouse.click(650,374)
            page.wait_for_function('localStorage.getItem("shadow.controlMode")==="tactical"',timeout=6000)
            row['settingsClick']=True
            page.evaluate('''()=>{const g=window.__game;g.scene.stop('Settings');g.scene.start('SnakeDemo');}''')
            page.wait_for_function('''()=>{const s=window.__game.scene.getScene('SnakeDemo');return s.scene.isActive()&&s.sim?.squad?.chain.length>1&&s.input_}''',timeout=12000)
            page.evaluate('''()=>{const s=window.__game.scene.getScene('SnakeDemo');s.sim.autoSpawn=false;s.sim.enemies.clear();s.sim.squad.godMode=true;s.sim.arena.solids.length=0;}''')
            assert page.evaluate('window.__game.scene.getScene("SnakeDemo").sim.squad.tactical')
            before=page.evaluate('window.__game.scene.getScene("SnakeDemo").sim.squad.chain.length')
            page.mouse.click(300,245)
            page.wait_for_function('n=>window.__game.scene.getScene("SnakeDemo").sim.squad.chain.length===n-1',arg=before,timeout=6000)
            assert page.evaluate('window.__game.scene.getScene("SnakeDemo").sim.squad.groups.length')==1
            row['leftClick']=True
            page.mouse.click(310,250,button='right')
            page.wait_for_function('window.__game.scene.getScene("SnakeDemo").sim.squad.focus?.left>0',timeout=6000)
            row['rightClick']=True
            page.keyboard.press('Escape');page.locator('dialog.hero-dossier[open]').wait_for(timeout=6000)
            t=page.evaluate('window.__game.scene.getScene("SnakeDemo").sim.time');page.wait_for_timeout(150)
            assert page.evaluate('window.__game.scene.getScene("SnakeDemo").sim.time')==t
            page.keyboard.press('Escape');page.wait_for_function('window.__game.scene.isActive("SnakeDemo")')
            row['pause']=True
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification'/'rc3734-command.png'))
            page.evaluate('''()=>{const g=window.__game;g.scene.stop('SnakeDemo');g.scene.start('Settings');}''')
            page.wait_for_function('window.__game.scene.isActive("Settings")');page.wait_for_timeout(500);page.mouse.click(650,374)
            page.wait_for_function('localStorage.getItem("shadow.controlMode")==="classic"',timeout=6000)
            page.evaluate('''()=>{const g=window.__game;g.scene.stop('Settings');g.scene.start('SnakeDemo');}''')
            page.wait_for_function('''()=>{const s=window.__game.scene.getScene('SnakeDemo');return s.scene.isActive()&&s.sim?.squad?.chain.length>1&&s.input_}''')
            assert not page.evaluate('window.__game.scene.getScene("SnakeDemo").sim.squad.tactical')
            row['classicSwitch']=True
            assert not errors,errors
            row['pass']=True
        except Exception as e:row['error']=str(e);row['errors']=errors
        print(row,flush=True);page.close()
    browser.close()
(ROOT/'verification'/'rc3734-command-browser.json').write_text(json.dumps(rows,indent=2))
raise SystemExit(0 if all(r['pass'] for r in rows) else 1)
