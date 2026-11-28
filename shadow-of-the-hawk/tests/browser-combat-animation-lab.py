from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 page=b.new_page(viewport={'width':1366,'height':768}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=60000)
 page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
 page.evaluate('window.__game.scene.getScene("MainMenu").finishIntro(false)')
 page.evaluate('window.__game.scene.getScene("MainMenu").activate("animationLab")')
 page.wait_for_selector('#combat-animation-lab',timeout=15000)
 page.wait_for_function('document.querySelector("[data-cal=events]").textContent.includes("classSkill")',timeout=15000)
 page.screenshot(path=str(ROOT/'verification/rc3765-combat-lab.png'))
 print('first',page.locator('[data-cal=events]').inner_text(),flush=True)
 results=[]
 # Advance the real lab's update callback directly in a deterministic test, with actual scene renderer still active.
 for cls in ['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard']:
  for action in ['skill_hold','skill_move','basic_hold','basic_move','leader','down','death','revive']:
   print('scenario',cls,action,flush=True)
   page.evaluate('''([cls,action])=>{window.__game.scene.getScene('AnimationLab').scene.restart({cls,action});}''',[cls,action]);page.wait_for_function('''([cls,action])=>{const s=window.__game.scene.getScene('AnimationLab');return s.sim && document.querySelector('[data-cal=class]')?.value===cls && document.querySelector('[data-cal=action]')?.value===action}''',arg=[cls,action],timeout=10000)
   r=page.evaluate('''([cls,action])=>{const s=window.__game.scene.getScene('AnimationLab'),events=[];for(const name of ['attack','classSkill','abilityStart','unitDown','unitDied','unitRevived','sweepHit','projectileImpact'])s.sim.bus.on(name,e=>events.push({name,cls:e.classId}));s.labAdvance(3.5);return {cls,action,events:s.labEvents,abilityCooldown:s.sim.warrior.abilityCooldownLeft,display:document.querySelector('[data-cal=events]').textContent}}''',[cls,action]); results.append(r)
   expected={'skill_hold':'classSkill','skill_move':'classSkill','basic_hold':'attack','basic_move':'attack','leader':'abilityStart','down':'unitDown','death':'unitDied','revive':'unitRevived'}[action]
   assert any(e['name']==expected and (e.get('cls') in (None,cls)) for e in r['events']),r
  print(cls,'8 cases',flush=True)
 assert not errors,errors
 page.locator('[data-cal=gallery]').click();page.wait_for_selector('#animation-lab .al-card');assert page.locator('.al-card').count()==9
 page.locator('[data-al=combat]').click();page.wait_for_selector('#combat-animation-lab');page.keyboard.press('Escape');page.wait_for_function('window.__game.scene.isActive("MainMenu")')
 print(json.dumps({'pass':True,'cases':len(results),'errors':errors}),flush=True)
 (ROOT/'verification/rc3765-combat-lab.json').write_text(json.dumps(results,indent=2))
 b.close()
