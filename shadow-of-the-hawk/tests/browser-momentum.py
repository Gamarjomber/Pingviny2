from build_path import build_path
import os
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
results=[];errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for profile in ('balanced','horde','tactical'):
        page=b.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            html=(build_path(profile)).read_text()
            shim='<script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>k==="shadow.language.v1"?"ru":null,setItem:()=>{},removeItem:()=>{}}});</script>'
            page.set_content(html.replace('<head>','<head>'+shim,1),wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
            page.evaluate("()=>window.__game.scene.getScene('MainMenu').activate('encyclopedia')")
            page.locator('dialog.hero-dossier[open]').wait_for(timeout=10000)
            names=page.locator('.dossier-tab').all_text_contents(); text=' '.join(names)
            # Class tab labels are generated from the localized class data.
            assert 'Рыцарь' in text and 'Мушкетёрша' in text,text
            page.keyboard.press('Escape')
            page.evaluate("()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}")
            page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
            r=page.evaluate('''()=>{const scene=window.__game.scene.getScene('Endless');scene.scene.pause();const s=scene.sim,q=s.squad; s.autoSpawn=false;s.enemies.clear();q.world.solids=[];q.leader.heading=0;q.leader.speed=63;q.bounceLeft=0;q.abilitySpeed=0;q.leader.dashTimeLeft=0;q.drive.reset();const ok=q.splitAt(1);const g=q.groups.find(g=>!g.ring);if(!ok||!g)throw Error('split failed');g.pendingJoin=true;q.checkRejoin(false);if(q.groups.includes(g))throw Error('rejoin failed');q.update(1/120,{targetAngle:0,turnAxis:0,brake:false,dash:false,ability:false});return {speed:q.leader.speed,bonus:q.pickupBonus(),left:q.pickupBoostLeft,version:window.__alphaVersion}}''')
            assert r['bonus']>=30 and r['speed']>=92.9,r
            results.append({'profile':profile,'pass':True,'classNames':names,**r});print(results[-1],flush=True)
        except Exception as e:
            results.append({'profile':profile,'pass':False,'error':repr(e)});print(results[-1],flush=True)
        finally: page.close()
    b.close()
(ROOT/'verification/momentum-browser.json').write_text(json.dumps({'results':results,'pageErrors':errors},ensure_ascii=False,indent=2)+'\n')
raise SystemExit(0 if all(r['pass'] for r in results) and not errors else 1)
