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
   page.set_content((build_path(profile)).read_text(),wait_until='domcontentloaded',timeout=30000)
   page.wait_for_function('window.__game && window.__game.scene.isActive("MainMenu")',timeout=20000)
   page.evaluate('()=>{const g=window.__game;g.scene.stop("MainMenu");g.scene.start("Endless",{wing:["warrior","knight","mage","priest"]})}')
   page.wait_for_function('window.__game.scene.getScene("Endless").combatView?.art',timeout=20000)
   r['cases']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,k=s.combat.skills,v=sc.view,cv=sc.combatView;sc.scene.pause();s.autoSpawn=false;q.godMode=true;q.world.solids=[];const out=[];for(const cls of ['knight','warrior','swordsman','rogue','archer','gunner','mage','priest','bard']){for(const hold of [false,true]){s.combat.clear();s.enemies.clear();q.chain=[];q.groups=[];q.fallen=[];Object.assign(h,{x:500,y:500,hp:h.maxHp-30,atkCd:999,skillCd:999});const guard=q.addUnit('knight'),u=q.addUnit(cls);if(hold&&!q.splitAt(1))throw Error('split failed');q.transferEffects.length=0;Object.assign(guard,{x:515,y:500,skillCd:999,atkCd:999});Object.assign(u,{x:520,y:500,skillCd:hold?0:999,skillProbe:0,atkCd:hold?999:0,hp:u.maxHp*.6,unsettled:false});const e=s.enemies.spawn('wolf',u.x-10,u.y);e.hp=e.maxHp=10000;s.enemies.rebuildGrid();const cast=hold?k.cast(u):(s.combat.updateUnit(u,0),true);u.atkCd=999;function sample(){v.draw();const im=v.sprites.get(u.id);return {key:im.texture.key.split('__hair_')[0],flip:im.flipX};}const first=sample();if(hold)k.update(.20,q.aliveUnits());else s.combat.update(cls==='warrior'?.20:.20);const recover=sample();if(hold)k.update(.20,q.aliveUnits());else s.combat.update(cls==='warrior'?.26:.20);const end=sample();out.push({cls,hold,cast,first,recover,end});}}return out;}''')
   for c in r['cases']:
    prefix='spr_'+('deployed_' if c['hold'] else 'attack_')+c['cls']+'_';new=c['cls']=='warrior' and not c['hold'];assert c['cast'] and c['first']['key']==prefix+('3' if new else '2') and c['recover']['key']==prefix+('5' if new else '3') and not c['end']['key'].startswith(prefix),c
   r['gunner']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,q=s.squad,h=q.leader,w=s.warrior,v=sc.view;w.clearEffects();s.combat.clear();s.enemies.clear();Object.assign(h,{classId:'gunner',x:500,y:500,heading:Math.PI,speed:0});w.abilityHeld=false;w.abilityCooldownLeft=0;const e=s.enemies.spawn('wolf',450,500);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();w.update(0,{ability:true});w.update(.3,{ability:false});v.draw();const before=v.sprites.get(0).texture.key.split('__hair_')[0],hp=e.hp;w.update(.31,{ability:false});v.draw();const shot=v.sprites.get(0).texture.key.split('__hair_')[0],after=e.hp;h.heading=0;w.update(.05,{ability:false});v.draw();return {before,hp,shot,after,flip:v.sprites.get(0).flipX};}''')
   g=r['gunner'];assert g['before']=='spr_leader_gunner_1' and g['hp']==1000 and g['shot']=='spr_leader_gunner_2' and g['after']<1000 and g['flip'],g
   r['density']=page.evaluate('''()=>{const sc=window.__game.scene.getScene('Endless'),s=sc.sim,k=s.combat.skills,h=s.squad.leader,a=sc.combatView.art;const view=sc.cameras.main.worldView,x=view.centerX,y=view.centerY;k.effects=[];for(let i=0;i<12;i++)k.fx({classId:'mage'},'fire',x,y,22,x,y,.48);sc.combatView.draw();const images=a.images.filter(i=>i.visible&&i.texture.key.split('__hair_')[0].startsWith('vfx_fire_'));const alphas=images.map(i=>i.alpha);return {keys:images.map(i=>i.texture.key.split('__hair_')[0]),alphas};}''')
   d=r['density'];assert len(d['alphas'])==12 and all(k=='vfx_fire_2' for k in d['keys']),d;assert d['alphas'][0]>d['alphas'][-1] and d['alphas'][-1]<.25,d
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as e:r['error']=repr(e)
  finally:page.close()
  print(json.dumps(r),flush=True)
 b.close()
(root/'verification'/'rc3719-impact-browser.json').write_text(json.dumps(rows,indent=2)+'\n');sys.exit(0 if all(r['pass'] for r in rows) else 1)
