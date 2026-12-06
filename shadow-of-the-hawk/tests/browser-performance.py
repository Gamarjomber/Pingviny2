import os
"""Headless software-rendered comparison. Results are not hardware FPS guarantees."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
paths=[Path(sys.argv[1]),ROOT/'dist/Shadow-alpha-0.01-RC22-performance-balanced.html']
results=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for path in paths:
        page=b.new_page(viewport={'width':1280,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            html=path.read_text();shim='<script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>k==="shadow.language.v1"?"ru":null,setItem:()=>{},removeItem:()=>{}}});</script>'
            page.set_content(html.replace('<head>','<head>'+shim,1),wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
            page.evaluate("()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless')}")
            page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
            data=page.evaluate('''async()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad;sc.scene.pause();s.autoSpawn=false;q.godMode=true;s.enemies.clear();q.world.solids=[];const h=q.leader; const visible=sc.cameras.main.worldView;for(let i=0;i<320;i++){let a=i*2.399963,r=i<120?20+Math.sqrt(i)*7.5:250+Math.sqrt(i)*8;s.enemies.spawn(i%5===0?'wolf':'rat',h.x+Math.cos(a)*r,h.y+Math.sin(a)*r);}s.enemies.rebuildGrid();sc.enemyView.draw();const count=()=>[...sc.enemyView.images.values()].filter(i=>i.visible).length;const total=count();let off=s.enemies.list[319];off.x=h.x;off.y=h.y;sc.enemyView.draw();let entered=sc.enemyView.images.get(off.id)?.visible===true;off.x=h.x+1500;off.y=h.y+1500;sc.enemyView.draw();let exited=!sc.enemyView.images.get(off.id)?.visible;const before=q.trackedUnitCount();q.splitAt(1);let g=q.groups.find(g=>!g.ring);if(!g)throw Error('split failed');g.pendingJoin=true;q.checkRejoin(false);q.leader.heading=0;q.leader.speed=63;q.drive.reset();q.update(1/120,{targetAngle:0,turnAxis:0,brake:false,dash:false,ability:false});const speed=q.leader.speed;s.warrior.update(1/120,{ability:true}); const ability=s.warrior.abilityActive;const fps=[];sc.scene.resume();await new Promise(resolve=>{let start=performance.now(),last=start;function tick(now){fps.push(now-last);last=now;if(now-start>=3000)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick)});sc.scene.pause();fps.sort((a,b)=>a-b);const avg=fps.reduce((a,b)=>a+b,0)/fps.length;return {version:window.__alphaVersion,total,entered,exited,speed,ability,frames:fps.length,avgFrameMs:avg,p95FrameMs:fps[Math.floor(fps.length*.95)],remainingEnemies:s.enemies.list.length,trackedBefore:before}}''')
            assert data['entered'] and data['speed']>=92.9 and data['ability'] and not errors,data
            if 'RC22' in path.name: assert data['exited'] and data['total']<320,data
            results.append({'file':path.name,'pass':True,'errors':errors,**data})
        except Exception as e: results.append({'file':path.name,'pass':False,'errors':errors,'error':repr(e)})
        finally: page.close()
        print(results[-1],flush=True)
    b.close()
(ROOT/'verification/browser-performance.json').write_text(json.dumps(results,indent=2)+'\n')
raise SystemExit(0 if all(x['pass'] for x in results) else 1)
