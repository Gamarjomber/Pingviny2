"""Runtime smoke test of built standalone HTML. Requires playwright and Chromium."""
from build_path import build_path
from pathlib import Path
import json
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
RESULT = ROOT / 'verification' / 'browser.json'
RESULT.unlink(missing_ok=True)
results = []
with sync_playwright() as p:
    executable = os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None)
    browser = p.chromium.launch(executable_path=executable, args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'], headless=True, timeout=10000)
    for profile in ('balanced', 'horde', 'tactical'):
        result = {'profile':profile, 'pass':False, 'errors':[]}
        results.append(result)
        page = browser.new_page(viewport={'width':1366,'height':768},accept_downloads=True)
        page.on('pageerror', lambda error, row=result: row['errors'].append(str(error)))
        try:
            html = build_path(profile)
            page.set_content(html.read_text(),wait_until='domcontentloaded',timeout=25000)
            page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
            page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
            page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1 && document.querySelector("#trancehud")',timeout=15000)
            result['textures'] = page.evaluate('window.__game.textures.getTextureKeys().length')
            result['clicks'] = []
            for i in range(3):
                counts=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim;s.autoSpawn=false;s.squad.godMode=true;s.enemies.clear();const n=()=>s.squad.trackedUnitCount();let a=n();document.querySelector('[data-act=rm]').click();let b=n();document.querySelector('[data-act=add]').click();return {removed:a-b,added:n()-b};}''')
                assert counts == {'removed':1,'added':1}, counts
                result['clicks'].append(counts)
                if i<2:
                    page.evaluate('()=>{const sc=window.__game.scene.getScene("Endless");window.__oldSim=sc.sim;sc.scene.restart()}')
                    page.wait_for_function('window.__game.scene.getScene("Endless").sim!==window.__oldSim && window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
            result['bounce']=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim,q=s.squad,h=q.leader,old=q.world.solids;const prev={x:h.x,y:h.y,heading:h.heading,speed:h.speed,bounce:q.bounceLeft};q.world.solids=[{kind:'rect',x:h.x+6,y:h.y-60,w:25,h:120}];h.heading=0;h.speed=63;q.bounceLeft=0;let score=s.trance.score,value=s.trance.value,action=s.trance.lastAction;q.resolveLeaderCollisions();const result={score:s.trance.score-score,trance:s.trance.value-value,actionUnchanged:s.trance.lastAction===action};q.world.solids=old;h.x=prev.x;h.y=prev.y;h.heading=prev.heading;h.speed=prev.speed;q.bounceLeft=prev.bounce;return result;}''')
            # RC30 removed all style rewards for physical bounces.
            assert result['bounce']=={'score':0,'trance':0,'actionUnchanged':True}, result['bounce']
            page.mouse.move(1070,400)
            page.keyboard.down('f')
            try:
                page.wait_for_function('window.__game.scene.getScene("Endless").sim.warrior.abilityActive',timeout=7000)
            finally:
                page.keyboard.up('f')
            result['ability']=True
            if profile=='balanced':
                with page.expect_download(timeout=7000) as download:
                    page.keyboard.press('F8')
                result['diagnosticDownload']=download.value.suggested_filename
                page.screenshot(path=str(ROOT/'verification'/'browser-preview.png'))
            assert not result['errors'],result['errors']
            result['pass']=True
        except Exception as exc:
            result['error']=repr(exc)
        finally:
            page.close()
        print(result,flush=True)
    browser.close()
RESULT.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
sys.exit(0 if all(r['pass'] for r in results) else 1)
