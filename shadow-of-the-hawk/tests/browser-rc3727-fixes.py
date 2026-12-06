from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).resolve().parents[1];rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,cap in [('balanced',250),('horde',320),('tactical',160)]:
  row={'profile':profile,'pass':False,'errors':[]};rows.append(row);pg=b.new_page(viewport={'width':1280,'height':800});pg.on('pageerror',lambda e:row['errors'].append(str(e)))
  try:
   pg.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
   pg.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
   pg.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["knight","warrior","mage","priest"]})}')
   pg.wait_for_function('window.__game.scene.getScene("Endless").enemyView?.shadow',timeout=25000)
   row['checks']=pg.evaluate('''cap=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,v=sc.view,ev=sc.enemyView,k=s.combat.skills,w=s.warrior,cv=sc.combatView;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];q.godMode=true;v.renderAlpha=1;const x=h.x,y=h.y;Object.assign(h,{classId:'knight',heading:0,speed:63,hairColorId:'auburn',skillCd:999,atkCd:999});w.clearEffects();w.abilityCooldownLeft=0;w.abilityHeld=false;s.enemies.clear();s.combat.clear();w.update(.01,{ability:true});w.update(.30,{ability:false});const frames=new Set;for(let i=0;i<13;i++){sc.time.now+=100;h.x=x+i*7;v.draw();frames.add(v.sprites.get(0).texture.key);}if([...frames].filter(f=>f.startsWith('spr_walk_knight_')).length<5)throw Error('guard walk '+[...frames]);if([...frames].some(f=>f.startsWith('spr_attack_move_')))throw Error('mace loop');h.speed=0;v.draw();const guard=v.sprites.get(0).texture.key;if(!guard.startsWith('spr_leader_knight_'))throw Error('stationary '+guard);w.clearEffects();const aim=[];h.x=x;h.y=y;for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){s.combat.clear();s.enemies.clear();h.skillCd=0;const e=s.enemies.spawn('wolf',x+22*Math.cos(a),y+22*Math.sin(a));e.hp=e.maxHp=1000;s.enemies.rebuildGrid();if(!k.cast(h))throw Error('cast');const f=k.effects.find(f=>f.kind==='shield');cv.art.begin();if(!cv.art.paint(f,0))throw Error('shield render');const im=cv.art.images[0],d=im.rotation-a;if(Math.cos(d)<.999||Math.abs(Math.sin(d))>.001)throw Error('shield angle '+im.rotation+' expected '+a);if((im.x-x)*Math.cos(a)+(im.y-y)*Math.sin(a)<=0)throw Error('shield offset');aim.push(im.rotation);cv.art.end();}s.combat.clear();s.enemies.clear();h.skillCd=999;h.atkCd=999;const shadowCount={heroes:0,enemies:0};for(const [g,name] of [[v.shadow,'heroes'],[ev.shadow,'enemies']]){const original=g.fillEllipse;g.fillEllipse=function(...args){shadowCount[name]++;return original.apply(this,args);};}for(let i=0;i<cap;i++){const a=i*2.399963,r=20+Math.sqrt(i)*4.5;s.enemies.spawn(i%6===0?'wolf':'rat',x+Math.cos(a)*r,y+Math.sin(a)*r);}s.enemies.rebuildGrid();v.draw();ev.draw();const visible=[...ev.images.values()].filter(i=>i.visible).length;if(shadowCount.enemies!==visible*2||visible<1)throw Error('shadow count '+JSON.stringify({shadowCount,visible}));if(shadowCount.heroes!==2*(q.aliveUnits().length+q.fallen.length+1))throw Error('hero shadow '+JSON.stringify(shadowCount));if(ev.shadow.depth>=8||v.shadow.depth>=8)throw Error('shadow depth');const times=[];for(let i=0;i<25;i++){const t=performance.now();v.draw();ev.draw();cv.draw();times.push(performance.now()-t);}times.sort((a,b)=>a-b);return {frames:[...frames],guard,aim,visible,shadowCount,drawMedianMs:times[12]};}''',cap)
   assert not row['errors'],row['errors'];row['pass']=True
   if profile=='balanced':
    pg.evaluate('()=>{const sc=window.__game.scene.getScene("Endless");sc.scene.resume();}')
    pg.wait_for_timeout(120);pg.screenshot(path=str(root/'verification'/'RC37.27-shadow-preview.png'))
  except Exception as e:row['error']=repr(e)
  finally:pg.close()
  print(json.dumps(row),flush=True)
 b.close()
(root/'verification'/'rc3727-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
