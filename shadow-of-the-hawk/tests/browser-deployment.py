"""RC27: real Phaser build, keyboard mapping, deployment, pickup reward gating."""
from build_path import build_path
from pathlib import Path
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'verification/deployment-browser.json';out.unlink(missing_ok=True)
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout=10000)
    for profile in ('balanced','horde','tactical'):
        r={'profile':profile,'pass':False,'errors':[]};rows.append(r)
        page=browser.new_page(viewport={'width':1280,'height':720});page.on('pageerror',lambda e:r['errors'].append(str(e)))
        try:
            page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
            page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
            page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
            page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
            # Read actual keyboard input from Phaser, before freezing simulation.
            page.keyboard.down('Shift')
            page.wait_for_function('window.__game.scene.getScene("Endless").input_.read().brake',timeout=5000)
            r['shift']=page.evaluate('()=>window.__game.scene.getScene("Endless").input_.read().brake')
            page.keyboard.up('Shift')
            page.wait_for_function('!window.__game.scene.getScene("Endless").input_.read().brake',timeout=5000)
            r['deployment']=page.evaluate('''()=>{const scene=window.__game.scene.getScene('Endless'),s=scene.sim,q=s.squad;scene.scene.pause();s.autoSpawn=false;s.enemies.clear();q.world.solids=[];q.chain=[];q.groups=[];q.fallen=[];q.godMode=true;q.leader.x=500;q.leader.y=500;q.leader.heading=0;q.trail.seedStraight(500,500,0,800,q.cfg.trailResampleStep);q.route=[];for(let j=0;j<q.trail.xs.length;j++)q.recordRoute(q.trail.xs[j],q.trail.ys[j]);
            const ids=['rogue','knight','warrior','priest','bard','mage','gunner'];for(const id of ids)q.addUnit(id);q.chain.forEach((u,i)=>{u.x=500-(i+1)*20.5;u.y=500;u.unsettled=false;});
            const base=q.findScatterPlacement(q.chain.slice(1),q.chain.slice(0,1),false);if(!base)throw Error('normal placement unavailable');
            let transfers=[];q.bus.on('transfer',e=>transfers.push(e));if(!q.splitAt(1,true))throw Error('compact split failed');
            const result=q.groups.map(g=>({cls:g.units[0].classId,x:g.cx,y:g.cy,distance:Math.hypot(g.cx-q.leader.x,g.cy-q.leader.y)}));
            let min=Math.min(...result.flatMap((a,i)=>result.slice(i+1).map(b=>Math.hypot(a.x-b.x,a.y-b.y))));
            const maxNormal=Math.max(...base.map(p=>Math.hypot(p.x-q.leader.x,p.y-q.leader.y)));const first=q.groups[0];first.pendingJoin=true;q.checkRejoin(false);if(q.groups.includes(first))throw Error('pickup failed');const bonus=q.pickupBonus();q.pickupBoostLeft=1.2;if(!q.splitAt(q.chain.length-1,true))throw Error('repeat split failed');const last=q.groups.at(-1);last.pendingJoin=true;q.checkRejoin(false);if(q.groups.includes(last))throw Error('repeat pickup failed');
            scene.view.draw();scene.enemyView.draw();scene.combatView.draw();scene.chainBar.update();return {normalExtent:maxNormal,compactExtent:Math.max(...result.map(g=>g.distance)),result,min,bonus,left:q.pickupBoostLeft,transfers:transfers.map(e=>e.pulse),version:window.__alphaVersion};}''')
            d=r['deployment']; assert d['version']=='0.01-rc35-roles',d
            assert d['min']>=50-1e-6 and d['compactExtent']<=d['normalExtent']+1e-6,d
            assert min(v['distance'] for v in d['result'] if v['cls'] in ('knight','warrior')) > max(v['distance'] for v in d['result'] if v['cls'] in ('mage','gunner')),d
            assert d['bonus']==30 and d['left']==1.2 and d['transfers'][-2:]==[False,False],d
            assert not r['errors'],r['errors'];r['pass']=True
        except Exception as e:r['error']=repr(e)
        finally:page.close()
        print(json.dumps(r,ensure_ascii=False),flush=True)
    browser.close()
out.write_text(json.dumps(rows,indent=2)+'\n')
sys.exit(0 if all(r['pass'] for r in rows) else 1)
