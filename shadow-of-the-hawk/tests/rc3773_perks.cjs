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
test('level-up: full XP bar → pending; choose a cat → 3 cards (mage/knight), 1 card for other classes',()=>{const {m,units:[kn,mg,pr]}=setup();m.enabled=true;m.earn(m.cap);assert(m.pending);assert(m.select(mg));assert.equal(mg.perk.offer.length,3);assert(mg.perk.offer.every(id=>id.startsWith('mage.')));assert(m.select(pr));assert.deepEqual(pr.perk.offer,['generic.damage']);const xp=m.xp;assert(m.choose(pr,'generic.damage'));assert.equal(pr.perk.level,2);assert.equal(m.xp,xp-30);assert(m.pending,'menu stays open');assert(m.close());});
test('levels 4 and 8 always offer one key card; other levels never do',()=>{const {m,units:[,mg]}=setup();m.enabled=true;m.xp=1e6;assert(m.open());m.select(mg);for(let lv=1;lv<9;lv++){const keys=mg.perk.offer.filter(id=>id.includes('.key.')).length;assert.equal(keys,[4,8].includes(lv+1)?1:0,'level '+(lv+1));assert(m.choose(mg,mg.perk.offer[0]));}});
test('style lifecycle: picking a style removes style cards and standard AA cards, adds style AA cards',()=>{
    const {m,units:[,mg]}=setup();perkState(mg);
    assert(perkPool(mg).some(d=>d.id==='mage.aa.split'));assert(perkPool(mg).some(d=>d.kind==='style'));
    perkApply(mg,'mage.style.pillar');
    assert(!perkPool(mg).some(d=>d.kind==='style'));assert(!perkPool(mg).some(d=>d.id==='mage.aa.split'));assert(perkPool(mg).some(d=>d.id==='mage.aa.echo'));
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
    give(mg,'mage.hellmark',3);s.enemies.burn(e);assert(Math.abs(p.enemyDamageMult(e,{id:'leader',classId:'knight'},'melee')-1.16)<1e-9);
});
test('black flame: burning never ends; friends to hell doubles duration',()=>{
    const {s,p,units:[,mg]}=setup();give(mg,'mage.key.hell');assert.equal(p.burnDuration(),4);give(mg,'mage.key.black');assert.equal(p.burnDuration(),Infinity);
    const e=s.enemies.spawn('wolf',560,500);s.enemies.burn(e);assert.equal(e.burnUntil,Infinity);
});
test('pillar of fire hits several enemies after the telegraph',()=>{
    const {s,q,units:[,mg]}=setup();give(mg,'mage.style.pillar');mg.x=500;mg.y=520;
    const list=[0,1,2,3].map(i=>{const e=s.enemies.spawn('wolf',600+i*6,520);e.hp=e.maxHp=500;return e;});s.enemies.rebuildGrid();
    mg.atkCd=0;s.combat.updateUnit(mg,0);assert.equal(s.perks.pillars.length,1);s.perks.update(.6);
    assert(list.filter(e=>e.hp<500).length>=3);
});
test('ember crown: embers damage enemies touching them; no basic attack',()=>{
    const {s,p,units:[,mg]}=setup();give(mg,'mage.style.corona');assert(p.suppressBasic(mg));
    const e=s.enemies.spawn('wolf',mg.x+22,mg.y);e.hp=e.maxHp=500;s.enemies.rebuildGrid();mg.coronaAngle=0;mg.coronaTick=0;p.updateCorona(.01);assert(e.hp<500);
});
test('shield ram: cone hits several enemies and shields tail neighbours',()=>{
    const {s,q,units:[kn]}=setup();give(kn,'knight.style.ram');q.chain.forEach((u,i)=>{u.x=500-10*i;u.y=500;});
    const list=[-.3,0,.3].map(a=>{const e=s.enemies.spawn('wolf',kn.x+18*Math.cos(a),kn.y+18*Math.sin(a));e.hp=e.maxHp=500;return e;});s.enemies.rebuildGrid();
    kn.atkCd=0;s.combat.updateUnit(kn,0);assert(list.filter(e=>e.hp<500).length>=2);assert((q.chain[1].fieldShield??0)>0);
});
test('retaliation: knight strikes the attacker; thorns reflect',()=>{
    const {s,q,p,units:[kn]}=setup();give(kn,'knight.style.retaliate');give(kn,'knight.thorns');
    const e=s.enemies.spawn('wolf',kn.x+8,kn.y);e.hp=e.maxHp=500;s.enemies.rebuildGrid();
    q.damageUnit(kn,10,'contact',e.x,e.y);assert(e.hp<500);
});
test('guardian oath: knight bodyguard takes a share of leader damage',()=>{
    const {s,q,p,units:[kn]}=setup('mage',['knight','mage']);assert.equal(q.chain[0],kn);assert.equal(p.guardShare(kn),0);
    give(kn,'knight.oath',5);assert.equal(p.guardShare(kn),.45);const hp=kn.hp;q.damageLeader(20,q.leader.x+5,q.leader.y);assert(kn.hp<hp);
});
test('glass cannon: −40% max HP, +30% incoming; plate: −30% incoming; generic +5% damage',()=>{
    const {s,q,p,units:[kn,mg,pr]}=setup();const hp=mg.maxHp;perkApply(mg,'mage.key.glass');assert.equal(mg.maxHp,Math.round(hp*.6));
    assert.equal(p.incoming(mg,10,NaN,NaN,'x'),13);give(kn,'knight.key.plate');assert.equal(p.incoming(kn,10,NaN,NaN,'x'),7);
    const d0=formationStats(q,pr).damage;give(pr,'generic.damage');assert(Math.abs(formationStats(q,pr).damage/d0-1.05)<1e-9);
});
test('paladin F: battle cry raises squad damage, crown lengthens F and its cooldown',()=>{
    const {s,q,p}=setup('knight');give(q.leader,'knight.warcry',5);give(q.leader,'knight.crown');
    assert.equal(p.fTeamDamage(1.25),1.5);assert.equal(p.fDuration(6),6*1.6+5);assert.equal(p.fCooldownMult(),1.6);
});
test('round shield halves damage in the first 5 s of the ring',()=>{
    const {s,q,p,units:[kn]}=setup('knight',['knight','mage','priest']);give(kn,'knight.roundshield');closeRing(s,q);
    const g=q.ringGroup();assert(g);assert.equal(p.incoming(g.units[1],10,NaN,NaN,'x'),5);
});
test('manual open without enough EXP shows the price, nothing can be bought',()=>{const {m,units:[,mg]}=setup();m.enabled=true;m.earn(10);assert(m.open());m.select(mg);assert(!m.affordable(mg));assert(!m.choose(mg,mg.perk.offer[0]));assert.equal(mg.perk.level,1);});
test('detached cat returns after the timer: teleport or running back',()=>{for(const walk of [0,1]){const {s,q}=setup('knight',['knight','mage','priest','archer']);q.cfg.holdDuration=5;q.cfg.holdReturnWalk=walk;run(s,.5);assert(q.splitAt(2));const n=q.chain.length;run(s,5.2);run(s,6);assert.equal(q.chain.length+q.groups.reduce((a,g)=>a+g.units.length,0),4);assert(q.chain.length>n,'walk='+walk);}});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(rows.filter(r=>!r.pass));if(rows.some(r=>!r.pass))process.exitCode=1;
