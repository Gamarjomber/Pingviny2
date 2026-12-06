'use strict';
// Deploy-скіли (gameplay/deploy-skills.js): «Позиція», Вогнище, Ковадло, Коло іайдо, Світлова мережа, Приціл; Формація = Deploy.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,DEPLOY_SKILLS,isDeployed,deployStacks}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(roster=['mage','knight','swordsman','priest','gunner']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId='rogue';q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    s.rng.next=()=>.99;
    const by=c=>units.find(u=>u.classId===c);
    return {s,q,d:s.perks.deploy,units,by};
}
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const place=(u,x,y)=>{u.mode='hold';u.deployArrived=true;u.x=x;u.y=y;};
const tick=(s,d,sec)=>{for(let i=0;i<Math.round(sec*120);i++){s.enemies.clock+=1/120;d.update(1/120);}};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
test('position: a stack per second on the Deploy point, up to 5; gone on return; not before arrival',()=>{
    const {s,d,by}=setup();const m=by('mage');m.mode='hold';m.x=2000;m.y=2000;tick(s,d,2);assert.equal(deployStacks(m),0,'walking to the point');
    m.deployArrived=true;tick(s,d,2.01);assert.equal(deployStacks(m),2);tick(s,d,10);assert.equal(deployStacks(m),5,'max 5');
    m.mode='chain';tick(s,d,1/120);assert.equal(deployStacks(m),0);assert(!m.deployArrived);
});
test('paladin formation counts as Deploy',()=>{
    const {q,by}=setup();const k=by('knight');k.mode='ring';k.inRing=true;assert(isDeployed(k));k.inRing=false;assert(!isDeployed(k));
});
test('mage bonfire: grows with stacks, burns, explodes when the mage leaves; projectiles through it become incendiary',()=>{
    const {s,d,by}=setup();const m=by('mage');place(m,2000,2000);const e=spawn(s,2020,2000),dd=dealtBy(s,m);
    tick(s,d,1.01);const b=d.bonfires[0];assert(b&&near(b.r,DEPLOY_SKILLS.mage.radius+DEPLOY_SKILLS.mage.perStack));assert(dd.by[e.id]>0,'burns');assert((e.burnUntil??0)>s.enemies.clock,'ignited');
    const p={x:2050,y:2000,sourceUnit:by('gunner')};d.infuse(p,1950,2000);assert(p.bonfire,'bullet through the fire');
    const before=dd.by[e.id];m.mode='chain';tick(s,d,1/120);assert(dd.by[e.id]>before+s.perks.aa(m)*.9,'explodes');assert.equal(d.bonfires.length,0);
});
test('paladin anvil: taunts nearby enemies, marked enemies take +15%; 10 hits on him slam the ground and stun',()=>{
    const {s,d,by}=setup();const k=by('knight');place(k,2000,2000);const e=spawn(s,2040,2000);
    tick(s,d,1/120);assert.equal(e.targetUnitId,k.id,'taunted');assert(near(d.enemyDamageMult(e,{id:'leader'}),1.15));
    for(let i=0;i<10;i++)d.afterDamaged(k);assert.equal(d.slams.length,1,'slam');
});
test('samurai circle: an enemy entering the circle is cut once; focus builds twice as fast with the circle empty',()=>{
    const {s,d,by}=setup();const sw=by('swordsman');place(sw,2000,2000);tick(s,d,1/120);assert(sw.ds.calm,'empty circle');
    const e=spawn(s,2030,2000),dd=dealtBy(s,sw);tick(s,d,1/120);const once=dd.by[e.id];assert(near(once,s.perks.samurai.attack(sw)*1.2*s.squad.modifiers.get('damage'),1e-3),'120%: '+once);
    tick(s,d,.5);assert.equal(dd.by[e.id],once,'only once');
});
test('priest net: beams to other deployed cats heal them and hit enemies crossing the beam',()=>{
    const {s,d,by}=setup();const p=by('priest'),g=by('gunner');place(p,2000,2000);place(g,2150,2000);g.hp=g.maxHp*.5;const e=spawn(s,2075,2002),dd=dealtBy(s,p);
    tick(s,d,1/120);assert.equal(d.links.length,1);assert(g.hp>g.maxHp*.5,'healed');assert(dd.by[e.id]>0,'beam hits');assert(e.villain,'Villain');
});
test('musketeer aim: +8% damage and +10 range per stack; at max marks the strongest enemy for every deployed cat',()=>{
    const {s,d,by}=setup();const g=by('gunner'),m=by('mage');place(g,2000,2000);place(m,1900,2000);const gp=s.perks.gunner,r0=gp.range(g);
    const weak=spawn(s,2060,2000,100),strong=spawn(s,2080,2000,9000);tick(s,d,5.01);
    assert(near(gp.range(g),r0+50),'range');assert.equal(g.ds.focus,strong);assert(near(d.enemyDamageMult(strong,{id:m.id}),1.2),'mark for a deployed cat');
    assert(near(d.enemyDamageMult(weak,{id:m.id}),1));s.perks.stun(weak,1);assert(near(d.enemyDamageMult(weak,{id:g.id}),1.4),'controlled target');
});
test('rogue: a shadow double appears next to the Deploy point and lasts exactly while she stays deployed',()=>{
    const {s,d}=setup(['rogue','mage']);const r=s.squad.chain.find(u=>u.classId==='rogue');r.heading=0;place(r,2000,2000);const rp=s.perks.rogue;
    for(let i=0;i<120;i++){s.enemies.clock+=1/120;rp.updateDoubles(1/120);d.update(1/120);}
    assert.equal(rp.doubles.length,1,'double spawned');const dbl=rp.doubles[0];assert(!dbl.follow,'stays at the point');
    assert(near(Math.hypot(dbl.x-2000,dbl.y-2000),DEPLOY_SKILLS.rogue.offset,1e-3),'beside the point');assert(dbl.age>.9&&Number.isFinite(dbl.age),'finite age for the fade-in');
    r.mode='chain';d.update(1/120);rp.updateDoubles(1/120);assert.equal(rp.doubles.length,0,'gone on return');
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
