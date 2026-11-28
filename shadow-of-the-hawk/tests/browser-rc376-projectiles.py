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
   page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.missileArt',timeout=15000)
   r['art']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,a=sc.combatView,h=s.squad.leader;s.autoSpawn=false;sc.scene.pause();s.combat.projectiles=[['arrow',false],['arrow',true],['bullet',false],['bullet',true],['fire',false],['holy',false],['note',false]].map(([visual,infused],i)=>({x:h.x-80+i*26,y:h.y-30,vx:100,vy:0,visual,infused}));a.draw();const keys=a.missileArt.images.filter(i=>i.visible).map(i=>i.texture.key);s.combat.projectiles=[];a.draw();const hidden=a.missileArt.images.every(i=>!i.visible);const frames={};for(const k of ['hit','control'])frames[k]=[.01,.26,.51,.76].map(p=>{a.art.begin();a.art.stamp(k,h.x,h.y,0,40,40,1,p);a.art.end();return a.art.images[0].texture.key;});return {keys,hidden,frames};}''')
   assert r['art']['keys']==['vfx_'+n for n in ['arrow','fire_arrow','bullet','fire_bullet','orb','holy_bolt','sound']],r['art'];assert r['art']['hidden'];assert all(v==[f'vfx_{k}_{i}' for i in range(4)] for k,v in r['art']['frames'].items())
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc376-projectile-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
