from build_path import build_path
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,cap in [('balanced',250),('horde',320),('tactical',160)]:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=30000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.art',timeout=20000)
   page.wait_for_timeout(400)
   r['art']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,c=sc.combatView,k=s.combat.skills;sc.scene.pause();s.autoSpawn=false;const x=h.x,y=h.y,vis=p=>p.images.filter(i=>i.visible).map(i=>i.texture.key.split('__hair_')[0]);s.warrior.commandArt={cls:'rogue',x:x+20,y};s.warrior.waves=[{x:x+30,y,dir:0,length:24,halfWidth:5,traveled:12,range:60}];s.warrior.pathEffects=[{x:x-20,y,life:2,art:{cls:'archer'}},{x:x-40,y,life:2,art:{cls:'mage'}}];c.draw();const art=vis(c.art);s.warrior.commandArt=null;s.warrior.waves=[];s.warrior.pathEffects=[];s.combat.projectiles=[];for(let i=0;i<550;i++)s.combat.projectiles.push({x:x+100000+i,y,vx:1,vy:0,visual:'arrow'});s.combat.projectiles.push({x,y,vx:1,vy:0,visual:'arrow'});c.draw();const cull=vis(c.missileArt);for(let i=0;i<600;i++)s.combat.projectiles.push({x:x+i%30,y:y+i%20,vx:1,vy:0,visual:'bullet'});c.draw();const saturation=vis(c.missileArt).length;s.combat.projectiles=[];c.draw();return {art,cull,saturation,hidden:vis(c.missileArt).length};}''')
   a=r['art'];assert 'spr_rogue_0' in a['art'] and any(v.startswith('vfx_cleave_') for v in a['art']) and 'vfx_field_trap' in a['art'],a;assert a['cull']==['vfx_arrow'],a;assert a['saturation']==512 and a['hidden']==0,a
   r['crowd']=page.evaluate('''cap=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,c=sc.combatView,k=s.combat.skills;const x=h.x,y=h.y;s.enemies.clear();q.godMode=true;for(let i=0;i<cap;i++){const a=i*2.399963,r=25+Math.sqrt(i)*5.4;const e=s.enemies.spawn(i%6===0?'wolf':'rat',x+Math.cos(a)*r,y+Math.sin(a)*r);if(e){e.catalysts={heat:{until:s.enemies.clock+5}};}}s.enemies.rebuildGrid();k.fields=['fire','holy','song','bastion'].map((kind,i)=>({kind,x:x-45+i*30,y:y+25,r:28,life:5,color:0xffffff,angle:0}));for(let i=0;i<120;i++)k.effects.push({kind:['fire','cleave','cross','impact','shot','holy'][i%6],x:x+(i%12-6)*12,y:y+(Math.floor(i/12)-5)*10,tx:x+20,ty:y,r:22,life:.2,duration:.5,color:0xffffff});const times=[];for(let i=0;i<30;i++){const start=performance.now();sc.view.draw();sc.enemyView.draw();c.draw();times.push(performance.now()-start);}times.sort((a,b)=>a-b);return {enemies:s.enemies.list.length,visibleEnemies:[...sc.enemyView.images.values()].filter(i=>i.visible).length,art:c.art.used,fields:c.fieldsArt.used,medianDrawMs:times[15],p95DrawMs:times[28]};}''',cap)
   assert r['crowd']['enemies']==cap,r['crowd'];assert r['crowd']['art']<=192,r['crowd'];assert not r['errors'],r['errors'];r['pass']=True
   # Render a single diagnostic frame after unpausing; not a gameplay benchmark.
   page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless');sc.sim.combat.skills.fields=[];sc.scene.resume();}''');page.wait_for_timeout(120)
   if profile=='horde':page.screenshot(path=str(root/'verification'/'rc3718-crowd.png'))
  except Exception as e:r['error']=repr(e);r['pass']=False
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3718-cleanup-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
