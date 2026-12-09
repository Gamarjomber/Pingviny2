'use strict';
// Кільце паладина, рівні котів і картки бафів (маг, лицар, інші класи).
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en,perkState,perkPool,perkApply,perkMakeOffer,PERK_BY_ID,formationStats}=require(process.argv[2]);const rows=[];
// Тест рахує точну шкоду: випадковий щит паладина (пасивка, 5%) тут вимкнено — його перевіряє rc3775_passives.
{const p=Object.getPrototypeOf(new Fn({...en},{width:200,height:200,solids:[],spawn:{x:100,y:100,heading:0}},1).passives),inc=p.incoming;p.incoming=function(u,d,x,y){const k=this.of;this.of=c=>c==='knight'?[]:k.call(this,c);try{return inc.call(this,u,d,x,y);}finally{this.of=k;}};}

function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='knight',roster=['knight','mage','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';q.leader.atkCd=0;const units=roster.map(c=>q.addUnit(c));
    return {s,q,m:s.mastery,p:s.perks,units,k:s.combat.skills};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const run=(s,sec,o)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input(o));};
const give=(u,id,n=1)=>{u.perk??={level:1,style:null,ranks:{},banished:[],pity:0,offer:null};for(let i=0;i<n;i++){u.perk.offer=[id];assert(u.perk.offer.includes(id));u.perk.ranks[id]=(u.perk.ranks[id]??0)+1;if(id.includes('.style.'))u.perk.style=id.split('.').pop();}};
function closeRing(s,q){run(s,.3);const h=q.leader,tip=q.chain.at(-1);tip.x=h.x+Math.cos(h.heading)*12;tip.y=h.y+Math.sin(h.heading)*12;tip.unsettled=false;run(s,1/120);}

test('ring: knight leader closes the loop → polygon, shield 50%, damage ×1.15, leader stops',()=>{const {s,q}=setup('knight',['knight','mage','priest','archer']);closeRing(s,q);const g=q.groups.find(g=>g.ring);assert(g);assert.equal(g.units.length,4);assert.equal(g.slots.length,5);assert.equal(q.chain.length,0);assert(g.units.every(u=>u.mode==='ring'));assert.equal(Math.round(q.leader.fieldShield),q.leader.maxHp/2);assert(Math.abs(q.modifiers.get('damage')-1.15)<1e-9);run(s,1);assert.equal(q.leader.speed,0);const s0=g.slots[g.leaderSlot],r=Math.hypot(s0.x,s0.y);assert(Math.abs(Math.hypot(q.leader.x-g.cx,q.leader.y-g.cy)-r)<3,'knight stands on its vertex, not in the centre');});
test('ring: dash before 0.5 s keeps it, after breaks it; cats return to the tail',()=>{
    const {s,q}=setup('knight',['knight','mage','priest']);closeRing(s,q);
    run(s,.2,{dash:true});assert(q.groups.find(g=>g.ring));run(s,.4);run(s,1/120,{dash:true});
    assert(!q.groups.find(g=>g.ring));assert.equal(q.modifiers.get('damage'),1);run(s,3);assert.equal(q.chain.length,3);
});
test('ring: cooldown — second touch bites like before; non-knight leader never rings',()=>{
    const {s,q}=setup('knight',['knight','mage','priest','archer']);closeRing(s,q);run(s,10.5);run(s,3);
    assert(q.ringCooldownLeft>70);const before=q.chain.length;closeRing(s,q);assert(!q.groups.find(g=>g.ring));
    const w=setup('warrior',['knight','mage','priest']);closeRing(w.s,w.q);assert(!w.q.groups.find(g=>g.ring));
});
test('level-up: full XP bar → pending; choose a cat → 3 cards of its own class (every class has a full pool now)',()=>{const {m,units:[kn,mg,pr]}=setup('knight',['knight','mage','bard']);m.enabled=true;m.earn(m.cap);assert(m.pending);assert(m.select(mg));assert.equal(mg.perk.offer.length,3);assert(mg.perk.offer.every(id=>id.startsWith('mage.')));assert(m.select(pr));assert.equal(pr.perk.offer.length,3);assert(pr.perk.offer.every(id=>id.startsWith('bard.')),String(pr.perk.offer));const xp=m.xp;assert(m.choose(pr,pr.perk.offer[0]));assert.equal(pr.perk.level,2);assert.equal(m.xp,xp-26);assert(m.pending,'menu stays open');assert(m.close());});
test('no class has key cards now: levels 4 and 8 offer regular cards',()=>{const {m,units:[kn]}=setup();m.enabled=true;m.xp=1e6;assert(m.open());m.select(kn);for(let lv=1;lv<9;lv++){assert.equal(kn.perk.offer.filter(id=>id.includes('.key.')).length,0,'level '+(lv+1));if(!kn.perk.offer.length)break;assert(m.choose(kn,kn.perk.offer[0]));}});
test('style lifecycle: picking a style removes other styles; the same style card ranks it up to 5',()=>{
    const {m,units:[,mg]}=setup();perkState(mg);
    assert.deepEqual(perkPool(mg).filter(d=>d.kind==='style').map(d=>d.id).sort(),['mage.style.flame','mage.style.orbs','mage.style.pillar']);
    perkApply(mg,'mage.style.pillar');
    assert.deepEqual(perkPool(mg).filter(d=>d.kind==='style').map(d=>d.id),['mage.style.pillar']);
    for(let i=0;i<4;i++)perkApply(mg,'mage.style.pillar');assert.equal(mg.perk.ranks['mage.style.pillar'],5);assert(!perkPool(mg).some(d=>d.kind==='style'));
    assert(!perkPool(mg).some(d=>d.kind==='key'),'mage has no key cards');
});
test('style pity grows when no style card is offered; ranks stop at max',()=>{
    const {m,units:[,mg]}=setup();m.enabled=true;perkState(mg);let grew=false;
    for(let i=0;i<12;i++){const before=mg.perk.pity;perkMakeOffer(mg,m.rng);if(mg.perk.pity>before)grew=true;if(mg.perk.offer.some(id=>PERK_BY_ID[id].kind==='style'))break;}
    assert(grew||mg.perk.offer.some(id=>PERK_BY_ID[id].kind==='style'));
    for(let i=0;i<5;i++)perkApply(mg,'mage.hellmark');assert(!perkPool(mg).some(d=>d.id==='mage.hellmark'));
});
test('reroll/banish only in safe zones (or debug anywhere); later keeps the level',()=>{const {m,units:[,mg]}=setup();m.enabled=true;m.earn(m.cap);m.select(mg);assert(!m.canReroll());assert(!m.reroll(mg));m.freeAnywhere=true;const id=mg.perk.offer[0];assert(m.banish(mg,id));assert(mg.perk.banished.includes(id));assert(!mg.perk.offer.includes(id));assert(m.reroll(mg));const offer=mg.perk.offer.slice(),xp=m.xp;assert(m.close());assert.equal(m.pending,null);assert.equal(m.xp,xp);assert(m.open());m.select(mg);assert.deepEqual(mg.perk.offer,offer);});
test('hellmark: burning enemies take more damage from every cat',()=>{
    const {s,p,units:[,mg]}=setup();const e=s.enemies.spawn('wolf',560,500);e.hp=e.maxHp=1000;
    const base=p.enemyDamageMult(e,{id:'leader',classId:'knight'},'melee');assert.equal(base,1);
    give(mg,'mage.hellmark',3);s.enemies.burn(e);assert(Math.abs(p.enemyDamageMult(e,{id:'leader',classId:'knight'},'melee')-1.12)<1e-9);
});
test('old knight cards are gone; the new paladin pool is the spec list',()=>{
    const ids=Object.keys(PERK_BY_ID).filter(id=>id.startsWith('knight.')).sort();
    assert.deepEqual(ids,['knight.aura','knight.bulwark','knight.forge','knight.heavy','knight.holy','knight.hope','knight.protect','knight.quake','knight.ram','knight.shieldsword','knight.stance','knight.style.hammer','knight.style.smash','knight.thorns','knight.wall','knight.wrath']);
});
test('generic +5% damage',()=>{
    const {q,units:[,,pr]}=setup();const d0=formationStats(q,pr).damage;give(pr,'generic.damage');assert(Math.abs(formationStats(q,pr).damage/d0-1.05)<1e-9);
});
test('manual open without enough EXP shows the price, nothing can be bought',()=>{const {m,units:[,mg]}=setup();m.enabled=true;m.earn(10);assert(m.open());m.select(mg);assert(!m.affordable(mg));assert(!m.choose(mg,mg.perk.offer[0]));assert.equal(mg.perk.level,1);});
test('detached cat returns after the timer: teleport or running back',()=>{for(const walk of [0,1]){const {s,q}=setup('knight',['knight','mage','priest','archer']);q.cfg.holdDuration=5;q.cfg.holdReturnWalk=walk;run(s,.5);assert(q.splitAt(2));const n=q.chain.length;run(s,5.2);run(s,6);assert.equal(q.chain.length+q.groups.reduce((a,g)=>a+g.units.length,0),4);assert(q.chain.length>n,'walk='+walk);}});
test('dev lab: free levels skip EXP, reset level keeps cards, reset perks clears them',()=>{const {m,units:[,mg]}=setup();m.enabled=true;assert.equal(m.xp,0);
    assert(m.grantFreeLevels([mg],3));assert(m.open());m.select(mg);assert(m.affordable(mg),'free');
    for(let i=0;i<3;i++){const id=mg.perk.offer[0];assert(m.choose(mg,id),'pick '+i);}
    assert.equal(mg.perk.level,4);assert.equal(mg.perk.free,0);assert.equal(m.xp,0);assert(!m.affordable(mg),'no more free');
    const cards=Object.keys(mg.perk.ranks).length;assert(cards>0);
    m.resetLevels([mg]);assert.equal(mg.perk.level,1);assert.equal(Object.keys(mg.perk.ranks).length,cards,'cards kept');assert.equal(m.spent,0);
    mg.mf={phoenix:true};m.resetPerks([mg]);assert.equal(Object.keys(mg.perk.ranks).length,0);assert.equal(mg.perk.style,null);assert.equal(mg.mf,undefined);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(rows.filter(r=>!r.pass));if(rows.some(r=>!r.pass))process.exitCode=1;
