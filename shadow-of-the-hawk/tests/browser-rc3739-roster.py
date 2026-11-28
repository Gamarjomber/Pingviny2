from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for profile in ('balanced','horde','tactical'):
        page=browser.new_page(viewport={'width':960,'height':540});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        row={'profile':profile,'pass':False};rows.append(row)
        try:
            page.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=20000)
            page.evaluate('''()=>{const g=window.__game;g.scene.stop('MainMenu');g.scene.start('EndlessWing')}''')
            page.wait_for_function('''()=>window.__game.scene.getScene('EndlessWing').candidateHair?.warrior''')
            page.wait_for_timeout(400)
            for i in range(4):
                before=page.evaluate('''()=>{const s=window.__game.scene.getScene('EndlessWing');return {id:s.candidateHair.warrior,slot:s.activeSlot,others:s.candidateHair.mage,visible:s.children.list.some(o=>o.texture?.key==='spr_warrior_0__hair_'+s.candidateHair.warrior)}}''')
                assert before['visible'],before
                page.mouse.click(110,270)
                page.wait_for_function('''b=>window.__game.scene.getScene('EndlessWing').candidateHair.warrior!==b''',arg=before['id'],timeout=6000)
                after=page.evaluate('''i=>{const s=window.__game.scene.getScene('EndlessWing');return {hair:s.slotHair[i],next:s.candidateHair.warrior,other:s.candidateHair.mage,slotImage:s.children.list.some(o=>o.texture?.key==='spr_warrior_0__hair_'+s.slotHair[i])}}''',before['slot'])
                assert after['hair']==before['id'] and after['next']!=before['id'] and after['other']==before['others'] and after['slotImage'],after
            chosen=page.evaluate('window.__game.scene.getScene("EndlessWing").slotHair')
            assert all(a!=b for a,b in zip(chosen,chosen[1:])),chosen
            if profile=='balanced':page.screenshot(path=str(ROOT/'verification'/'rc3739-roster.png'))
            page.mouse.click(825,490)
            page.wait_for_function('''()=>{const s=window.__game.scene.getScene('Endless');return s.scene.isActive()&&s.sim?.squad?.chain.length===3}''',timeout=15000)
            read='''()=>{const s=window.__game.scene.getScene('Endless');return [s.sim.squad.leader,...s.sim.squad.chain].map(u=>u.hairColorId)}'''
            assert page.evaluate(read)==chosen
            page.evaluate('window.__game.scene.getScene("Endless").restartRun()')
            page.wait_for_timeout(1200)
            assert page.evaluate(read)==chosen
            assert not errors,errors
            row['selected']=chosen;row['pass']=True
        except Exception as e:row.update(error=str(e),errors=errors)
        print(row,flush=True);page.close()
    browser.close()
(ROOT/'verification'/'rc3739-roster-browser.json').write_text(json.dumps(rows,indent=2))
raise SystemExit(0 if all(r['pass'] for r in rows) else 1)
