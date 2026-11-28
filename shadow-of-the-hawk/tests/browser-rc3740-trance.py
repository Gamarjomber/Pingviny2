from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
row={'profile':'balanced','pass':False}; errors=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
        page=browser.new_page(viewport={'width':960,'height':540}); page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate("""()=>{const m=new Map([['shadow.controlMode','tactical']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}""")
        page.set_content(build_path('balanced').read_text(),wait_until='domcontentloaded',timeout=25000)
        page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=15000)
        page.evaluate("""()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('SnakeDemo');}""")
        page.wait_for_function("""()=>{const s=window.__game.scene.getScene('SnakeDemo');return s.scene.isActive()&&s.sim?.squad?.chain.length>1&&document.querySelector('#trancehud')}""",timeout=10000)
        result=page.evaluate("""()=>{const s=window.__game.scene.getScene('SnakeDemo').sim,q=s.squad,t=s.trance;s.autoSpawn=false;s.enemies.clear();q.godMode=true;const a=s.enemies.spawn('wolf',q.leader.x+25,q.leader.y);q.focus={x:a.x,y:a.y,target:a,left:5};s.enemies.hurt(a,1,q.leader.x,q.leader.y,0,'ranged',{id:'leader',x:q.leader.x,y:q.leader.y});const u=q.chain[0];s.enemies.hurt(a,1,u.x,u.y,0,'ranged',{id:u.id,x:u.x,y:u.y});return {tactical:q.tactical,lastAction:t.lastAction,value:t.value};}""")
        assert result['tactical'] and result['lastAction']=='focus',result
        page.wait_for_function("""()=>document.querySelector('.trance-action')?.textContent==='Focused fire'&&document.querySelector('.trance-rank')?.textContent==='C'""",timeout=5000)
        row['focus']=result;row['hud']=page.locator('#trancehud').inner_text()
        page.evaluate("""()=>window.__game.scene.getScene('SnakeDemo').sim.bus.emit('selfStun',{})""")
        page.wait_for_function("""()=>document.querySelector('.trance-rank')?.textContent==='D'""",timeout=5000)
        row['collisionHud']=page.locator('#trancehud').inner_text();assert not errors,errors
        row['pass']=True;browser.close()
except Exception as e:
    row['error']=str(e)
finally:
    row['pageErrors']=errors
    (ROOT/'verification'/'rc3740-trance-browser.json').write_text(json.dumps(row,indent=2,ensure_ascii=False))
    print(json.dumps(row,ensure_ascii=False))
if not row['pass']:raise SystemExit(1)
