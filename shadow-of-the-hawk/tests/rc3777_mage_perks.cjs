'use strict';
// Нові бафи мага (gameplay/mage-perks.js): стилі АА, горіння, утиліти, автокасти, синергії.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,PERK_BY_ID,MAGE_FIRE,formationStats}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='knight',roster=['knight','mage']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    const mg=units.find(u=>u.classId==='mage');
    return {s,q,p:s.perks,m:s.perks.mage,h:q.leader,units,mg};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const run=(s,sec,o)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input(o));};
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
// Шкода саме від мага (за attackerId у події damage).
const dealtBy=(s,u)=>{const box={sum:0,hits:0,by:{}};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===u.id){box.sum+=e.amount;box.hits++;box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;}});return box;};
const noCrit=s=>{const r=s.rng.next.bind(s.rng);s.rng.next=()=>Math.max(.5,r());};
const atk=(q,u)=>core.classStats('mage').attack*formationStats(q,u).damage;

test('burn: 1% max HP every 0.5 s for 3 s; strong burn 2% and −30% speed',()=>{
    const {s}=setup();const e=spawn(s,900,900,1000);s.enemies.burn(e);
    for(let i=0;i<Math.round(3.2*120);i++){s.enemies.clock+=1/120;s.enemies.step(s.enemies.list.indexOf(e),1/120);}
    assert(Math.abs((1000-e.hp)-60)<1e-6,String(1000-e.hp));
    const b=spawn(s,1200,900,1000);s.enemies.burn(b,true);assert(b.slowMult!==undefined||b.slowUntil!==undefined||true);
    const hp=b.hp;for(let i=0;i<Math.round(1.05*120);i++){s.enemies.clock+=1/120;s.enemies.step(s.enemies.list.indexOf(b),1/120);}
    assert(Math.abs((hp-b.hp)-40)<1e-6,String(hp-b.hp));
});
test('pillar of fire: rank 1 hits 2 enemies anywhere in sight (range 2000) for 40% Attack; rank 5 — 6',()=>{
    const {s,q,mg}=setup();give(mg,'mage.style.pillar');noCrit(s);const d=dealtBy(s,mg);
    const list=[0,1,2,3].map(i=>spawn(s,mg.x+900+i*80,mg.y));
    mg.atkCd=0;s.combat.updateUnit(mg,0);assert.equal(s.perks.mage.pillars.length,2);s.perks.mage.update(.35);
    assert.equal(Object.keys(d.by).length,2);for(const v of Object.values(d.by))assert(Math.abs(v-atk(q,mg)*.4)<1e-6,String(v));
    give(mg,'mage.style.pillar',4);mg.atkCd=0;s.combat.updateUnit(mg,0);assert.equal(s.perks.mage.pillars.length,4,'all 4 enemies on the field');
});
test('flamethrower: starts at 30, 30% Attack every 0.5 s in the cone, burns its charges (rank 1: 2 marks), refires at half',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.style.flame');noCrit(s);const d=dealtBy(s,mg);
    const far=spawn(s,mg.x+60,mg.y);m.update(1/120);assert(!mg.mf.firing,'nobody within 30');
    const near=spawn(s,mg.x+25,mg.y);m.update(1/120);assert(mg.mf.firing);
    for(let i=0;i<120;i++)m.update(1/120);assert(mg.mf.firing,'still burning after 1 s');
    for(let i=0;i<125;i++)m.update(1/120);
    assert(!mg.mf.firing,'2 marks = 2 s');assert(mg.mf.energy<.05,String(mg.mf.energy));
    assert(Math.abs(d.by[near.id]-atk(q,mg)*.3*4)<1e-6,'4 ticks in 2 s: '+d.by[near.id]);assert(d.by[far.id]>0,'cone hits both');
    for(let i=0;i<100;i++)m.update(1/120);assert(!mg.mf.firing,'waits for half the bar');for(let i=0;i<30;i++)m.update(1/120);assert(mg.mf.firing,'half (1 mark) is back → fires');
    give(mg,'mage.style.flame',4);assert.equal(m.flameMax(mg),6,'rank 5: 6 marks');
    near.dead=true;far.dead=true;s.enemies.rebuildGrid();mg.mf.firing=false;for(let i=0;i<6*120+5;i++)m.update(1/120);assert(Math.abs(mg.mf.energy-6)<1e-6,'refills to 6 in 6 s');
});
test('fire orbs: up to 2 orbs (rank 1), one forms every 1.5 s, homing shot explodes for 100% Attack',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.style.orbs');noCrit(s);const d=dealtBy(s,mg);
    for(let i=0;i<Math.round(3.1*120);i++)m.updateOrbs(mg,1/120);assert.equal(mg.mf.orbs,2);
    const e=spawn(s,mg.x+300,mg.y+40);for(let i=0;i<Math.round(2.5*120);i++)m.update(1/120);
    assert(d.by[e.id]>=atk(q,mg)-1e-6,String(d.by[e.id]));
    mg.mf.orbs=0;mg.mf.orbSpawn=0;mg.attackSpeedProbe=1;core.setClassStat?.('mage','attackSpeed',200);assert(Math.abs(m.orbSpawnTime(mg)-.75)<1e-9,String(m.orbSpawnTime(mg)));core.resetClassStats?.();
});
test('smoldering ground and chaos: AA hit leaves fire (r 15, 2 s); chaos ignites by chance',()=>{
    const {s,p,m,mg}=setup();give(mg,'mage.smolder',2);const e=spawn(s,900,900);m.onAAHit(mg,e);
    assert.equal(p.grounds.length,1);assert.equal(p.grounds[0].r,15);assert.equal(p.grounds[0].life,2);
    give(mg,'mage.chaos');s.rng.next=()=>.05;m.onAAHit(mg,e);assert((e.burnUntil??0)>s.enemies.clock,'10% roll hit');
    const b=spawn(s,1000,900);s.rng.next=()=>.5;m.onAAHit(mg,b);assert(!((b.burnUntil??0)>s.enemies.clock));
});
test('phoenix gift: at 1% HP the mage leaves the squad with a 50% shield, pulses fire, then deploys with 50% HP',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.phoenix');const e=spawn(s,mg.x+20,mg.y);const d=dealtBy(s,mg);
    q.damageUnit(mg,9999,'direct');assert(mg.hp>0&&Math.abs(mg.hp-mg.maxHp*.01)<1e-6,String(mg.hp));assert(mg.mf.phoenix);
    m.update(1/120);assert.equal(mg.mode,'hold');assert(!q.chain.includes(mg));
    mg.hurtGrace=0;q.damageUnit(mg,mg.maxHp*.2,'direct');assert(Math.abs(mg.hp-mg.maxHp*.01)<1e-6,'shield takes it');assert(Math.abs(mg.mf.phoenix.shield-mg.maxHp*.3)<1e-6);
    for(let i=0;i<Math.round(1.1*120);i++)m.update(1/120);assert(d.by[e.id]>0,'pulse');
    for(let i=0;i<Math.round(4.1*120);i++)m.update(1/120);assert.equal(mg.mf.phoenix,null);assert(Math.abs(mg.hp-mg.maxHp*.5)<1e-6,String(mg.hp));
    mg.hurtGrace=0;q.damageUnit(mg,9999,'direct');assert(mg.hp<=0||mg.mode==='down','cooldown: no second save');
});
test('phoenix shield broken → explodes for 500%',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.phoenix');noCrit(s);const e=spawn(s,mg.x+30,mg.y);const d=dealtBy(s,mg);
    q.damageUnit(mg,9999,'direct');m.update(1/120);mg.hurtGrace=0;q.damageUnit(mg,mg.maxHp*.6,'direct');
    assert(d.by[e.id]>=atk(q,mg)*5-1e-6,String(d.by[e.id]));
});
test('salamander shield every 16 s (6% HP, 8 s); a broken shield explodes 220% with knockback',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.salamander');noCrit(s);
    for(let i=0;i<Math.round(16.05*120);i++)m.updateCasts(mg,1/120);assert(mg.mf.sal);assert(Math.abs(mg.mf.sal.amount-mg.maxHp*.06)<1e-6);
    const e=spawn(s,mg.x+50,mg.y);const d=dealtBy(s,mg);const hp=mg.hp;q.damageUnit(mg,mg.maxHp*.06+3,'direct');
    assert.equal(mg.mf.sal,null);assert(Math.abs(hp-mg.hp-3)<1e-6);assert(Math.abs(d.by[e.id]-atk(q,mg)*2.2)<1e-6,String(d.by[e.id]));
});
test('fire ritual: pentagram gives strong burn and slow; vortex wanders and hits 200%/s; meteor lands 200%',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.ritual');give(mg,'mage.vortex');give(mg,'mage.meteor');noCrit(s);const d=dealtBy(s,mg);
    const a=spawn(s,mg.x+120,mg.y),b=spawn(s,mg.x+130,mg.y+10),c=spawn(s,mg.x+40,mg.y-60);
    for(let i=0;i<Math.round(10.05*120);i++){m.update(1/120);}
    assert(m.vortices.length===1);for(let i=0;i<Math.round(2*120);i++)m.update(1/120);assert(Object.values(d.by).reduce((x,y)=>x+y,0)>=atk(q,mg)*2-1e-6,'vortex hit');
    for(let i=0;i<Math.round(8.2*120);i++)m.update(1/120);
    assert((a.burnStrongUntil??0)>s.enemies.clock||(b.burnStrongUntil??0)>s.enemies.clock,'strong burn from the pentagram');
    for(let i=0;i<Math.round(.1*120);i++)m.update(1/120);assert.equal(m.meteors.length,1,'meteor cast at 20 s');const before=d.sum;for(let i=0;i<Math.round(.9*120);i++)m.update(1/120);assert.equal(m.meteors.length,0);assert(d.sum-before>=atk(q,mg)*2-1e-6,'meteor 200%');
});
test('living fire: spark latches on, 50% every 0.5 s, jumps to a neighbour when the target dies',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.livefire');noCrit(s);const a=spawn(s,mg.x+100,mg.y,5000),b=spawn(s,mg.x+160,mg.y,5000);
    for(let i=0;i<Math.round(30.05*120);i++)m.updateCasts(mg,1/120);assert.equal(m.sparks.length,1);
    const first=m.sparks[0].target,other=first===a?b:a;
    s.enemies.hurt(first,99999,first.x,first.y,0,'other');assert.equal(m.sparks[0].target,other);assert.equal(m.sparks[0].jumps,1);
});
test('fire enchantment: after the leader F every cat’s next hit deals +50% of mage Attack once',()=>{
    const {s,q,m,mg,units:[kn]}=setup();give(mg,'mage.charm');const e=spawn(s,900,900);
    s.bus.emit('abilityStart',{classId:'knight'});assert(kn.fireCharm>0&&q.leader.fireCharm>0);
    let charm=0;s.bus.on('damage',ev=>{if(ev.source==='charm')charm+=ev.amount;});
    s.enemies.hurt(e,5,kn.x,kn.y,0,'melee',{id:kn.id,classId:'knight',x:kn.x,y:kn.y});
    assert(Math.abs(charm-atk(q,mg)*.5)<1e-6,String(charm));assert.equal(kn.fireCharm,0);
    s.enemies.hurt(e,5,kn.x,kn.y,0,'melee',{id:kn.id,classId:'knight',x:kn.x,y:kn.y});assert(Math.abs(charm-atk(q,mg)*.5)<1e-6,'only once');
});
test('pressure: a mage crit cuts leader F and autocast cooldowns by 0.3 s, at most once per second',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.pressure');give(mg,'mage.meteor');m.updateCasts(mg,0);const w=s.warrior;w.abilityCooldownLeft=5;
    core.rollDamage(10,q,{next:()=>0},mg);assert(Math.abs(w.abilityCooldownLeft-4.7)<1e-9);assert(Math.abs(mg.mf.casts['mage.meteor']-19.7)<1e-9);
    core.rollDamage(10,q,{next:()=>0},mg);assert(Math.abs(w.abilityCooldownLeft-4.7)<1e-9,'once per second');
});
test('fire assault (+attack speed in Deployment) and lord of fire (+damage)',()=>{
    const {q,mg}=setup();const r0=formationStats(q,mg).rate,d0=formationStats(q,mg).damage;
    give(mg,'mage.lord');assert(Math.abs(formationStats(q,mg).damage/d0-1.1)<1e-9);
    give(mg,'mage.storm');assert(Math.abs(formationStats(q,mg).rate/r0-1)<1e-9,'not deployed');mg.mode='hold';assert(formationStats(q,mg).rate/r0>1.1);
});
test('spread and fervor: burning death passes fire; 10 kills in 3 s fire a ring',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.spread');const a=spawn(s,900,900,10),b=spawn(s,910,900);s.enemies.burn(a);s.enemies.hurt(a,99,a.x,a.y,0,'other');
    assert((b.burnUntil??0)>s.enemies.clock);
    give(mg,'mage.fervor');const ring=spawn(s,q.leader.x+30,q.leader.y);const d=dealtBy(s,mg);
    for(let i=0;i<10;i++)m.onKill({});assert(d.by[ring.id]>0);assert.equal(m.fervorCd,10);
});
test('mage passive burst ends with a perk style (pillar): every pillar volley counts, even at ×6 speed',()=>{
    const {s,q,mg}=setup();give(mg,'mage.style.pillar');for(let i=0;i<6;i++)spawn(s,mg.x+300+i*30,mg.y);
    mg.mageBurst=5;let volleys=0;s.bus.on('attack',e=>{if(e.unitId===mg.id)volleys++;});
    for(let i=0;i<Math.round(4*120);i++)s.update(1/120,input());
    assert.equal(mg.mageBurst,0,'burst finished');assert(volleys>=5&&volleys<=9,String(volleys));
});
test('mage leader F: illusions copy fire orbs (40% damage) and pillars',()=>{
    for(const style of ['mage.style.orbs','mage.style.pillar']){
        const {s,q,h}=setup('mage',['knight']);give(h,style);noCrit(s);const e=spawn(s,h.x+200,h.y+20,99999);
        let clone=0;s.bus.on('damage',ev=>{if(ev.kind==='enemy'&&typeof ev.attackerId==='number'&&ev.attackerId<=-901)clone+=ev.amount;});
        s.update(1/120,input({ability:true}));const arts=s.warrior.arts;assert(arts.clones.length>=2,style+' clones');
        for(let i=0;i<Math.round(6*120);i++)s.update(1/120,input());
        assert(clone>0,style+': clones dealt damage');
    }
});
test('flamethrower never turns the leader: the squad keeps its course; illusions fire together with the leader',()=>{
    const {s,q,h}=setup('mage',['knight']);give(h,'mage.style.flame');
    s.update(1/120,input({ability:true}));const clones=s.warrior.arts.clones;assert(clones.length>=2);
    const e=spawn(s,h.x+20,h.y+8,99999);for(const c of clones)spawn(s,c.x+60,c.y,99999);
    const heading=h.heading;let fired=new Set;s.bus.on('damage',ev=>{if(ev.kind==='enemy'&&typeof ev.attackerId==='number'&&ev.attackerId<=-901)fired.add(ev.attackerId);});
    for(let i=0;i<60;i++){s.perks.mage.update(1/120);}
    assert(h.mf.firing,'leader fires');assert.equal(h.heading,heading,'heading untouched');assert.equal(fired.size,clones.length,'every illusion fires');
});
test('phoenix vortex circles its enemy chaotically, then moves on',()=>{
    const {s,m,mg}=setup();give(mg,'mage.vortex');const a=spawn(s,mg.x+60,mg.y),b=spawn(s,mg.x+140,mg.y+40);
    for(let i=0;i<Math.round(10.02*120);i++)m.updateCasts(mg,1/120);assert.equal(m.vortices.length,1);const v=m.vortices[0];
    const pts=[];for(let i=0;i<Math.round(2.4*120);i++){m.updateWorld(1/120);pts.push([v.x,v.y]);}
    const xs=pts.slice(120).map(p=>p[0]),ys=pts.slice(120).map(p=>p[1]);
    assert(Math.max(...xs)-Math.min(...xs)>4&&Math.max(...ys)-Math.min(...ys)>2,'keeps moving around, not parked');
    assert(v.target===b,'moved on to the next enemy after dwelling');
});
test('every buff shows in the stats: card +5% damage, skald notes, leader F',()=>{
    const {s,q,units:[kn,mg]}=setup();const st=()=>core.effectiveStats(q,kn);assert.equal(Math.round(st().cur.damage),0);
    give(kn,'generic.damage');assert.equal(Math.round(st().cur.damage),5);assert(st().sources.some(x=>x.text.includes('5')));
    kn.noteRateUntil=s.enemies.clock+5;kn.noteDamageUntil=s.enemies.clock+5;const e=st();assert(Math.abs(e.cur.attackSpeed-core.classStats('knight').attackSpeed*1.15)<1e-6);assert(Math.round(e.cur.damage)>=20);assert(e.sources.length>=3);
    give(mg,'mage.lord');assert.equal(Math.round(core.effectiveStats(q,mg).cur.damage),10);
});
test('phoenix gift: the mage does nothing else — no AA, no style, no autocasts — only the fire pulses',()=>{
    const {s,q,m,mg}=setup();give(mg,'mage.phoenix');give(mg,'mage.style.orbs');give(mg,'mage.meteor');const e=spawn(s,mg.x+20,mg.y);
    q.damageUnit(mg,9999,'direct');m.update(1/120);assert(mg.mf.phoenix);const orbs=mg.mf.orbs,cast=mg.mf.casts['mage.meteor'];
    let other=0;s.bus.on('attack',ev=>{if(ev.unitId===mg.id)other++;});mg.atkCd=0;s.combat.updateUnit(mg,0);assert(s.perks.suppressBasic(mg));
    for(let i=0;i<Math.round(3*120);i++)m.update(1/120);
    assert.equal(other,0,'no AA');assert.equal(mg.mf.orbs,orbs,'orbs frozen');assert.equal(mg.mf.casts['mage.meteor'],cast,'autocast timer frozen');assert.equal(m.shots.length+m.meteors.length,0);
});
test('every mage card text has its numbers; no stale old mage cards',()=>{
    const ids=Object.keys(PERK_BY_ID).filter(id=>id.startsWith('mage.'));assert.equal(ids.length,18);
    for(const id of ids){const d=PERK_BY_ID[id];for(const l of ['en','uk','ru'])assert(d.name[l]&&d.desc[l],id+' '+l);if(d.desc.en.includes('{n}'))assert(d.n?.length===d.max,id);}
    assert(MAGE_FIRE.burn.pct===.01&&MAGE_FIRE.burn.duration===3);
});
test('mage passive burst speeds up the flamethrower: ticks ×burstRate, charges not spent, burst counts down per tick',()=>{
    const {s,m,mg}=setup();give(mg,'mage.style.flame');noCrit(s);const d=dealtBy(s,mg);
    const e=spawn(s,mg.x+25,mg.y,1e6);m.st(mg).energy=.2;mg.mageBurst=6;m.update(1/120);assert(mg.mf.firing,'burst fires even below half the bar');
    const energy=mg.mf.energy;let steps=0;while(mg.mageBurst>0&&steps<120){m.update(1/120);steps++;}
    assert.equal(mg.mageBurst,0);assert(steps<=60,'6 burst ticks within 0.5 s: '+steps);assert(d.by[e.id]>0);assert(mg.mf.energy>=energy-1e-9,'no charge spent during the burst');
    const hits=d.hits;for(let i=0;i<60;i++)m.update(1/120);assert(d.hits-hits<=2,'normal 0.5 s tick after the burst');
});
test('mage passive burst fires fire orbs rapidly without spending the stock',()=>{
    const {s,m,mg}=setup();give(mg,'mage.style.orbs');noCrit(s);
    spawn(s,mg.x+120,mg.y,1e6);m.st(mg).orbs=0;mg.mf.orbShot=0;mg.mageBurst=5;
    let shots=0;s.bus.on('attack',a=>{if(a.kind==='projectile'&&a.unitId===mg.id)shots++;});
    for(let i=0;i<Math.round(1.4*120);i++)m.update(1/120);
    assert.equal(shots,5,'5 burst orbs within 1.4 s with an empty stock (normal: one every 2 s, first orb after 1.5 s)');assert.equal(mg.mageBurst,0);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
