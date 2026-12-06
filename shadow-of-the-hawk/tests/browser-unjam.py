from build_path import build_path
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':720}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=25000)
 page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=15000)
 page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
 page.wait_for_function('window.__game.scene.getScene("Endless").sim?.squad?.chain?.length>1',timeout=15000)
 r=page.evaluate('''()=>{const scene=window.__game.scene.getScene('Endless'),q=scene.sim.squad;scene.scene.pause();q.world.solids=[];q.chain=[];q.groups=[];q.leader.x=500;q.leader.y=500;q.leader.heading=0;q.route=[];q.trail.seedStraight(500,500,0,800,q.cfg.trailResampleStep);for(let j=0;j<q.trail.xs.length;j++)q.recordRoute(q.trail.xs[j],q.trail.ys[j]);for(const c of ['knight','mage','rogue','priest','bard','archer'])q.addUnit(c);if(!q.splitAt(1,true))throw Error('split');for(const g of q.groups)g.pendingJoin=true;q.checkRejoin(false);if(q.chain.length!==6)throw Error('rejoin');const rad=q.cfg.leaderRadius+q.cfg.unitRadius;q.chain.forEach((u,i)=>{u.x=500+rad*Math.cos(i*Math.PI/3);u.y=500+rad*Math.sin(i*Math.PI/3)});for(let i=0;i<160;i++){const old={x:q.leader.x,y:q.leader.y};q.headBlockedTime=i/120;q.leader.x+=.5;q.resolveCatHead(old);}return {x:q.leader.x,y:q.leader.y,count:q.chain.length,passes:q.chain.filter(u=>u.headPass).length}}''')
 b.close();r['errors']=errors;assert r['x']>540 and r['passes']==0 and not errors,r;print(json.dumps(r))
