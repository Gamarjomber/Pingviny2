"""RC23: real Phaser scene, automatic skill casts, rendering, pause/dossier."""
from build_path import build_path
from pathlib import Path
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]; out=ROOT/'verification/formation-browser.json';out.unlink(missing_ok=True)
rows=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout=10000)
    for profile in ['balanced','tactical','horde']:
        r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1440,'height':900});page.on('pageerror',lambda e:r['errors'].append(str(e)))
        try:
            page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
            page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
            page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
            page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
            r['casts']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad; s.autoSpawn=false;q.godMode=true;s.enemies.clear();q.world.solids=[];q.chain=[];q.groups=[];q.fallen=[];const ids=['knight','rogue','archer','mage','priest','swordsman','bard','warrior','gunner'];window.__casts=[];q.bus.on('classSkill',e=>window.__casts.push(e.classId));for(const id of ids)q.addUnit(id);for(const u of q.chain){u.hp=u.maxHp*.6;u.skillCd=0;u.skillProbe=0;const m=s.enemies.spawn('wolf',u.x+14,u.y+8);m.hp=m.maxHp=1000;}s.enemies.rebuildGrid();s.combat.update(1/120);sc.view.draw();sc.combatView.draw();sc.chainBar.update();return {cast:[...window.__casts],effects:s.combat.skills.effects.map(f=>f.kind),ready:document.querySelectorAll('.hp-skill-cast').length};}''')
            assert len(set(r['casts']['cast']))==9,r['casts'];assert len(r['casts']['effects'])>=9;r['effectsDrawn']=True
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification/formation-preview.png'),timeout=10000)
            page.keyboard.press('Escape');page.locator('dialog.hero-dossier[open]').wait_for(timeout=7000);page.locator('.dossier-tab').nth(1).click();txt=page.locator('.dossier-info').inner_text();assert 'Signature skill' in txt and 'Skill cooldown' in txt and 'Current zone' in txt,txt
            r['dossier']=True
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification/formation-dossier.png'),timeout=10000)
            assert not r['errors'],r['errors'];r['pass']=True
        except Exception as e:r['error']=repr(e)
        finally:page.close()
        print(r,flush=True)
    b.close()
out.write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
