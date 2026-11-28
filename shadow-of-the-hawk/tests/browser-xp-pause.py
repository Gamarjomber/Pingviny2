from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for profile in ('balanced','horde','tactical'):
        page=browser.new_page(viewport={'width':960,'height':540}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        row={'profile':profile,'pass':False};rows.append(row)
        try:
            page.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function('window.__game?.scene.isActive("MainMenu") && window.__game.scene.getScene("MainMenu").introState==="title"',timeout=20000)
            page.keyboard.press('Enter')
            page.wait_for_function('window.__game.scene.getScene("MainMenu").introState==="playing" && window.__game.scene.getScene("MainMenu").introVideo?.currentTime>=1')
            page.keyboard.press('Escape')
            page.wait_for_function('window.__game.scene.getScene("MainMenu").introState==="menu"')
            page.wait_for_timeout(650)
            page.mouse.click(147,255)
            page.wait_for_function('window.__game.scene.isActive("EndlessWing")',timeout=12000)
            page.wait_for_timeout(400)
            page.mouse.click(850,490)
            page.wait_for_function('window.__game.scene.isActive("Endless") && window.__game.scene.getScene("Endless").sim?.squad?.chain?.length===3 && document.querySelector("#squad-pause-button")',timeout=15000)
            page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim;s.autoSpawn=false;s.enemies.clear();s.squad.godMode=true;}''')
            # Real keydown: menu opens with default warrior leader. Test all classes on same run.
            for cls in ('warrior','knight','swordsman','rogue','archer','mage','priest','gunner','bard'):
                page.evaluate('cls=>{window.__game.scene.getScene("Endless").sim.squad.leader.classId=cls}',cls)
                page.keyboard.press('Escape')
                page.locator('dialog.hero-dossier[open]').wait_for(timeout=6000)
                page.wait_for_function('window.__game.scene.isPaused("Endless")')
                assert page.locator('.dossier-tab').count()==4
                t=page.evaluate('window.__game.scene.getScene("Endless").sim.time')
                page.wait_for_timeout(120)
                assert page.evaluate('window.__game.scene.getScene("Endless").sim.time')==t
                assert page.locator('.dossier-actions button').count()==2
                page.locator('.dossier-tab').nth(1).click()
                if cls=='warrior' and profile=='balanced':page.screenshot(path=str(ROOT/'verification/RC37.32-pause.png'))
                page.keyboard.press('Escape')
                page.wait_for_function('window.__game.scene.isActive("Endless") && !document.querySelector("dialog.hero-dossier")')
            row['allLeaderClassesPause']=True
            page.locator('#squad-pause-button').click();page.locator('dialog.hero-dossier[open]').wait_for()
            page.locator('.dossier-close').last.click();page.wait_for_function('window.__game.scene.isActive("Endless")')
            row['pauseButtonResume']=True
            # Real enemy death, stationary distant orb (no instant XP), then collect on follower.
            r=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim,m=s.mastery,q=s.squad;s.arena.solids=[];m.orbs=[];m.xp=0;const h=q.leader,e=s.enemies.spawn('rat',h.x+90,h.y);s.enemies.hurt(e,999,h.x,h.y,0);const before=[m.xp,m.orbs.length];m.updatePickups(1/60);const after=[m.xp,m.orbs.length];const u=q.chain[1];u.x=m.orbs[0].x;u.y=m.orbs[0].y;m.updatePickups(1/60);return {before,after,xp:m.xp,orbs:m.orbs.length};}''')
            assert r=={'before':[0,1],'after':[0,1],'xp':1,'orbs':0},r
            row['xpPickup']=r
            page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless');const h=s.sim.squad.leader;for(let i=0;i<8;i++)s.sim.mastery.drop(h.x+36+i*7,h.y+36+(i%2)*10);s.combatView.drawExperience();}''')
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification/RC37.32-xp.png'))
            for mode in ('SnakeDemo','Location'):
                page.evaluate('''mode=>{const g=window.__game;for(const s of g.scene.getScenes(true))g.scene.stop(s.scene.key);g.scene.start(mode,mode==='Location'?{mode:'tutorial'}:undefined)}''',mode)
                page.wait_for_function('mode=>window.__game.scene.isActive(mode) && window.__game.scene.getScene(mode).sim?.squad?.chain?.length>1 && document.querySelector("#squad-pause-button")',arg=mode,timeout=15000)
                page.keyboard.press('Escape');page.locator('dialog.hero-dossier[open]').wait_for(timeout=6000);page.wait_for_function('mode=>window.__game.scene.isPaused(mode)',arg=mode)
                assert page.evaluate('mode=>window.__game.scene.getScene(mode).sim.mastery.enabled',mode)
                page.keyboard.press('Escape');page.wait_for_function('mode=>window.__game.scene.isActive(mode)',arg=mode)
            row['legacyModesPause']=True
            assert not errors,errors
            row['pass']=True
        except Exception as e:row['error']=str(e);row['errors']=errors
        print(row,flush=True);page.close()
    browser.close()
(ROOT/'verification'/'xp-pause-browser.json').write_text(json.dumps(rows,indent=2))
raise SystemExit(0 if all(r['pass'] for r in rows) else 1)
