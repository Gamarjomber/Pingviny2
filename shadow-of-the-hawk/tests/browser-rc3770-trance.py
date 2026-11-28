from pathlib import Path
from build_path import build_path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function('window.__game?.scene.isActive("MainMenu")',timeout=60000)
    page.evaluate('''()=>{const g=window.__game;for(const sc of g.scene.getScenes(true))g.scene.stop(sc.scene.key);g.scene.start('Endless',{seed:123,wing:['warrior','mage','knight','gunner']})}''')
    page.wait_for_function('window.__game.scene.getScene("Endless").combatAudio?.stats() && document.querySelector(".trance-tempo")',timeout=30000)
    result=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,t=s.trance;s.autoSpawn=false;s.enemies.clear();s.combat.clear();Object.assign(h,{classId:'warrior',skillCd:100,atkCd:100});for(const u of q.chain)Object.assign(u,{skillCd:100,atkCd:100});const u=q.chain[0];t.value=100;t.lastUseful=t.lastManeuver=s.time;const k=u.skillCd,a=u.atkCd;s.combat.update(.1);return {classId:u.classId,skillDelta:k-u.skillCd,basicDelta:a-u.atkCd,rank:t.rank.name,tempo:t.tempo,godMode:q.godMode};}''')
    assert result['rank']=='SSS' and abs(result['skillDelta']-.1*1.55*1.65)<1e-6 and abs(result['basicDelta']-.13)<1e-6,result
    page.wait_for_function('document.querySelector(".trance-rank")?.textContent==="SSS" && document.querySelector(".trance-tempo")?.textContent.includes("+65%")',timeout=5000)
    result['highHud']=page.locator('#trancehud').inner_text()
    page.screenshot(path=str(root/'verification/rc3770-trance-sss.png'))
    page.evaluate('''()=>{const s=window.__game.scene.getScene('Endless').sim;s.trance.value=10;s.trance.lastUseful=s.time;}''')
    page.wait_for_function('document.querySelector(".trance-rank")?.textContent==="D" && document.querySelector(".trance-tempo")?.hidden',timeout=5000)
    result['lowHud']=page.locator('#trancehud').inner_text();assert not errors,errors
    result['pass']=True;result['errors']=errors
    (root/'verification/rc3770-trance-browser.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,ensure_ascii=False),flush=True);b.close()
