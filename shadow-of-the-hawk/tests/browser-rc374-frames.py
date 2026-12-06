from build_path import build_path
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=25000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=15000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.art',timeout=15000)
   r['art']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,k=s.combat.skills,h=s.squad.leader;s.autoSpawn=false;s.squad.godMode=true;k.effects=[];const cases=[['knight','guardArc','shield'],['warrior','cleave','cleave'],['swordsman','cross','cross'],['rogue','shadow','shadow'],['archer','snare','snare'],['mage','fire','fire'],['priest','holy','holy'],['gunner','shot','shot'],['bard','song','song']];for(let i=0;i<cases.length;i++){const [classId,kind]=cases[i],x=h.x+((i%3)-1)*70,y=h.y+(Math.floor(i/3)-1)*70;k.fx({classId},kind,x,y,25,x+12,y,.48);k.effects.at(-1).life=.29;}sc.combatView.draw();const art=sc.combatView.art;const keys=art.images.filter(i=>i.visible).map(i=>i.texture.key);const sizes=art.images.map(i=>[i.displayWidth,i.displayHeight]);const loaded=cases.map(c=>sc.textures.exists('vfx_'+c[2]));sc.scene.pause();return {keys,loaded,sizes,used:art.used};}''')
   assert [k for k in r['art']['keys'] if k!='vfx_tracer']==['vfx_'+n for n in ['shield_1', 'cleave_1', 'cross_1', 'shadow_1', 'snare_1', 'fire_1', 'holy_1', 'shot_1', 'song_1']],r['art'];assert all(r['art']['loaded']);assert all(0<v<=84 for pair in r['art']['sizes'] for v in pair)
   if profile=='balanced':page.wait_for_timeout(150);page.screenshot(path=str(root/'verification'/'rc376-frame-browser.png'))
   r['pool']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),k=sc.sim.combat.skills,a=sc.combatView.art;k.effects=[];sc.combatView.draw();const hidden=a.images.every(i=>!i.visible);for(let i=0;i<60;i++)k.fx({classId:'mage'},'fire',100+i,100,20);sc.combatView.draw();return {hidden,count:a.images.length,active:a.used};}''')
   r['frames']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),a=sc.combatView.art,results={};for(const k of ['shield', 'cleave', 'cross', 'shadow', 'snare', 'fire', 'holy', 'shot', 'song']){results[k]=[.01,.26,.51,.76].map(p=>{a.begin();a.stamp(k,100,100,0,40,40,1,p);a.end();return a.images[0].texture.key;});}return results;}''')
   assert all(frames==[f'vfx_{key}_{i}' for i in range(4)] for key,frames in r['frames'].items()),r['frames']
   assert r['pool']=={'hidden':True,'count':48,'active':48},r['pool'];assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc376-frame-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
