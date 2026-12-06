"""Exercise real HP, Scatter cohorts and individual pickup in the built HUD."""
from build_path import build_path
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
report=ROOT/'verification/hp-browser.json'; report.unlink(missing_ok=True)
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900}); page.set_default_timeout(5000)
    page.set_default_timeout(10000)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
        assert not page.locator('#chainbar').is_visible()
        for mode in ['Endless','SnakeDemo','Location']:
            print('scene',mode,flush=True)
            page.evaluate('''mode=>{const g=window.__game;for(const s of g.scene.getScenes(true))g.scene.stop(s.scene.key);g.scene.start(mode,mode==='Location'?{mode:'tutorial'}:undefined)}''',mode)
            page.wait_for_function('mode=>window.__game.scene.getScene(mode).chainBar?.cells?.size>1 && window.__game.scene.isActive(mode)',arg=mode,timeout=15000)
            page.evaluate('''mode=>{const s=window.__game.scene.getScene(mode);s.sim.autoSpawn=false;s.sim.enemies.clear();s.sim.squad.godMode=true;}''',mode)
            assert page.locator('#chainbar').is_visible()
            assert page.locator('.hp-main .hp-cell').count()>1
            results.append({'name':mode+' health HUD visible','pass':True})
            if mode!='Endless': continue
            # Freeze actual simulation for deterministic UI inspection. Use genuine splitAt.
            data=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad; s.scene.pause();q.world.solids=[];while(q.chain.length)q.removeLastUnit();q.leader.x=1000;q.leader.y=700;q.leader.heading=0;q.route=[];q.trail.seedStraight(1000,700,0,800,q.cfg.trailResampleStep);for(let j=0;j<q.trail.xs.length;j++)q.recordRoute(q.trail.xs[j],q.trail.ys[j]);for(const id of ['knight','warrior','rogue','archer','mage','priest','gunner','bard','swordsman'])q.addUnit(id);q.chain[2].hp=q.chain[2].maxHp/2;q.chain[3].hp=q.chain[3].maxHp*.75;q.chain[4].hp=0;q.leader.hp=q.leader.maxHp*.9;s.chainBar.update();return q.chain.map(u=>u.id);}''')
            page.wait_for_function('document.querySelector(".hp-main")?.children.length===10')
            rogue=page.locator('.hp-cell[data-class=rogue]'); assert rogue.get_attribute('data-hp')=='50'
            styles=rogue.locator('.hp-silhouette').evaluate('(el)=>({bg:getComputedStyle(el).backgroundImage,mask:getComputedStyle(el).maskImage.slice(0,30),size:getComputedStyle(el).maskSize})')
            assert '50%' in styles['bg'] and 'to top' in styles['bg'] and 'data:image/png' in styles['mask'],styles
            assert page.locator('.hp-cell[data-class=mage]').get_attribute('data-hp')=='0'
            page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless');s.scene.pause();s.chainBar.update();window.__hpNode=document.querySelector('.hp-cell[data-class=rogue]');s.sim.squad.chain[2].hp=s.sim.squad.chain[2].maxHp;s.chainBar.update();}''')
            assert rogue.get_attribute('data-hp')=='100'
            assert rogue.evaluate('(el)=>el===window.__hpNode')
            page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad;q.chain[2].hp=q.chain[2].maxHp/2;q.chain[4].hp=q.chain[4].maxHp; if(!q.splitAt(6))throw Error('first split failed');if(!q.splitAt(4))throw Error('second split failed');s.chainBar.update();}''')
            assert page.locator('.hp-detached').count()==2
            assert page.locator('.hp-detached').nth(0).locator('.hp-cell').count()==3
            assert page.locator('.hp-detached').nth(1).locator('.hp-cell').count()==2
            assert page.locator('.hp-main').locator('.hp-cell').count()==5
            assert page.locator('#chainbar > div').last.get_attribute('data-cohort')=='main'
            # Screenshots are optional diagnostics; avoid expensive GPU readback in the gate.
            if os.environ.get('SHADOW_TEST_SCREENSHOTS') == '1':
                page.screenshot(path=str(ROOT/'verification/hp-preview.png'),timeout=10000)
                page.screenshot(path=str(ROOT/'verification/hp-crop.png'),clip=page.locator('#chainbar').bounding_box(),timeout=10000)
            print('cohorts verified',flush=True)
            # Collect one actual group without collapsing the cohort. Test the same join path.
            join=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,g=q.groups[0],id=g.units[0].id;const headS=q.route.at(-1).s; q.chain.forEach((u,i)=>{u.routeS=headS-(i+1)*q.baseSpacing();const p=q.routePoint(u.routeS);u.x=p.x;u.y=p.y;u.unsettled=false;u.hurtGrace=0;});q.groups.forEach((other,i)=>{if(other!==g){other.units[0].x=1400+i*30;other.units[0].y=900;}});g.pendingJoin=true;q.checkRejoin(false);s.chainBar.update();return {id,joined:q.chain.some(u=>u.id===id)};}''')
            print('join',join,flush=True)
            assert join['joined'],join
            post=page.evaluate('''()=>({detached:document.querySelectorAll('.hp-detached')[0]?.children.length,last:document.querySelector('.hp-main')?.firstElementChild?.dataset.unit})''')
            print('post join',post,flush=True)
            assert post=={'detached':2,'last':str(join['id'])},post
            page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad;q.godMode=false;q.chain[2].hurtGrace=0;q.chain[2].shield=0;q.damageUnit(q.chain[2],10000);s.chainBar.update();}''')
            print('damage and HUD update returned',flush=True)
            assert page.locator('.hp-fallen .hp-cell').count()==1
            assert page.locator('.hp-fallen .hp-cell').get_attribute('data-hp')=='0'
            results.append({'name':'original sprite mask, 50/0/100% fill, stable DOM, two real scatter cohorts, individual rejoin and fallen','pass':True})
            page.evaluate('window.__game.scene.stop("Endless")')
        assert not errors,errors
    except Exception as exc:
        results.append({'name':'browser failure','pass':False,'error':repr(exc),'errors':errors})
        print('FAIL',repr(exc),errors,flush=True)
    finally: browser.close()
report.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n');print(json.dumps(results,ensure_ascii=False,indent=2));raise SystemExit(0 if all(x['pass'] for x in results) else 1)
