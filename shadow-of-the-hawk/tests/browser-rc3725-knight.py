from build_path import build_path
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).resolve().parents[1]; rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile in ['balanced','horde','tactical']:
  row={'profile':profile,'pass':False,'errors':[]};rows.append(row);pg=b.new_page(viewport={'width':1280,'height':800});pg.on('pageerror',lambda e:row['errors'].append(str(e)))
  try:
   pg.set_content(build_path(profile).read_text(),wait_until='domcontentloaded',timeout=30000)
   pg.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=30000)
   pg.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["knight","knight","knight","priest"]})}')
   pg.wait_for_function('window.__game.scene.getScene("Endless").view?.sprites',timeout=25000)
   row['cases']=pg.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,v=sc.view;sc.scene.pause();s.autoSpawn=false;q.world.solids=[];const ids=['original_blonde','golden_blonde','honey_brown','dark_brown','auburn','muted_ginger','raven_black','warm_chestnut','strawberry_blonde','midnight_raven'];let count=0;
   for(const id of ids)for(const art of ['attack_','attack_move_','leader_','deployed_','idle_'])for(let f=0;f<(art==='idle_'?8:9);f++){v.placeSprite(9000,'knight',300,300,0,{alpha:1,hairColorId:id,attack:{frame:f,aim:0,art}});const im=v.sprites.get(9000);if(im.texture.key!==`spr_${art}knight_${f}__hair_${id}`||im.texture.getSourceImage().width!==480)throw Error(im.texture.key);count++;}
   s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];Object.assign(q.leader,{x:500,y:500,atkCd:999,skillCd:999,speed:0,hairColorId:'auburn'});const u=q.addUnit('knight');Object.assign(u,{x:520,y:500,atkCd:0,skillCd:999,hairColorId:'midnight_raven'});const e=s.enemies.spawn('wolf',u.x+10,u.y);e.hp=e.maxHp=10000;s.enemies.rebuildGrid();s.combat.updateUnit(u,0);u.atkCd=999;v.draw();const standing=v.sprites.get(u.id).texture.key;if(standing!=='spr_attack_knight_7__hair_midnight_raven')throw Error('standing '+standing);s.combat.update(.42);v.draw();
   const idle=v.sprites.get(u.id).texture.key;if(!idle.startsWith('spr_idle_knight_'))throw Error('idle '+idle);
   u.atkCd=0;s.combat.updateUnit(u,0);u.atkCd=999;const nat=v.nat.get(u.id);if(nat){nat.speed=63;nat.px=u.x-3;nat.py=u.y;}else{const st=v.sprites.get(u.id).__walk;if(st){st.speed=63;st.active=true;}}v.draw();const moving=v.sprites.get(u.id).texture.key;if(!moving.startsWith('spr_attack_move_knight_'))throw Error('moving '+moving);
   s.combat.update(.45);q.leader.classId='knight';s.warrior.updateAbility(0,{ability:true});s.warrior.update(.5,{ability:false});v.draw();const guard=v.sprites.get(0).texture.key;if(!guard.startsWith('spr_leader_knight_6__hair_auburn'))throw Error('guard '+guard);
   s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];const bg=q.addUnit('knight'),bu=q.addUnit('knight');if(!q.splitAt(1))throw Error('split failed');Object.assign(bu,{x:540,y:500,skillCd:0,skillProbe:0,hairColorId:'midnight_raven'});q.transferEffects=[];const be=s.enemies.spawn('wolf',bu.x+15,bu.y);be.hp=be.maxHp=1000;s.enemies.rebuildGrid();if(!s.combat.skills.cast(bu))throw Error('bastion cast failed');s.combat.skills.update(.4,q.aliveUnits());v.draw();const bastion=v.sprites.get(bu.id).texture.key;if(bastion!=='spr_deployed_knight_5__hair_midnight_raven')throw Error('bastion '+bastion);return {textures:count,standing,idle,moving,guard,bastion};}''')
   assert not row['errors'],row['errors'];row['pass']=True
  except Exception as e:row['error']=repr(e)
  finally:pg.close()
  print(json.dumps(row),flush=True)
 b.close()
(root/'verification'/'rc3725-knight-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
