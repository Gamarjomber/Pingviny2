"""RC17: verify the actual menu, individual dossiers, frozen time, and resumption."""
from build_path import build_path
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
report=ROOT/'verification/dossier-browser.json'; report.unlink(missing_ok=True)
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    errors=[]; page.on('pageerror',lambda error:errors.append(str(error)))
    try:
        page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
        page.keyboard.press('Space')
        page.wait_for_timeout(1500)
        # Click actual canvas menu button (game coordinates 960, 330+3*88+40).
        coords=page.evaluate('''()=>{const c=document.querySelector('canvas').getBoundingClientRect();return [c.x+c.width*.5,c.y+c.height*634/1080]}''')
        page.mouse.click(*coords)
        page.locator('dialog.hero-dossier[open]').wait_for(timeout=7000)
        tabs=page.locator('.dossier-tab'); assert tabs.count()==9
        titles=[]
        for i in range(9):
            tabs.nth(i).click(); page.wait_for_function('document.querySelector(".dossier-art img")?.naturalWidth > 0')
            titles.append(page.locator('.dossier-info h2').inner_text())
        assert len(set(titles))==9
        page.locator('[data-hero=priest]').click(); page.wait_for_function('document.querySelector(".dossier-art img")?.naturalWidth > 0')
        page.screenshot(path=str(ROOT/'verification/dossier-encyclopedia.png'))
        assert 'Healing per cast' in page.locator('.dossier-info').inner_text()
        page.keyboard.press('Escape'); page.wait_for_function('window.__game.scene.isActive("MainMenu") && !document.querySelector("dialog.hero-dossier")')
        results.append({'name':'Main menu click, nine distinct classes, images, return','pass':True,'titles':titles})
        for mode in ['Endless','SnakeDemo','Location']:
            page.evaluate('''mode=>{const g=window.__game;for(const s of g.scene.getScenes(true))g.scene.stop(s.scene.key);g.scene.start(mode,mode==='Location'?{mode:'tutorial'}:undefined)}''',mode)
            page.wait_for_function('mode=>window.__game.scene.isActive(mode) && window.__game.scene.getScene(mode).sim?.squad?.chain?.length > 1 && document.querySelector("#squad-pause-button")',arg=mode,timeout=15000)
            page.evaluate('''mode=>{const s=window.__game.scene.getScene(mode).sim;s.autoSpawn=false;s.squad.godMode=true;s.enemies.clear();s.squad.modifiers.set('buff:fury','damage',1.1);s.squad.leader.shield=25;s.warrior.abilityCooldownLeft=7;s.squad.leader.dashCooldownLeft=2;s.squad.chain[0].atkCd=.4;}''',mode)
            page.keyboard.press('Escape')
            page.locator('dialog.hero-dossier[open]').wait_for()
            page.wait_for_function('mode=>window.__game.scene.isPaused(mode)',arg=mode)
            snapshot='''mode=>{const s=window.__game.scene.getScene(mode).sim;return [s.time,s.warrior.abilityCooldownLeft,s.squad.leader.dashCooldownLeft,s.trance.value,s.squad.chain[0].atkCd,s.squad.leader.x,s.squad.leader.y]}'''
            before=page.evaluate(snapshot,mode)
            assert 'Damage absorption' in page.locator('.dossier-info').inner_text()
            assert 'Fury' in page.locator('.dossier-info').inner_text()
            page.keyboard.press('r'); page.keyboard.press('f'); page.keyboard.press('F2'); page.wait_for_timeout(400)
            assert page.evaluate(snapshot,mode)==before
            assert not page.evaluate('window.__game.scene.isActive("DebugNav")')
            page.locator('.dossier-tab').nth(1).click(); assert 'Cannot detach' in page.locator('.dossier-info').inner_text()
            assert 'Current cooldown' in page.locator('.dossier-info').inner_text()
            if mode=='Endless':
                page.locator('.dossier-tab').first.click(); page.screenshot(path=str(ROOT/'verification/dossier-squad.png'))
            page.locator('.dossier-close').last.click(); page.wait_for_function('mode=>window.__game.scene.isActive(mode)',arg=mode)
            page.wait_for_function('(p)=>window.__game.scene.getScene(p[0]).sim.time>p[1]',arg=[mode,before[0]])
            page.locator('#squad-pause-button').click(); page.locator('dialog.hero-dossier[open]').wait_for()
            page.keyboard.press('Escape'); page.wait_for_function('mode=>window.__game.scene.isActive(mode)',arg=mode)
            results.append({'name':mode+' freeze, live data, keyboard isolation, both pause controls, resume','pass':True})
            if mode == 'Endless':
                # Use genuine simulation operations for the detached and fallen entries.
                ids=page.evaluate("""()=>{const q=window.__game.scene.getScene('Endless').sim.squad;const u=q.chain.at(-1);const f=q.chain[2];q.godMode=false;q.damageUnit(f,10000);q.godMode=true;const saved=q.world.solids;q.world.solids=[];const ok=q.splitAt(q.chain.length-1);q.world.solids=saved;return {detached:u.id,fallen:f.id,ok};}""")
                assert ids['ok'],ids
                page.keyboard.press('Escape'); page.locator('dialog.hero-dossier[open]').wait_for()
                page.locator(f"[data-hero='{ids['detached']}']").click(); assert 'Time until disappearance' in page.locator('.dossier-info').inner_text()
                page.locator(f"[data-hero='{ids['fallen']}']").click(); assert 'Time to rescue' in page.locator('.dossier-info').inner_text()
                page.keyboard.press('Escape'); page.wait_for_function('window.__game.scene.isActive("Endless")')
                results.append({'name':'Detached and fallen dossiers, real timers','pass':True})

        assert not errors, errors
    except Exception as exc:
        results.append({'name':'browser failure','pass':False,'error':repr(exc),'errors':errors})
        print('FAIL',repr(exc),errors,flush=True)
    finally:
        browser.close()
report.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n'); print(json.dumps(results,ensure_ascii=False,indent=2)); raise SystemExit(0 if all(x['pass'] for x in results) else 1)
