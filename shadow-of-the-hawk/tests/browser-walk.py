"""Check the approved walk cycles through the actual Phaser SquadView."""
from build_path import build_path
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout=10000)
    page=browser.new_page(viewport={'width':960,'height':540});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((build_path()).read_text(),wait_until='domcontentloaded',timeout=25000)
    page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
    page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless")}')
    page.wait_for_function('window.__game.scene.getScene("Endless").view?.sprites',timeout=15000)
    result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),v=sc.view;let result={};for(const [cls,n] of [['knight',8],['warrior',8],['swordsman',8],['rogue',8],['archer',8],['gunner',8],['mage',8],['priest',8],['bard',8]]){const loaded=Array.from({length:n},(_,i)=>sc.textures.exists('spr_walk_'+cls+'_'+i));if(!loaded.every(Boolean))throw Error('missing frame '+cls);let id=cls==='mage'?987654:987655;const now=sc.time.now;v.placeSprite(id,cls,300,300,0,{alpha:1,walkX:0,walkY:0,walkSpeed:63});let sprite=v.sprites.get(id);let st=sprite.__walk;let keys=[];for(let i=0;i<n;i++){st.now=now-1;st.ms=i*100;st.speed=63;st.active=true;v.placeSprite(id,cls,300,300,0,{alpha:1,walkX:1,walkY:0,walkSpeed:63});keys.push(sprite.texture.key);}v.sprites.delete(id);sprite.destroy();result[cls]={loaded:loaded.length,keys,pass:keys.every((k,i)=>k==='spr_walk_'+cls+'_'+i)};}return result;}''')
    browser.close()
    assert all(v['pass'] for v in result.values()),result
    assert not errors,errors
    report={'pass':True,'classes':result,'pageErrors':errors}
    (root/'verification/walk-browser.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
