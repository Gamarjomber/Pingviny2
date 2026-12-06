from build_path import build_path
import os
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').is_file() else None),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
    page.evaluate('()=>{let g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
    page.wait_for_function('window.__game.scene.getScene("Endless").reactions?.bar.cells.size>1',timeout=20000)
    res=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions;s.scene.pause();q.world.solids=[];q.godMode=false;s.sim.autoSpawn=false;s.sim.enemies.clear();let cats=r.roster();r.rx.current=null;r.rx.pending=null;r.rx.lastGlobal=-999;r.rx.lastByCat={};r.hide();r.started=true;return {names:cats.map(c=>c.name),classes:cats.map(c=>c.cls),right:s.chainBar.el.querySelector('.hp-main').lastElementChild.dataset.unit}}''')
    assert res['right']=='leader' and all(res['names']) and len(set(res['names']))==len(res['names']),res
    print('names & order',res,flush=True)
    res=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions;const c=q.chain[0];c.hurtGrace=0;c.shield=0;q.damageUnit(c,c.hp-c.maxHp*.2);s.chainBar.update();r.update(.5);const node=s.chainBar.cells.get(String(c.id)).cell;return {emotion:r.active?.emotion,name:r.active?.cat.name,cat:c.name,text:r.panel.querySelector('.reaction-line').textContent,glow:node.classList.contains('hp-speaking'),shake:node.querySelector('.hp-silhouette').getAnimations().length,portrait:r.panel.querySelector('img').src.slice(0,22)}}''')
    assert res['emotion']=='hurt' and res['name']==res['cat'] and res['glow'] and res['text'] and res['portrait'].startswith('data:image/png') and res['shake'],res
    print('low HP',res,flush=True)
    # Resume presentation animation, not simulation, for a visible preview.
    page.evaluate("window.__game.scene.getScene('Endless').reactions.resume()")
    page.wait_for_timeout(350)
    page.screenshot(path=str(ROOT/'verification/reactions-preview.png'),timeout=15000)
    assert page.locator('.reaction-rx').evaluate('(el)=>Number(getComputedStyle(el).opacity)>.95 && getComputedStyle(el).visibility==="visible"')
    res=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions;let c=q.chain[1];c.hurtGrace=0;c.shield=0;q.damageUnit(c,c.hp+1);s.chainBar.update();let pending=r.rx.pending?.event; r.update(3.6);return {pending,now:r.active?.cat.id,id:c.id,emotion:r.active?.emotion,fallen:s.chainBar.el.querySelectorAll('.hp-fallen').length}}''')
    assert res['pending']=='downed' and res['now']==res['id'] and res['fallen']>0,res
    print('queued downed',res,flush=True)
    res=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions;let u=q.addUnit('rogue');s.chainBar.update();let names=r.roster().map(c=>c.name);return {id:u?.id,name:u?.name,unique:new Set(names).size===names.length,first:s.chainBar.el.querySelector('.hp-main').firstElementChild.dataset.unit}}''')
    assert res['id'] and res['unique'] and res['first']==str(res['id']),res
    print('join name and position',res,flush=True)
    res=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions;r.rx.current=null;r.rx.pending=null;r.rx.lastGlobal=-999;r.rx.lastByCat={};r.hide();let oldRandom=Math.random;Math.random=()=>0;try{q.leader.x=1000;q.leader.y=700;q.leader.heading=0;q.route=[];q.trail.seedStraight(1000,700,0,800,q.cfg.trailResampleStep);for(let j=0;j<q.trail.xs.length;j++)q.recordRoute(q.trail.xs[j],q.trail.ys[j]);let first=q.chain[3].id;let ok=q.splitAt(3);s.chainBar.update();r.update(.2);let cells=[...s.chainBar.el.querySelectorAll('.hp-detached .hp-cell')];return {ok,first,cat:r.active?.cat.id,emotion:r.active?.emotion,shaking:cells.every(c=>c.querySelector('.hp-silhouette').getAnimations().length>0),count:cells.length,leader:s.chainBar.el.querySelector('.hp-main').lastElementChild.dataset.unit};}finally{Math.random=oldRandom}}''')
    assert res['ok'] and res['first']==res['cat'] and res['emotion']=='focused' and res['shaking'] and res['leader']=='leader',res
    print('scatter cohort & local shake',res,flush=True)
    # Real scatter pickup; inspect the emitted speaker identity, not speech chance.
    res=page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless'),q=s.sim.squad,r=s.reactions,g=q.groups[0],id=g.units[0].id;const calls=[];const orig=r.rx.trigger.bind(r.rx);r.rx.trigger=(e,c,...a)=>{calls.push({e,id:c?.id});return orig(e,c,...a)};const headS=q.route.at(-1).s;q.chain.forEach((u,i)=>{u.routeS=headS-(i+1)*q.baseSpacing();const p=q.routePoint(u.routeS);u.x=p.x;u.y=p.y;u.unsettled=false;});q.groups.forEach((other,i)=>{if(other!==g){other.units[0].x=1400+i*30;other.units[0].y=900;}});g.pendingJoin=true;q.checkRejoin(false);s.chainBar.update();return {id,joined:q.chain.some(u=>u.id===id),calls};}''')
    assert res['joined'] and any(c['e']=='regroup' and c['id']==res['id'] for c in res['calls']),res
    print('real regroup',res,flush=True)
    assert not errors,errors
    b.close()
(ROOT/'verification/reactions-browser.json').write_text(json.dumps({'pass':True,'checks':['unique names','leader right','low HP portrait, speech & glow & shake','queued downed','new recruit name and tail left','scatter cohort shake and speech','real regroup speaker'],'pageErrors':errors},indent=2))
