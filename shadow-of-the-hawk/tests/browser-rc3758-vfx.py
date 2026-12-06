"""RC37.57: exercise real casts, every imported texture and animation pool, projectiles, statuses, event cleanup and forest restart."""
from build_path import build_path
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
mapping=json.loads((root/'docs/RC37.58-vfx-mapping.json').read_text())
layout=json.loads((root/'docs/RC37.58-vfx-layout.json').read_text())
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 for profile in ['balanced']:
  r={'profile':profile,'pass':False,'errors':[]};rows.append(r);page=b.new_page(viewport={'width':1366,'height':768});page.on('pageerror',lambda e:r['errors'].append(str(e)))
  try:
   page.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=45000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{seed:123,wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.ambientArt',timeout=30000)
   r['clips']=page.evaluate('''mapping=>{const sc=window.__game.scene.getScene('Endless'),a=sc.combatView.art,s=sc.sim,h=s.squad.leader;sc.scene.pause();s.autoSpawn=false;const x=sc.cameras.main.worldView.centerX,y=sc.cameras.main.worldView.centerY;let count=0,missing=[],bad=[],tested=0;for(const [k,m] of Object.entries(mapping)){if(!sc.textures.exists('vfx_'+k))missing.push(k);for(let i=0;i<m.frames;i++){const name='vfx_'+k+'_'+i;if(!sc.textures.exists(name))missing.push(name);else count++;}const keys=[];for(const phase of [0,.21,.43,.67,.95]){a.begin();const ok=a.stamp(k,x,y,0,40,40,1,phase);a.end();if(!ok){bad.push({k,phase,inView:a.inView(x,y,72),used:a.used,limit:a.limit,x,y});break;}keys.push(a.images[0].texture.key);tested++;}if(keys.length===5&&m.frames>5&&new Set(keys).size<3)bad.push(k+':frames');}a.begin();a.end();return {count,missing,bad,tested,hidden:a.images.every(i=>!i.visible)};}''',mapping)
   assert not r['clips']['missing'] and not r['clips']['bad'] and r['clips']['hidden'],r['clips']
   assert r['clips']['count']==sum(m['frames'] for m in mapping.values())
   r['geometry']=page.evaluate('''layout=>{const sc=window.__game.scene.getScene('Endless'),a=sc.combatView.art,c=sc.cameras.main.worldView,x=c.centerX,y=c.centerY;let count=0,bad=[];for(const [key,m] of Object.entries(layout))for(const phase of [0,.17,.39,.63,.91])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){a.begin();if(!a.stamp(key,x,y,angle,27,18,.8,phase)){bad.push(key+':stamp');continue;}const i=a.images[0],w=i.displayWidth*m.w/m.tw,h=i.displayHeight*m.h/m.th;if(Math.abs(i.displayWidth/i.displayHeight-m.tw/m.th)>1e-5||w>27.001||h>18.001||Math.abs(i.originX-m.ox)>1e-5||Math.abs(i.originY-m.oy)>1e-5||i.x!==x||i.y!==y||Math.abs(Math.sin(i.rotation-angle))>1e-6)bad.push(key+':layout');count++;}a.begin();a.end();return {count,bad};}''',layout)
   assert not r['geometry']['bad'] and r['geometry']['count']==69*5*4,r['geometry']
   r['casts']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,k=s.combat.skills,v=sc.view,a=sc.combatView;const c=sc.cameras.main.worldView,x=c.centerX,y=c.centerY;const out=[];q.world.solids=[];q.godMode=true;const vis=p=>p.images.filter(i=>i.visible).map(i=>i.texture.key);for(const cls of ['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard'])for(const hold of [false,true]){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];Object.assign(h,{x:x-24,y,hp:h.maxHp*.65,atkCd:999,skillCd:999});const guard=q.addUnit('knight'),u=q.addUnit(cls);if(hold&&!q.splitAt(1))throw Error('split '+cls);Object.assign(guard,{x:x-12,y,skillCd:999,atkCd:999,hp:guard.maxHp*.7});Object.assign(u,{x,y,skillCd:0,skillProbe:0,atkCd:999,hp:u.maxHp*.6,unsettled:false});for(let i=0;i<4;i++){const e=s.enemies.spawn('wolf',x+10+i*3,y+i*2);e.hp=e.maxHp=1000;}s.enemies.rebuildGrid();const success=k.cast(u);for(const f of k.effects)f.life=f.duration*.67;a.draw();const art=vis(a.art),fields=vis(a.fieldsArt);out.push({cls,hold,success,art,fields,changed:s.enemies.list.some(e=>e.hp<1000)||u.hp>u.maxHp*.6||u.shield>0||u.skillRally>0||k.fields.length>0||s.enemies.list.some(e=>e.slowTime>0)});}return out;}''')
   assert len(r['casts'])==18 and all(c['success'] and c['changed'] and c['art'] for c in r['casts']),r['casts']
   r['projectiles']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,a=sc.combatView,c=sc.cameras.main.worldView,x=c.centerX,y=c.centerY;s.combat.clear();s.enemies.clear();s.combat.projectiles=[['arrow',false],['arrow',true],['bullet',false],['bullet',true],['fire',false],['holy',false],['note',false]].map(([visual,infused],i)=>({x:x-65+i*22,y:y-25,vx:100,vy:0,visual,infused}));a.draw();const keys=a.missileArt.images.filter(i=>i.visible).map(i=>i.texture.key);s.combat.projectiles=[];a.draw();return {keys,hidden:a.missileArt.images.every(i=>!i.visible)};}''')
   for k,actual in zip(['arrow','fire_arrow','bullet','fire_bullet','orb','holy_bolt','sound'],r['projectiles']['keys']):assert actual.startswith('vfx_'+k+'_'),r['projectiles']
   assert len(r['projectiles']['keys'])==7 and r['projectiles']['hidden'],r['projectiles']
   r['statuses']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,a=sc.combatView,ev=sc.enemyView,v=sc.view,c=sc.cameras.main.worldView,x=c.centerX,y=c.centerY;const ks=['stagger','fracture','wound','exposed','pin','heat'];s.enemies.clear();for(let i=0;i<ks.length;i++){const e=s.enemies.spawn('wolf',x-45+i*18,y-22);e.catalysts={[ks[i]]:{until:s.enemies.clock+3}};}ev.draw();h.fieldShield=8;q.chain[0].shield=8;v.draw();const status=ev.statusArt.images.filter(i=>i.visible).map(i=>i.texture.key),shields=v.shieldArt.images.filter(i=>i.visible).map(i=>i.texture.key);s.enemies.clear();ev.draw();return {status,shields,hidden:ev.statusArt.images.every(i=>!i.visible)};}''')
   assert len(r['statuses']['status'])>=6 and all(any(k.startswith('vfx_'+n+'_') for k in r['statuses']['status']) for n in ['stun','fracture','wound','exposed','pin','heat']),r['statuses']
   assert sum(k.startswith('vfx_barrier_') for k in r['statuses']['shields'])>=2 and r['statuses']['hidden']
   # One real game render showing simultaneous representative cast phases (no manual sprites placed in DOM).
   page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,k=s.combat.skills,a=sc.combatView,c=sc.cameras.main.worldView,x=c.centerX,y=c.centerY;for(const u of [s.squad.leader,...s.squad.aliveUnits()]){u.atkCd=999;u.skillCd=999;}k.effects=[];k.fields=[];const cases=[['knight','shield'],['warrior','cleave'],['swordsman','cross'],['rogue','shadow'],['archer','snare'],['mage','fire'],['priest','holy'],['gunner','shot'],['bard','song']];for(let i=0;i<cases.length;i++){const [classId,kind]=cases[i],xx=x+((i%3)-1)*90,yy=y+(Math.floor(i/3)-1)*65;k.fx({classId},kind,xx,yy,25,xx+16,yy,.5);k.effects.at(-1).life=k.effects.at(-1).duration*.82;}a.draw();}''')
   if profile=='balanced':page.wait_for_timeout(200);page.screenshot(path=str(root/'verification/rc3759-vfx-gameplay.png'))
   # Exercise the actual bus; all transient images are removed after elapsed scene time.
   r['events']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,c=sc.cameras.main.worldView,x=c.centerX,y=c.centerY;s.combat.clear();s.enemies.clear();s.autoSpawn=false;sc.scene.resume();const b=s.bus;b.emit('dash',{x:x-75,y:y-55,heading:1.2});b.emit('attack',{kind:'melee',classId:'rogue',x:x-45,y:y-25,tx:x-30,ty:y-25});b.emit('bounce',{x:x+60,y:y-55,nx:1,ny:0});b.emit('projectileImpact',{x:x+30,y:y+30,visual:'fire',angle:0});b.emit('unitRevived',{x:x-65,y:y+50,unitId:q.chain[0].id,classId:q.chain[0].classId,hp:5});b.emit('heal',{x:x+75,y:y+50,amount:4});b.emit('xpCollected',{x:x-90,y,amount:1,unitId:h.id});return sc.children.list.filter(o=>o.getData?.('transientVfx')===true&&o.texture?.key?.startsWith('vfx_')).map(o=>o.texture.key);}''')
   assert all(any(k.startswith('vfx_'+n+'_') for k in r['events']) for n in ['dash','dagger','landing','fire_impact','revive','heal_plus','xp_pickup']),r['events']
   page.wait_for_timeout(1300)
   r['remaining']=page.evaluate('''()=>window.__game.scene.getScene('Endless').children.list.filter(o=>o.getData?.('transientVfx')===true&&o.texture?.key?.startsWith('vfx_')).length''')
   assert r['remaining']==0,r['remaining']
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps({k:v for k,v in r.items() if k!='casts'}),flush=True)
 b.close()
(root/'verification/rc3759-vfx-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
