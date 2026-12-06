'use strict';
// Бафи жриці (gameplay/priest-perks.js): стилі АА, Сила світла, вир, «Назад!», порятунок, хвилі, Відплата, Злодій,
// Благословенна земля, Надхнення, Полегшення, «Зачарування» (вимкнене до появи артефактів).
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,perkPool,formationStats,PRIEST_PERKS,classStats}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='knight',roster=['priest','warrior','mage']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    const pr=units.find(u=>u.classId==='priest')??(cls==='priest'?q.leader:null);
    s.rng.next=()=>.99;                                   // без критів
    return {s,q,p:s.perks,pp:s.perks.priest,pr,units};
}
const spawn=(s,x,y,hp=5000,def='wolf')=>{const e=s.enemies.spawn(def,x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtTo=(s)=>{const by={};s.bus.on('damage',e=>{if(e.kind==='enemy')by[e.enemyId]=(by[e.enemyId]??0)+e.amount;});return by;};
const tick=(pp,sec)=>{for(let i=0;i<Math.round(sec*120);i++){pp.enemies.clock+=1/120;pp.update(1/120);}};
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;

test('pool: priest gets her own cards; Enchantment is hidden until artifacts exist; standard AA is the heal',()=>{
    const {pr,pp,s}=setup();const ids=perkPool(pr).map(d=>d.id);
    assert(ids.includes('priest.power')&&ids.includes('priest.style.censer'));assert(!ids.includes('priest.charm'),'disabled card');assert(!ids.includes('generic.damage'),'full class');
    assert.equal(pp.basicAttack(pr,{interval:1.5},formationStats(s.squad,pr)),false,'touch → combat-system heal');
});
test('censer: smoke on the enemy deals {k}% Attack every 0.75 s for {n} s and heals allies inside for half',()=>{
    const {s,pp,pr,units}=setup();give(pr,'priest.style.censer',2);const e=spawn(s,pr.x+60,pr.y),by=dealtTo(s);
    aa(s,pr);assert.equal(pp.clouds.length,1);const k=pp.clouds[0];assert(near(k.left,2));
    const ally=units.find(u=>u.classId==='warrior');Object.assign(ally,{x:k.x,y:k.y});ally.hp=10;
    tick(pp,.01);assert(near(by[e.id],pp.attack(pr)*.6),'tick 1: 60%: '+by[e.id]);assert(near(ally.hp,10+pp.attack(pr)*.6*.5*core.classStats('priest').healing/100),'heal half');
    tick(pp,2.1);assert.equal(pp.clouds.length,0,'2 s');assert(near(by[e.id],pp.attack(pr)*.6*3),'ticks at 0, .75, 1.5');
});
test('sacrifice: pays {n}% max HP and adds it to 100% Attack; never below 1 HP',()=>{
    const {s,pp,pr}=setup();give(pr,'priest.style.sacrifice',5);const e=spawn(s,pr.x+60,pr.y),by=dealtTo(s);
    const hp=pr.hp,cost=pr.maxHp*.15;aa(s,pr);assert(near(pr.hp,hp-cost));assert(near(by[e.id],pp.attack(pr)+cost),'damage '+by[e.id]);
    pr.hp=2;const before=by[e.id];aa(s,pr);assert.equal(pr.hp,2,'not enough HP: no cost');assert(near(by[e.id]-before,pp.attack(pr)));
});
test('blind: after 0.5 s a flash deals {n}% and stuns {k} s; the same enemy is not stunned again within 3 s',()=>{
    const {s,pp,pr}=setup();give(pr,'priest.style.blind',3);const e=spawn(s,pr.x+60,pr.y),by=dealtTo(s);
    aa(s,pr);tick(pp,.4);assert.equal(by[e.id]??0,0,'delay');tick(pp,.15);assert(near(by[e.id],pp.attack(pr)),'100%');assert(e.slowMult<=.05,'stunned');
    const ready=e.blindReady;aa(s,pr);tick(pp,.55);assert.equal(e.blindReady,ready,'no second stun inside 3 s');
});
test('power of light: healed HP fills the meter; when full the cast fires a 500% beam through enemies on the line',()=>{
    const {s,q,pp,pr,units}=setup();give(pr,'priest.power');const a=spawn(s,pr.x+60,pr.y),b=spawn(s,pr.x+120,pr.y),off=spawn(s,pr.x+60,pr.y+80),by=dealtTo(s);
    const w=units.find(u=>u.classId==='warrior');w.hp=1;w.maxHp=1000;q.healUnit(w,180,pr);assert.equal(by[a.id]??0,0,'180 × healing 150% < 300');
    q.healUnit(w,60,pr);assert(near(by[a.id],pp.attack(pr)*5)&&near(by[b.id],pp.attack(pr)*5),'both on the line');assert.equal(by[off.id]??0,0,'off the line');
    assert.equal(pr.pf.power,0,'meter resets');
});
test('paths of light: every {n} s a vortex 100–300 away slows and pulls enemies inside its radius to the centre',()=>{
    const {s,pp,pr}=setup();give(pr,'priest.paths',5);const e1=spawn(s,pr.x+200,pr.y),e2=spawn(s,pr.x+225,pr.y),close=spawn(s,pr.x+40,pr.y);
    tick(pp,6.99);assert.equal(pp.vortices.length,0,'first one after a full interval');tick(pp,.02);assert.equal(pp.vortices.length,1);const v=pp.vortices[0];assert(Math.hypot(v.x-pr.x,v.y-pr.y)>=100,'not closer than 100');
    const d0=Math.hypot(e2.x-v.x,e2.y-v.y);tick(pp,.5);assert(Math.hypot(e2.x-v.x,e2.y-v.y)<d0,'pulled');assert(e2.slowMult<1,'slowed');
    tick(pp,7.1);assert(pp.vortices.length>=1,'next one after 7 s');
});
test('“Back!”: arriving in Deployment knocks enemies back, stuns {n} s and marks them as Villain',()=>{
    const {s,p,pp,pr}=setup();give(pr,'priest.back',2);const e=spawn(s,pr.x+20,pr.y),far=spawn(s,pr.x+200,pr.y);
    tick(pp,.01);assert.equal(e.villain??null,null,'in the squad: nothing');p.mage.detach(pr);tick(pp,.01);
    assert(e.villain,'marked');assert(e.slowMult<=.05,'stunned');assert(e.kx>0,'pushed away');assert(!far.villain,'outside the radius');
});
test('divine rescue: a deployed cat that would fall gets 10% HP and rejoins the chain; cooldown per cat',()=>{
    const {s,q,p,pr,units}=setup();give(pr,'priest.rescue');const w=units.find(u=>u.classId==='warrior');p.mage.detach(w);
    q.damageUnit(w,9999,'direct');assert.equal(w.mode,'chain','back in the chain');assert(near(w.hp,Math.max(1,w.maxHp*.1)));assert(q.chain.includes(w));assert(!q.fallen.includes(w));
    w.reviveGuard=0;w.hurtGrace=0;p.mage.detach(w);q.damageUnit(w,9999,'direct');assert.equal(w.mode,'down','cooldown: falls');
    const m=units.find(u=>u.classId==='mage');m.hurtGrace=0;q.damageUnit(m,9999,'direct');assert.equal(m.mode,'down','in the chain: no rescue');
});
test('dire straits: under 50% HP she sends one wave per squad member under 50%; waves pierce for {n}%; CD 30 s',()=>{
    const {s,pp,pr,units}=setup();give(pr,'priest.dire');const e=spawn(s,pr.x+60,pr.y),by=dealtTo(s);
    units.find(u=>u.classId==='warrior').hp=1;pr.hp=pr.maxHp*.4;tick(pp,.01);assert.equal(pp.waves.length,2,'priest + warrior');
    tick(pp,1);assert(by[e.id]>=pp.attack(pr)-1e-6,'hit');tick(pp,5);assert.equal(pp.waves.length,0,'no new waves inside the cooldown');
});
test('retribution: every {n} s a sky beam on the enemy with the highest max HP: {k}% Attack in radius 40',()=>{
    const {s,pp,pr}=setup();give(pr,'priest.retribution');const small=spawn(s,pr.x+60,pr.y,300),big=spawn(s,pr.x+200,pr.y,9000),by=dealtTo(s);
    tick(pp,15.01);assert.equal(pp.strikes[0].target,big);tick(pp,.7);assert(near(by[big.id],pp.attack(pr)*2.5),'250%');assert.equal(by[small.id]??0,0,'outside radius 40');
});
test('villain: eradicate marks on her damage once per {n} s; ability/buff damage on the mark adds 100% of the initiator Attack, AA does not',()=>{
    const {s,p,pp,pr,units}=setup();give(pr,'priest.eradicate');give(pr,'priest.style.sacrifice');const e=spawn(s,pr.x+60,pr.y,90000),by=dealtTo(s);
    aa(s,pr);assert(e.villain,'marked by AA');const w=units.find(u=>u.classId==='warrior');
    const before=by[e.id];s.enemies.hurt(e,5,w.x,w.y,0,'melee',{id:w.id,classId:'warrior',x:w.x,y:w.y});assert(e.villain,'AA keeps the mark');assert(near(by[e.id]-before,5));
    const b2=by[e.id];s.enemies.hurt(e,5,w.x,w.y,0,'classSkill',{id:w.id,classId:'warrior',x:w.x,y:w.y});
    assert(!e.villain,'popped');assert(near(by[e.id]-b2,5+classStats('warrior').attack*formationStats(s.squad,w).damage),'bonus '+(by[e.id]-b2));
    aa(s,pr);assert(!e.villain,'once per 6 s');
});
test('blessed ground: every 12 s a lit circle within 500; allies inside heal {n} HP/s and get +15 Attack',()=>{
    const {s,q,pp,pr,units}=setup();give(pr,'priest.blessed');tick(pp,12.01);assert.equal(pp.lands.length,1);const l=pp.lands[0];assert(Math.hypot(l.x-pr.x,l.y-pr.y)<=500);
    const w=units.find(u=>u.classId==='warrior'),d0=formationStats(q,w).damage;Object.assign(w,{x:l.x,y:l.y});w.hp=10;tick(pp,1.01);
    assert(w.hp>=10+5-1e-6,'heals 5/s: '+w.hp);assert.equal(w.priestAtk,15);assert(formationStats(q,w).damage>d0,'damage up');
});
test('inspiration: every squad member +{n} Attack (as a share of its own base Attack)',()=>{
    const {s,q,pp,pr,units}=setup();const w=units.find(u=>u.classId==='warrior'),d0=formationStats(q,w).damage;give(pr,'priest.inspire',2);tick(pp,.01);
    assert.equal(w.priestAtk,7);assert(near(formationStats(q,w).damage-d0,7/classStats('warrior').attack,1e-9));assert.equal(q.leader.priestAtk,7,'leader too');
});
test('relief: once per {n} s her heal cuts the target skill cooldown by {k}% (leader: F too)',()=>{
    const {s,q,pp,pr,units}=setup();give(pr,'priest.relief');const w=units.find(u=>u.classId==='warrior');w.hp=1;w.skillCd=10;
    q.healUnit(w,5,pr);assert(near(w.skillCd,8.9));q.healUnit(w,5,pr);assert(near(w.skillCd,8.9),'cooldown 12 s');
    tick(pp,12.01);q.leader.hp=1;s.warrior.abilityCooldownLeft=10;q.healLeader(5,pr);assert(near(s.warrior.abilityCooldownLeft,8.9),'leader F');
});

fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(rows.filter(r=>!r.pass));if(rows.some(r=>!r.pass))process.exitCode=1;
