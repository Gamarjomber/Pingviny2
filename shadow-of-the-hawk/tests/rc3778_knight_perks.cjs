'use strict';
// Нові бафи паладина (gameplay/knight-perks.js): стилі АА, удар/відплата, щит і захист загону, відкус.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,formationStats,PERK_BY_ID}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='mage',roster=['knight','mage','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    const kn=units.find(u=>u.classId==='knight');
    return {s,q,p:s.perks,k:s.perks.knight,h:q.leader,units,kn};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const run=(s,sec,o)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input(o));};
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const noCrit=s=>{const r=s.rng.next.bind(s.rng);s.rng.next=()=>Math.max(.5,r());};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===u.id){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
const atk=(q,u)=>core.classStats('knight').attack*formationStats(q,u).damage;

test('mighty throw: hammer flies through every enemy on its line (range 200), 50% damage and +10% incoming damage debuff',()=>{
    const {s,q,kn}=setup();give(kn,'knight.style.hammer');noCrit(s);const d=dealtBy(s,kn);
    const list=[60,100,140].map(dx=>spawn(s,kn.x+dx,kn.y));kn.atkCd=0;s.combat.updateUnit(kn,0);
    assert.equal(s.combat.projectiles.at(-1).visual,'hammer');for(let i=0;i<150;i++)s.combat.updateProjectiles?.(1/120)??s.combat.update(1/120);
    assert.equal(list.filter(e=>d.by[e.id]>0).length,3,'pierces all');
    const e=list[0];assert(e.hammerUntil>s.enemies.clock);assert(Math.abs(s.perks.enemyDamageMult(e,{id:'x',classId:'mage'},'melee')-1.1)<1e-9);
});
test('full-force blow: knocks the target far and damages every enemy it crashes into; attack speed −15%',()=>{
    const {s,q,k,kn}=setup();const r0=formationStats(q,kn).rate;give(kn,'knight.style.smash');noCrit(s);
    assert(Math.abs(formationStats(q,kn).rate/r0-1/1.15)<1e-9);
    const t=spawn(s,kn.x+14,kn.y),b=spawn(s,kn.x+90,kn.y+2),x0=t.x;const d=dealtBy(s,kn);
    kn.atkCd=0;s.combat.updateUnit(kn,0);assert(Math.abs(d.by[t.id]-atk(q,kn)*1.5)<1e-6,String(d.by[t.id]));
    for(let i=0;i<70;i++)k.update(1/120);
    assert(t.x-x0>200,'flew '+(t.x-x0));assert(Math.abs(d.by[b.id]-atk(q,kn)*1.5)<1e-6,'crashed into b: '+d.by[b.id]);
});
test('forge: every 5th hit a shockwave (r 25); thorns reflect within 30',()=>{
    const {s,q,k,kn}=setup();give(kn,'knight.forge');noCrit(s);const e=spawn(s,900,900),n=spawn(s,915,900);const d=dealtBy(s,kn);
    for(let i=0;i<4;i++)k.onAAHit(kn,e);assert.equal(d.sum,0);k.onAAHit(kn,e);assert(d.by[n.id]>=atk(q,kn)*.8-1e-6);
    const {s:s2,q:q2,kn:k2}=setup();give(k2,'knight.thorns');const m=spawn(s2,k2.x+25,k2.y);const hp=m.hp;q2.damageUnit(k2,20,'direct');assert(Math.abs(hp-m.hp-3)<1e-6,'15% of 20');
});
test('battering ram: the paladin leader dash and F stun (2 s per target); earthquake ripples from the stunned',()=>{
    const {s,q,k,h}=setup('knight',['mage']);give(h,'knight.ram');give(h,'knight.quake');
    const e=spawn(s,h.x+8,h.y),o=spawn(s,h.x+30,h.y);const d=dealtBy(s,h);h.dashTimeLeft=.2;k.update(1/120);
    assert(e.slowTime>0&&e.slowMult<=.05,'stunned');assert(d.by[o.id]>0,'quake hit the neighbour');
    const t=e.ramReady;h.dashTimeLeft=.2;k.update(1/120);assert.equal(e.ramReady,t,'per-target cooldown');
    const f=spawn(s,h.x+Math.cos(h.heading)*40,h.y+Math.sin(h.heading)*40);s.bus.emit('abilityStart',{classId:'knight'});assert(f.slowMult<=.05,'F stuns in front');
});
test('righteous wrath: ally within 200 falls → +40% damage, +30% attack speed for 6 s',()=>{
    const {s,q,k,kn,units:[,mg]}=setup();give(kn,'knight.wrath');const d0=formationStats(q,kn).damage,r0=formationStats(q,kn).rate;
    q.damageUnit(mg,9999,'direct');assert(kn.wrathLeft>5.9);assert(Math.abs(formationStats(q,kn).damage/d0-1.4)<1e-9);assert(Math.abs(formationStats(q,kn).rate/r0-1.3)<1e-9);
    k.update(6.1);assert.equal(formationStats(q,kn).rate,r0);
});
test('defensive stance: squad nearly stopped → every cat gets a shield of 6% paladin HP, CD 50 s',()=>{
    const {q,k,kn,units}=setup();give(kn,'knight.stance');q.leader.speed=0;k.update(1/120);
    for(const u of [q.leader,...units])assert(Math.abs((u.fieldShield??0)-kn.maxHp*.06)<1e-6);
    for(const u of units)u.fieldShield=0;k.update(1/120);assert.equal(units[1].fieldShield,0,'cooldown');
});
test('shield wall: the paladin takes 5% of damage dealt to anyone in the squad',()=>{
    const {q,kn,units:[,mg]}=setup();give(kn,'knight.wall');const a=mg.hp,b=kn.hp;q.damageUnit(mg,20,'direct');
    assert(Math.abs(a-mg.hp-19)<1e-6,String(a-mg.hp));assert(Math.abs(b-kn.hp-1)<1e-6,String(b-kn.hp));assert.equal(PERK_BY_ID['knight.wall'].max,4);
});
test('bulwark: every 15 s every cat gets a shield of 12% of its own HP for 7 s',()=>{
    const {k,kn,units:[,mg,pr]}=setup();give(kn,'knight.bulwark');for(let i=0;i<Math.round(15.05*120);i++)k.update(1/120);
    assert(Math.abs(mg.fieldShield-mg.maxHp*.12)<1e-6);assert(Math.abs(pr.fieldShield-pr.maxHp*.12)<1e-6);assert(mg.fieldShieldTime>6.9);
});
test('aura of protection: on damage a wave to r 83 (RC37.72: a third of 250) keeps enemies out and kills enemy projectiles for 3 s, CD 40',()=>{
    const {s,q,k,kn}=setup();give(kn,'knight.aura');const e=spawn(s,kn.x+40,kn.y);s.enemies.missiles.push({x:kn.x+30,y:kn.y,vx:-60,vy:0,life:1,damage:5,id:e.id});
    q.damageUnit(kn,5,'direct');assert.equal(k.auras.length,1);for(let i=0;i<60;i++)k.update(1/120);
    assert(Math.hypot(e.x-kn.x,e.y-kn.y)>=83-1,'pushed out: '+Math.hypot(e.x-kn.x,e.y-kn.y));assert.equal(s.enemies.missiles[0].life,0,'projectile blocked');
    kn.hurtGrace=0;q.damageUnit(kn,5,'direct');assert.equal(k.auras.length,1,'cooldown');k.update(3);assert.equal(k.auras.length,0,'3 s');
});
test('hope: when a cat falls, all paladin cooldowns reset (F too), CD 40',()=>{
    const {s,q,k,h,units:[mg]}=setup('knight',['mage']);give(h,'knight.hope');give(h,'knight.aura');k.st(h).auraReady=99;s.warrior.abilityCooldownLeft=20;h.palReady=99;
    q.damageUnit(mg,9999,'direct');assert.equal(s.warrior.abilityCooldownLeft,0);assert.equal(k.st(h).auraReady,0);assert.equal(h.palReady,0);
});
test('I will protect: deployed paladin teleports to a deployed ally under 50%, blocks the next hit for both, +10% attack speed',()=>{
    const {s,q,k,kn,units:[,mg]}=setup();give(kn,'knight.protect');kn.mode='hold';mg.mode='hold';mg.x=kn.x+200;
    const r0=formationStats(q,mg).rate;mg.hp=mg.maxHp*.4;k.update(1/120);
    assert(Math.hypot(kn.x-mg.x,kn.y-mg.y)<15,'teleported');assert(Math.abs(formationStats(q,mg).rate/r0-1.1)<1e-9);
    const hp=mg.hp;q.damageUnit(mg,10,'direct');assert.equal(mg.hp,hp,'blocked');mg.hurtGrace=0;q.damageUnit(mg,10,'direct');assert(mg.hp<hp,'only once');
});
test('heavy hand: an ability stuns its target, once per 6 s',()=>{
    const {s,k,kn}=setup();give(kn,'knight.heavy');give(kn,'knight.forge');const e=spawn(s,900,900),f=spawn(s,960,900);
    for(let i=0;i<5;i++)k.onAAHit(kn,e);assert(e.slowMult<=.05,'stunned');for(let i=0;i<5;i++)k.onAAHit(kn,f);assert(!(f.slowMult<=.05),'cooldown');
});
test('shield and sword: a vanishing squad shield explodes for 100%, 30 s per cat',()=>{
    const {s,q,k,kn,units:[,mg]}=setup();give(kn,'knight.shieldsword');noCrit(s);const e=spawn(s,mg.x+20,mg.y);const d=dealtBy(s,kn);
    mg.fieldShield=10;mg.fieldShieldTime=5;k.update(1/120);q.damageUnit(mg,15,'direct');k.update(1/120);
    assert(Math.abs(d.by[e.id]-atk(q,kn))<1e-6,String(d.by[e.id]));
    mg.fieldShield=10;k.update(1/120);mg.fieldShield=0;k.update(1/120);assert(Math.abs(d.by[e.id]-atk(q,kn))<1e-6,'cooldown');
});
test('consecrated weapon: all paladin damage +30%',()=>{
    const {q,kn}=setup();const d0=formationStats(q,kn).damage;give(kn,'knight.holy');assert(Math.abs(formationStats(q,kn).damage/d0-1.3)<1e-9);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
