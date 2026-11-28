from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
row={'profile':'balanced','pass':False}; errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    page=browser.new_page(viewport={'width':960,'height':540});page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        page.evaluate("""()=>{const m=new Map([['shadow.controlMode','tactical']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}""")
        page.set_content(build_path('balanced').read_text(),wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
        page.evaluate("()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('SnakeDemo');}")
        page.wait_for_function("()=>{const s=window.__game.scene.getScene('SnakeDemo');return s.scene.isActive()&&s.sim?.squad?.chain.length>1&&s.sim.squad.commandViewport}",timeout=12000)
        row['checks']=page.evaluate('''()=>{const s=window.__game.scene.getScene('SnakeDemo'), sim=s.sim,q=sim.squad;sim.autoSpawn=false;sim.enemies.clear();q.godMode=true;sim.arena.solids.length=0; const v=s.cameras.main.worldView;sim.setViewport(v);const h=q.leader; if(!q.tactical||!q.sendTail(h.x-30,h.y+40))throw Error('send'); const g=q.groups[0],u=g.units[0];u.x=h.x-30;u.y=h.y+40;q.deployTravel(g);g.leftContact=false;q.updateGroups(1/120);s.chainBar.update();s.view.draw();const timer=document.querySelector(`[data-unit="${u.id}"] .hp-timer`);if(!timer||timer.textContent!=='')throw Error('timer not empty'); if(!q.groups.includes(g))throw Error('visible position lost');u.x=v.x-20;g.cx=u.x;q.updateGroups(1/120);q.checkRejoin(false);if(!q.chain.includes(u)||q.groups.includes(g)||q.pickupBonus()!==0)throw Error('recall failed');s.chainBar.update();s.view.draw();return {hudNoTimer:true,viewportRecall:true,noBoost:true};}''')
        assert not errors,errors
        row['pass']=True
    except Exception as e:row['error']=str(e);row['errors']=errors
    browser.close()
(ROOT/'verification'/'rc3738-recall-browser.json').write_text(json.dumps(row,indent=2))
print(row)
raise SystemExit(0 if row['pass'] else 1)
