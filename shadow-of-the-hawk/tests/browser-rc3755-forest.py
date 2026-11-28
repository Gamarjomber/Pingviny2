"""Fresh RC37.55 browser test: same seed, new seed, actual simulation and wave lab."""
from build_path import build_path
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
    page=browser.new_page(viewport={'width':1366,'height':768}); errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=40000)
    page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
    page.evaluate('''()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('Endless',{seed:123,wing:['warrior','knight','mage','priest']})}''')
    page.wait_for_function('window.__game.scene.getScene("Endless").sim?.director && document.querySelector("#velohud")',timeout=20000)
    get='''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim;return {seed:s.arena.seed,boss:s.forestBossVariant,zones:s.arena.zones.map(z=>[z.id,z.x,z.y]),party:1+s.squad.aliveUnits().length}}'''
    first=page.evaluate(get); assert first['seed']==123 and first['party']==4
    page.keyboard.press('Shift+r');page.wait_for_timeout(700);assert page.evaluate(get)==first
    page.keyboard.press('r');page.wait_for_timeout(700);new=page.evaluate(get);assert new['seed']!=first['seed'] and new['zones']!=first['zones']
    # Real simulation step using a clear hostile POI with the boss temporarily marked seen,
    # so this test isolates ordinary encounter timing, not boss health.
    result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim;sc.scene.pause();const z=s.arena.zones.find(z=>z.id==='cemetery');const h=s.squad.leader;h.x=z.x;h.y=z.y;h.heading=0;s.squad.godMode=true;s.forestBosses.add(z.id);s.setViewport({x:h.x-320,y:h.y-180,width:640,height:360});s.director.wait=0;s.updateSpawner(1/120);const n=s.enemies.list.length;let groups=new Set(s.enemies.list.map(m=>m.encounterId));const good=s.enemies.list.every(m=>s.forestPool(m.x,m.y).includes(m.defId)&&m.homeZone==='cemetery');s.enemies.clear();s.updateSpawner(1/120);const recovery=s.director.phase;return {n,groups:groups.size,good,recovery}}''')
    assert result['n']>0 and result['groups']==1 and result['good'] and result['recovery']=='recovery',result
    page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless');sc.scene.resume();sc.scene.restart({waveLab:true,wing:['warrior','knight','mage','priest']})}''')
    page.wait_for_function('window.__game.scene.getScene("Endless").sim && !window.__game.scene.getScene("Endless").sim.director',timeout=20000)
    assert not errors,errors
    report={'pass':True,'first':first,'new':new,'encounter':result,'waveLab':True,'errors':errors}
    (root/'verification'/'rc3755-browser.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report),flush=True);browser.close()
