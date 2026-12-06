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
   page.wait_for_function('window.__game.scene.getScene("Endless").enemyView?.statusArt',timeout=15000)
   r['art']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,cv=sc.combatView,ev=sc.enemyView,sv=sc.view;sc.scene.pause();s.autoSpawn=false;s.enemies.clear();const x=h.x,y=h.y,clock=s.enemies.clock;const vis=p=>p.images.filter(i=>i.visible).map(i=>i.texture.key);s.combat.skills.fields=['fire','holy','song','bastion','trap'].map((kind,i)=>({kind,x:x-70+i*32,y:y+25,r:22,life:5,color:0xffffff,angle:0,traps:[{x:x+70,y:y+25,spent:false}]}));cv.draw();const fields=vis(cv.fieldsArt);const ks=['stagger','fracture','wound','exposed','pin','heat'];for(let i=0;i<ks.length;i++){const e=s.enemies.spawn('wolf',x-45+i*15,y-22);e.catalysts={[ks[i]]:{until:clock+3}};if(i===0)e.slowTime=1;if(i===1)e.markUntil=clock+3;if(i===2)e.burnUntil=clock+3;}ev.draw();const statuses=vis(ev.statusArt);h.fieldShield=8;q.chain[0].shield=8;sv.draw();const shields=vis(sv.shieldArt);const frames=[.01,.26,.51,.76].map(p=>{ev.statusArt.begin();ev.statusArt.stamp('stun',x,y,0,12,12,1,p);ev.statusArt.end();return vis(ev.statusArt)[0];});s.combat.skills.fields=[];s.enemies.clear();h.fieldShield=0;q.chain[0].shield=0;cv.draw();ev.draw();sv.draw();return {fields,statuses,shields,frames,hidden:[cv.fieldsArt,ev.statusArt,sv.shieldArt].every(p=>p.images.every(i=>!i.visible))};}''')
   a=r['art'];assert set(a['fields'])=={'vfx_field_'+k for k in ['fire','holy','song','bastion','trap']},a;assert all('vfx_'+k in a['statuses'] for k in ['fracture','wound','exposed','pin','heat']),a;assert any(k.startswith('vfx_stun_') for k in a['statuses']),a;assert a['shields'].count('vfx_barrier')==2,a;assert a['frames']==[f'vfx_stun_{i}' for i in range(4)],a;assert a['hidden'],a;assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc377-status-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
