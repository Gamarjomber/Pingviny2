from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=25000)
 page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
 page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
 page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.missileArt',timeout=15000)
 result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,h=s.squad.leader;s.autoSpawn=false;const x=h.x,y=h.y;s.bus.emit('dash',{x,y});s.bus.emit('attack',{kind:'melee',x:x+30,y,tx:x+50,ty:y});s.bus.emit('bounce',{x:x-30,y,nx:1,ny:0});return sc.children.list.filter(o=>o.depth===30&&o.texture?.key?.startsWith('vfx_')).map(o=>o.texture.key);}''')
 assert 'vfx_dash_0' in result and 'vfx_cleave_2' in result and 'vfx_hit_2' in result,result
 # The actual tween runs while the scene remains active; advance clock without relying on a particular FPS.
 page.wait_for_timeout(1000)
 remaining=page.evaluate('''()=>window.__game.scene.getScene('Endless').children.list.filter(o=>o.depth===30&&o.texture?.key?.startsWith('vfx_')).length''')
 assert remaining==0,remaining;assert not errors,errors
 report={'pass':True,'initial':result,'remaining':remaining,'errors':errors}
 (root/'verification/rc376-event-browser.json').write_text(json.dumps(report,indent=2)+'\n');print(report);b.close()
