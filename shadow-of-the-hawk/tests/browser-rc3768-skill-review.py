from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
import json, io
ROOT=Path(__file__).resolve().parents[1]
classes=['knight','warrior','swordsman','rogue','archer','mage','priest','gunner','bard']
actions=['skill_hold','skill_move','leader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(build_path().read_text(),wait_until='domcontentloaded',timeout=90000)
 page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=90000)
 page.evaluate('window.__game.scene.getScene("MainMenu").finishIntro(false)')
 page.evaluate('window.__game.scene.getScene("MainMenu").activate("animationLab")')
 page.wait_for_selector('#combat-animation-lab',timeout=20000)
 print('lab ready',flush=True)
 sheet=Image.new('RGB',(3*440,len(classes)*270),'#17181d');draw=ImageDraw.Draw(sheet);results=[]
 for i,cls in enumerate(classes):
  for j,action in enumerate(actions):
   page.evaluate('''([cls,action])=>{window.__game.scene.getScene('AnimationLab').scene.restart({cls,action,speed:'0.25',zoom:'2.5'});}''',[cls,action]);page.wait_for_function('''([cls,action])=>{const s=window.__game.scene.getScene('AnimationLab');return s?.labAdvance && document.querySelector('[data-cal=class]')?.value===cls&&document.querySelector('[data-cal=action]')?.value===action}''',arg=[cls,action],timeout=20000)
   t=page.evaluate('''([cls,action])=>{const s=window.__game.scene.getScene('AnimationLab');let time=.05;if(action==='leader'){time=({knight:.65,warrior:1.05,swordsman:2.25,rogue:.65,archer:.85,mage:.75,priest:.4,gunner:.48,bard:.55})[cls];s.labAdvance(time);}else{while(time<3){s.labAdvance(time);if(s.labEvents.some(e=>e.name==='classSkill'&&e.cls===cls)){time+=.18;s.labAdvance(time);break;}time+=.05;}}return {cls,action,time,events:s.labEvents,effects:s.sim.combat.skills.effects.map(f=>({kind:f.kind,x:f.x,y:f.y,r:f.r,life:f.life})),fields:s.sim.combat.skills.fields.map(f=>({kind:f.kind,r:f.r}))};}''',[cls,action]);results.append(t)
   assert any(e['name']==('abilityStart' if action=='leader' else 'classSkill') and e.get('cls')==cls for e in t['events']),t
   page.wait_for_timeout(100)
   im=Image.open(io.BytesIO(page.screenshot(clip={'x':430,'y':192,'width':760,'height':455}))).convert('RGB');im.thumbnail((440,245));x=j*440;y=i*270;sheet.paste(im,(x,y+24));draw.text((x+8,y+6),f'{cls.upper()}  |  {action}  {t["time"]:.2f}s',fill='#e3d6bd')
   print(cls,action,t['time'],[f['kind'] for f in t['effects']],flush=True)
 assert not errors,errors
 sheet.save(ROOT/'verification/rc3768-skill-review.png');(ROOT/'verification/rc3768-skill-review.json').write_text(json.dumps(results,indent=2));b.close()
