'use strict';
// Бафи розбійниці (gameplay/rogue-perks.js): стилі АА, Отрута й Надріз, посилення, автокасти, Двійник, бомби.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,perkPool,formationStats,critMultOf,PERK_BY_ID,ROGUE_PERKS,DEPLOY_SKILLS}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='mage',roster=['knight','rogue']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    const ro=units.find(u=>u.classId==='rogue')??(cls==='rogue'?q.leader:null);
    s.rng.next=()=>.99;                                   // за замовчуванням — без критів
    return {s,q,p:s.perks,rp:s.perks.rogue,ro,units};
}
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
// Прибуття на точку Deploy і повернення в загін (без руху загону) — для Deploy-скіла (двійник).
const arrive=(s,u)=>{u.mode='hold';u.deployArrived=true;s.perks.deploy.update(1/120);};
const leave=(s,u)=>{u.mode='chain';u.deployArrived=false;s.perks.deploy.update(1/120);};
const tick=(rp,sec)=>{for(let i=0;i<Math.round(sec*120);i++){rp.enemies.clock+=1/120;rp.update(1/120);}};
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;

test('paired daggers (standard): two line strikes 0.12 s apart, 60% to everyone on the line, the second +25% crit chance',()=>{
    const {s,rp,ro}=setup();const a=spawn(s,ro.x+12,ro.y),b=spawn(s,ro.x+26,ro.y),d=dealtBy(s,ro),atk=rp.attack(ro);
    aa(s,ro);assert(near(d.by[a.id],atk*.6)&&near(d.by[b.id],atk*.6),'first strike hits both on the line');
    tick(rp,.1);assert(near(d.by[a.id],atk*.6),'not yet');tick(rp,.03);assert(near(d.by[a.id],atk*1.2),'second strike');
    s.rng.next=()=>.3;const c=spawn(s,ro.x+12,ro.y+2),before=d.by[c.id]??0;rp.pairSlash(ro,ro.x,ro.y,0,36,ROGUE_PERKS.pair.crit);assert(d.by[c.id]-before>atk*.6*1.4,'10% + 25% crit chance');
});
test('wedge: +20% attack speed, three sector strikes with gaps shortened by attack speed, then a 1.6 s pause; −30% speed; third strike +5% per 10% attack speed',()=>{
    const {s,q,rp,ro}=setup();const r0=formationStats(q,ro).rate;give(ro,'rogue.style.wedge');assert(near(formationStats(q,ro).rate/r0,1.2));
    const e=spawn(s,ro.x+14,ro.y+4),d=dealtBy(s,ro),atk=rp.attack(ro);
    tick(rp,1/120);assert(near(d.by[e.id],atk*.65),'1st');assert(e.slowMult<=.7+1e-9&&e.slowTime>0,'slowed');
    tick(rp,.3/1.2-.02);assert(near(d.by[e.id],atk*.65),'gap shortened: not yet');tick(rp,.03);assert(near(d.by[e.id],atk*1.3),'2nd');
    tick(rp,.26);assert(near(d.by[e.id],atk*(1.3+.65*1.1)),'3rd: +20% attack speed → +10%: '+d.by[e.id]/atk);
    tick(rp,1.5);assert(near(d.by[e.id],atk*(1.3+.65*1.1)),'pause');tick(rp,.12);assert(d.by[e.id]>atk*2.1,'next series');
});
test('needles: a ranged needle, 90%, pierces 1 extra target per rank and leaves a Cut on every target hit',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.style.needles');const list=[40,60,80].map(dx=>spawn(s,ro.x+dx,ro.y)),d=dealtBy(s,ro),atk=rp.attack(ro);
    aa(s,ro);tick(rp,.5);assert(near(d.by[list[0].id],atk*.9)&&near(d.by[list[1].id],atk*.9),'pierces 1');assert(!d.by[list[2].id],'stops after pierce');
    assert(list[0].notch&&list[1].notch,'cut on both');assert(!list[2].notch);
});
test('needles cut: 10 damage after 3 s, or ×5 at once on any other damage; one per target',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.style.needles');const e=spawn(s,ro.x+40,ro.y),hits=[];s.bus.on('damage',x=>{if(x.source==='notch')hits.push(x.amount);});
    aa(s,ro);tick(rp,.3);assert(e.notch,'cut');const first=e.notch;rp.addNotch(ro,e);assert.equal(e.notch,first,'one at a time');
    tick(rp,3.02);assert.deepEqual(hits,[10]);assert(!e.notch);
    aa(s,ro);tick(rp,.3);assert(e.notch);s.enemies.hurt(e,1,e.x,e.y,0,'other');assert.deepEqual(hits,[10,50],'any damage pops it ×5');assert(!e.notch);
});
test('deadly poison: a wide strike, 75% → 150%, each target hit gets 1 Poison stack with 44% → 88% chance; no Cut',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.style.venom');const a=spawn(s,ro.x+14,ro.y),b=spawn(s,ro.x+10,ro.y+9),d=dealtBy(s,ro),atk=rp.attack(ro);
    s.rng.next=()=>.43;aa(s,ro);assert(near(d.by[a.id],atk*.75)&&near(d.by[b.id],atk*.75),'wide: both');assert.equal(a.poison?.stacks,1);assert.equal(b.poison?.stacks,1);assert(!a.notch,'no cut');
    s.rng.next=()=>.45;aa(s,ro);assert.equal(a.poison.stacks,1,'45% > 44%: no stack');
    give(ro,'rogue.style.venom',4);s.rng.next=()=>.65;const before=d.by[a.id];aa(s,ro);assert(near(d.by[a.id]-before,atk*1.5,1e-3),'150% at rank 5');assert.equal(a.poison.stacks,2,'88% at rank 5');
});
test('poison: 20% Attack per second per stack, 4 s, max 3; datura: first hit poisons, a poisoned enemy may stun itself when it attacks',()=>{
    const {s,rp,ro}=setup();const e=spawn(s,900,900),atk=rp.attack(ro);for(let i=0;i<5;i++)rp.addPoison(ro,e);assert.equal(e.poison.stacks,3);
    const hp=e.hp;tick(rp,1.02);assert(near(hp-e.hp,atk*.2*3,1e-3),String(hp-e.hp));tick(rp,3.2);assert.equal(e.poison,null,'4 s');
    give(ro,'rogue.dope');const t=spawn(s,950,900);s.rng.next=()=>.2;rp.strike(ro,t,5,{onhit:true});assert(t.poison?.stacks===1,'60% > 0.2');
    t.poison.stacks=0;rp.addPoison(ro,t);rp.strike(ro,t,5,{onhit:true});assert.equal(t.poison.stacks,1,'only the first hit');
    s.rng.next=()=>.05;t.state='windup';rp.update(1/120);assert(t.slowMult<=.05&&t.state==='chase','stunned itself');
});
test('allergy (+10% crit at 2+ debuffs), weak spot expert (+12% per debuff type, max 3), executioner, agility',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.allergy');give(ro,'rogue.weak');const e=spawn(s,900,900);s.rng.next=()=>.15;
    assert(!rp.strike(ro,e,10).crit,'10% base');rp.addPoison(ro,e);s.enemies.slow(e,.7,3);assert.equal(rp.debuffs(e),2);s.rng.next=()=>.99;
    const d=dealtBy(s,ro);rp.strike(ro,e,10);assert(near(d.sum,10*1.24),'2 types: '+d.sum);s.rng.next=()=>.15;assert(rp.strike(ro,e,10).crit,'+10% crit');
    s.enemies.burn(e);rp.addNotch(ro,e);rp.popNotch(e,1);e.bleed={stacks:1};s.rng.next=()=>.99;const d2=dealtBy(s,ro);rp.strike(ro,e,10);assert(near(d2.sum,10*1.36),'capped at 3');
    give(ro,'rogue.execute');const x=spawn(s,960,900,100);x.hp=11;s.rng.next=()=>0;rp.strike(ro,x,1);assert(x.dead,'crit below 10% finishes');
    const y=spawn(s,980,900,100);y.hp=20;rp.strike(ro,y,1);assert(!y.dead,'above the threshold');
    const m0=critMultOf(ro),a0=rp.attack(ro);const r0=formationStats(s.squad,ro).rate;give(ro,'rogue.agility');
    assert(near(critMultOf(ro)-m0,.15));assert(near(rp.attack(ro)-a0,5*formationStats(s.squad,ro).damage));assert(near(formationStats(s.squad,ro).rate/r0,1.1));
});
test('pickpocket: a crit kill on a debuffed target gives gold',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.pickpocket');const e=spawn(s,900,900,5);rp.addPoison(ro,e);const g0=s.passives.gold;s.rng.next=()=>0;
    rp.strike(ro,e,50);assert(e.dead);assert(s.passives.gold>g0,'gold');
});
test('night hunt: in Deployment every 10 s — 5 s in the Shadow, jumps perform the current AA at 150%, −40% on the same target',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.hunt');const e=spawn(s,ro.x+120,ro.y),d=dealtBy(s,ro),atk=rp.attack(ro);
    tick(rp,1);assert.equal(ro.rf.hunt,null,'in the squad — no hunt');ro.mode='hold';tick(rp,1/120);
    assert(ro.rf.hunt,'proc');assert.equal(d.by[e.id]??0,0,'crouch first, no hit yet');assert.equal(rp.huntPose(ro).kind,'crouch');assert.equal(s.perks.viewOverride(ro).alpha,1,'crouch is visible');
    tick(rp,.6);assert.equal(rp.huntPose(ro).kind,'leap','leap after the crouch');assert.equal(d.by[e.id]??0,0,'still on the ground');
    tick(rp,.36);assert.equal(s.perks.viewOverride(ro).alpha,0,'vanished in the air');assert(rp.fxList.some(f=>f.key==='dust'),'dust where she took off');assert.equal(d.by[e.id]??0,0,'not yet at the target');
    tick(rp,.12);assert(near(d.by[e.id],atk*.6*1.5*2),'jump 1: both daggers at 150%: '+d.by[e.id]/atk);assert.equal(s.perks.viewOverride(ro).alpha,1,'visible at the jump');
    assert.equal(rp.huntPose(ro),null,'strike pose at the target');
    tick(rp,.4);assert.equal(s.perks.viewOverride(ro).alpha,.35,'shadow');assert.equal(rp.huntPose(ro).kind,'crouch','crouches between jumps');
    tick(rp,.9);assert(near(d.by[e.id],atk*.6*2*(1.5+1.5*.6)),'same target −40%');
    tick(rp,3.6);assert.equal(ro.rf.hunt,null,'5 s');assert(near(d.by[e.id],atk*.6*2*(1.5+1.5*.6*2)),'3 jumps at rank 1');
});
test('night hunt: only the Deploy double hunts too, at its share of her Attack, and returns home',()=>{
    const {s,q,rp,ro}=setup();give(ro,'rogue.hunt');q.tactical=true;q.sendCd=0;tick(rp,1/120);
    assert(q.sendTail(ro.x+300,ro.y));tick(rp,1/120);arrive(s,ro);const dbl=rp.doubles[0];assert(dbl?.deployDouble,'deploy double marked');
    const home={x:dbl.x,y:dbl.y};const e=spawn(s,dbl.x+60,dbl.y+40);ro.rf.huntCd=99;
    tick(rp,1/120);assert(dbl.hunt,'double starts its own hunt');tick(rp,ROGUE_PERKS.hunt.crouch+.05);
    assert(Math.hypot(dbl.x-home.x,dbl.y-home.y)>20,'jumped behind the target');assert(e.hp<e.maxHp,'hit the target');
    tick(rp,ROGUE_PERKS.hunt.time+1);assert(!dbl.hunt,'hunt over');assert(Math.hypot(dbl.x-home.x,dbl.y-home.y)<.01,'back home');
    const swap=rp.spawnDouble(ro,ro.x,ro.y,5,30,false);tick(rp,.2);assert(!swap.hunt&&!swap.deployDouble,'a Swap double never hunts');
});
test('double: deploying the Rogue spawns a shadow beside her Deploy point; it cuts with the sickle and the thread',()=>{
    const {s,q,rp,ro}=setup();give(ro,'rogue.double');q.tactical=true;q.sendCd=0;tick(rp,1/120);
    assert(q.sendTail(ro.x+300,ro.y));assert.equal(ro.mode,'travel');tick(rp,1/120);assert.equal(rp.doubles.length,0,'no shadow before arrival');
    arrive(s,ro);const dbl=rp.doubles[0];assert(dbl&&!dbl.follow,'shadow at the Deploy point');assert(Math.hypot(dbl.x-ro.x,dbl.y-ro.y)<=DEPLOY_SKILLS.rogue.offset+.01,'beside her');assert.equal(dbl.left,Infinity,'lives while she is deployed');assert.equal(dbl.share,40,'card: 40% Attack');
    const e=spawn(s,dbl.x+30,dbl.y),d=dealtBy(s,ro);dbl.dest=null;tick(rp,.5);assert(near(d.by[e.id],rp.attack(ro)*.4),'sickle 40%: '+(d.by[e.id]/rp.attack(ro)));
    ro.x=dbl.x+80;ro.y=dbl.y;const mid=spawn(s,dbl.x+65,dbl.y-1),d2=dealtBy(s,ro);dbl.thread=0;dbl.sickle=9;rp.update(1/120);assert(near(d2.by[mid.id],rp.attack(ro)*.4),'thread');
    leave(s,ro);assert(near(dbl.left,6,.02),'card: stays 6 s after she returns');tick(rp,6.05);assert.equal(rp.doubles.length,0,'gone after 6 s');
});
test('double in Classic: a bite that cuts the Rogue off spawns a shadow beside her Deploy point',()=>{
    const {s,q,rp,ro}=setup();give(ro,'rogue.double');tick(rp,1/120);
    assert(q.splitAt(q.chain.indexOf(ro)));assert.equal(ro.mode,'hold');tick(rp,1/120);arrive(s,ro);
    const dbl=rp.doubles[0];assert(dbl&&!dbl.follow,'shadow at the Deploy point after a classic split');assert.equal(dbl.left,Infinity);
    assert(Math.hypot(dbl.x-ro.x,dbl.y-ro.y)<=DEPLOY_SKILLS.rogue.offset+.01,'beside her');
    const x=dbl.x,y=dbl.y,h=q.leader;h.x+=200;tick(rp,1);assert(near(dbl.x,x)&&near(dbl.y,y),'stays at the point, does not follow the squad');
});
test('double in Classic: cutting the chain also deploys shadows that trail the tail',()=>{
    const {s,q,rp,ro}=setup('mage',['knight','warrior','rogue']);give(ro,'rogue.double');const d=rp.spawnDouble(ro,ro.x,ro.y,6,40,true);
    s.bus.emit('split',{placement:'scatter'});assert(!d.follow,'released');
    const e=rp.spawnDouble(ro,ro.x,ro.y,6,40,true);s.bus.emit('split',{placement:'command'});assert(e.follow,'tactical deploy keeps it in the squad');
});
test('double in Tactical Command: the shadow appears at the point even when no cat is left in the chain',()=>{
    const {s,q,rp,ro}=setup('mage',['rogue']);give(ro,'rogue.double');q.tactical=true;q.sendCd=0;tick(rp,1/120);
    assert(q.sendTail(ro.x+300,ro.y));tick(rp,1/120);arrive(s,ro);const dbl=rp.doubles[0];assert(dbl&&!dbl.follow);assert.equal(q.chain.length,0,'no cats left');
});
test('the shadow is a unit like the mage illusion: rogue sprite, black silhouette, no HP; enemies cannot hurt it',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.double');const d=rp.spawnDouble(ro,ro.x+40,ro.y,6,40,false);
    assert.equal(d.classId,'rogue');assert(d.rogueShadow&&d.id<0);assert.equal(d.hp,undefined,'no HP');assert(!s.squad.aliveUnits().includes(d),'not a squad cat');
    const e=spawn(s,d.x+30,d.y);tick(rp,.1);assert(core.heroAttackArt.get(d),'attack pose when the sickle flies');
});
test('revived cat: 2 s of immortality (HP stays at 1 or more)',()=>{
    const {s,q,units}=setup();const k=units[0];q.damageUnit(k,9999,'direct');assert.equal(k.mode,'down');q.leader.x=k.x;q.leader.y=k.y;q.updateFallen(1/120);
    assert.equal(k.mode,'chain');assert(near(k.reviveGuard,2));k.hurtGrace=0;q.damageUnit(k,9999,'direct');assert.equal(k.hp,1);assert.equal(k.mode,'chain');
    for(let i=0;i<241;i++)q.update(1/120,input());assert.equal(k.reviveGuard,0);k.hurtGrace=0;q.damageUnit(k,9999,'direct');assert.equal(k.mode,'down','mortal again');
});
test('the shadow lives its full time even if the Rogue falls; a second deploy keeps the first shadow; shadows trail the leader path like chain cats',()=>{
    const {s,q,rp,ro}=setup();give(ro,'rogue.double');const a=rp.spawnDouble(ro,ro.x,ro.y,6,40,true),b=rp.spawnDouble(ro,ro.x,ro.y,6,40,true);
    ro.hp=0;ro.mode='down';tick(rp,5.9);assert.equal(rp.doubles.length,2,'both alive, owner down');tick(rp,.2);assert.equal(rp.doubles.length,0,'gone at 6 s');
    const {s:s2,q:q2,rp:rp2,ro:ro2}=setup();give(ro2,'rogue.double');const inp={orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false};
    for(let i=0;i<240;i++)s2.update(1/120,inp);const d=rp2.spawnDouble(ro2,ro2.x,ro2.y,9,40,true);const h=q2.leader;
    for(let i=0;i<120;i++)s2.update(1/120,{...inp,turnAxis:1});            // різкий поворот
    const tail=q2.chain.at(-1),p=rp2.followPoint(0);assert(Math.hypot(d.x-p.x,d.y-p.y)<6,'on the trail slot');
    assert(Math.hypot(p.x-tail.x,p.y-tail.y)<q2.baseSpacing()*1.6,'next to the tail');
});
test('fan of knives: every 11 s 10 knives in a circle, 90% each',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.fan');const a=spawn(s,ro.x+40,ro.y),b=spawn(s,ro.x-40,ro.y),d=dealtBy(s,ro),atk=rp.attack(ro);
    tick(rp,.3);assert(near(d.by[a.id],atk*.9)&&near(d.by[b.id],atk*.9));assert(near(ro.rf.fan,11-.3+1/120,.02));
});
test('bomb: thrown up to 100, explodes after 2.5 s for 200%; hitting it sets it off early; arsenal unlocks after it, one type only',()=>{
    const {s,rp,ro}=setup();assert(!perkPool(ro).some(d=>d.id.startsWith('rogue.arsenal')),'locked');give(ro,'rogue.bomb');
    assert(perkPool(ro).filter(d=>d.id.startsWith('rogue.arsenal')).length===3);give(ro,'rogue.arsenal.frag');assert(!perkPool(ro).some(d=>d.id.startsWith('rogue.arsenal')),'one per run');
    const e=spawn(s,ro.x+90,ro.y),d=dealtBy(s,ro),atk=rp.attack(ro);tick(rp,.6);assert(rp.bombs[0]?.landed,'landed');assert(!d.by[e.id]);
    tick(rp,2.5);assert(near(d.by[e.id],atk*2),String(d.by[e.id]/atk));assert(e.slowMult<=.05,'frag stuns');
    rp.dropBomb(ro,ro.x+14,ro.y);rp.pairSlash(ro,ro.x,ro.y,0,30,0);rp.update(1/120);assert.equal(rp.bombs.length,0,'hit → explodes now');
});
test('surprise, switcheroo, vial; rampage is no longer a rogue card',()=>{
    const {s,q,rp,ro}=setup();assert(!PERK_BY_ID['rogue.rampage'],'rampage moved to the samurai');give(ro,'rogue.surprise');give(ro,'rogue.swap');give(ro,'rogue.vial');s.rng.next=()=>0;
    for(let i=0;i<5;i++)rp.strike(ro,spawn(s,900+i*30,900,1),5);assert.equal(rp.bombs.length,1,'one bomb, cooldown 8 s');
    s.rng.next=()=>.4;assert(!rp.strike(ro,spawn(s,1200,900),1).crit,'no rampage crit bonus');
    s.bus.emit('dash',{});assert.equal(rp.doubles.length,1,'dash → double');assert(!rp.doubles[0].follow);s.bus.emit('dash',{});assert.equal(rp.doubles.length,1,'cooldown 8 s');
    const t=spawn(s,q.leader.x+5,q.leader.y,1);rp.addPoison(ro,t);s.rng.next=()=>0;s.enemies.hurt(t,5,0,0,0,'other');assert.equal(rp.vials.length,1,'vial');
    for(const u of q.aliveUnits())u.skillCd=10;rp.update(1/120);assert.equal(rp.vials.length,0);assert(q.aliveUnits().every(u=>near(u.skillCd,8.8)),'−12%');
});
test('every rogue card has texts and numbers',()=>{
    const ids=Object.keys(PERK_BY_ID).filter(id=>id.startsWith('rogue.'));assert.equal(ids.length,19,'3 styles + 16 buffs (rampage moved to the samurai)');
    for(const id of ids){const d=PERK_BY_ID[id];for(const l of ['en','uk','ru'])assert(d.name[l]&&d.desc[l],id+' '+l);for(const f of ['n','k','r'])if(d.desc.en.includes('{'+f+'}'))assert.equal(d[f]?.length,d.max,id+' '+f);}
});
test('night hunt chains: next jump starts from behind the last target; returns home only when no enemies are left',()=>{
    const {s,rp,ro}=setup();give(ro,'rogue.hunt',5);const e1=spawn(s,ro.x+120,ro.y),e2=spawn(s,ro.x+150,ro.y+120);ro.mode='hold';const home={x:ro.x,y:ro.y};
    tick(rp,1/120+.6+.48);const p1=rp.huntOrigin(ro);assert(ro.rf.hunt.perch&&Math.hypot(p1.x-home.x,p1.y-home.y)>60,'stays behind target 1');
    tick(rp,.4);assert.equal(s.perks.viewOverride(ro).x,p1.x,'drawn at the perch, not at home');
    rp.fxList.length=0;tick(rp,.8+.36);const d=rp.fxList.find(f=>f.key==='dust');assert(d&&Math.hypot(d.x-p1.x,d.y-3-p1.y)<1,'second take-off from the perch');
    tick(rp,.12);assert(Math.hypot(rp.huntOrigin(ro).x-p1.x,rp.huntOrigin(ro).y-p1.y)>20,'now behind another target');
    e1.dead=true;e2.dead=true;s.enemies.list.length=0;s.enemies.rebuildGrid();tick(rp,.4);assert(ro.rf.hunt?.leap?.home,'no enemies: leaps home');
    tick(rp,.5);assert.equal(ro.rf.hunt,null,'back home, hunt over');assert.equal(s.perks.viewOverride(ro),null);
});
test('red X slash: on a kill during Night Hunt and on an Executioner finish, not on an ordinary kill',()=>{
    const {s,rp,ro}=setup();const x1=spawn(s,960,900,100);x1.hp=1;rp.strike(ro,x1,5);assert(x1.dead);assert(!rp.fxList.some(f=>f.key==='xslash'),'ordinary kill: no X');
    give(ro,'rogue.execute');const x2=spawn(s,960,900,100);x2.hp=11;s.rng.next=()=>0;rp.strike(ro,x2,1);assert(x2.dead);assert(rp.fxList.some(f=>f.key==='xslash'),'execute: X');
    rp.fxList.length=0;ro.rf.hunt={left:5,jumps:1,next:9,hits:new Map,age:1,leap:null};s.rng.next=()=>.99;const x3=spawn(s,960,900,100);x3.hp=1;rp.strike(ro,x3,5);assert(rp.fxList.some(f=>f.key==='xslash'),'hunt kill: X');
});
test('wedge and Night Hunt switch off the plain AA animation cycle',()=>{const {s,ro}=setup();assert(!s.perks.suppressBasic(ro));give(ro,'rogue.style.wedge');assert(s.perks.suppressBasic(ro));});
test('deploy skill: the Rogue teleports to her Deploy point; without the card her double has 30% Attack and vanishes when she returns',()=>{
    const {s,q,rp,ro}=setup();q.tactical=true;q.sendCd=0;const x0=ro.x;
    assert(q.sendTail(ro.x+300,ro.y));const g=q.groups.find(g=>g.units.includes(ro)),dest={...g.destination};
    q.updateTravel(g,.06);assert(near(ro.x,x0,1),'blinks after a short vanish');q.updateTravel(g,.07);
    assert(near(ro.x,dest.x)&&near(ro.y,dest.y),'at the Deploy point at once');assert.equal(ro.mode,'hold');
    arrive(s,ro);const dbl=rp.doubles[0];assert(dbl&&!dbl.follow&&dbl.share===30,'base double 30%');
    leave(s,ro);assert.equal(dbl.left,0,'vanishes with her return');tick(rp,1/120);assert.equal(rp.doubles.length,0);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
