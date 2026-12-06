'use strict';
// Пасивки класів (діють завжди, у лідера й у звичайного кота) і послаблене лікування жриці.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]),{Fn,en,CLASS_PASSIVES,HERO_CLASSES,PRIEST_HEAL,formationStats,LEGACY_COMBAT}=require(process.argv[2]);const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='knight',roster=['knight','mage','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    return {s,q,p:s.passives,h:q.leader,units};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const run=(s,sec,o)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input(o));};
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';s.enemies.rebuildGrid();return e;};
const roll=(p,v)=>{p.rng={next:()=>v};};

test('paladin: 5% to negate any damage to anyone, then 7 s cooldown',()=>{
    const {q,p,units:[kn,mg]}=setup('mage',['knight','mage']);roll(p,0);const hp=mg.hp;
    q.damageUnit(mg,10,'direct',mg.x+5,mg.y);assert.equal(mg.hp,hp,'negated');assert(kn.palReady>p.clock+6.9);
    mg.hurtGrace=0;q.damageUnit(mg,10,'direct',mg.x+5,mg.y);assert(mg.hp<hp,'cooldown');
    const b=setup('mage',['knight','mage']);roll(b.p,.06);const h2=b.units[1].hp;b.q.damageUnit(b.units[1],10,'direct',0,0);assert(b.units[1].hp<h2,'95% of the time it passes');
});
test('mage: 50 basic attacks (illusions count) → burst of 5–10 fast attacks',()=>{
    const {p,h,q,units:[,mg]}=setup('mage',['knight','mage']);roll(p,.5);
    for(let i=0;i<49;i++)p.afterBasic(mg);assert.equal(mg.mageStacks,49);assert(!mg.mageBurst);
    const r=formationStats(q,mg).rate;p.afterBasic(mg);assert.equal(mg.mageStacks,0);assert(mg.mageBurst>=5&&mg.mageBurst<=10);
    assert(Math.abs(formationStats(q,mg).rate/r-CLASS_PASSIVES.mage.burstRate)<1e-9);const n=mg.mageBurst;p.afterBasic(mg);assert.equal(mg.mageBurst,n-1);
    p.afterBasic({artClone:true,classId:'mage'});assert.equal(h.mageStacks,1,'illusion stacks go to the leader mage');
});
test('warrior: damage → stacks (max 10), +3% each; wave pierces in a line for 200%, bigger during warrior F',()=>{
    const {s,q,p,units:[w]}=setup('knight',['warrior','mage']);for(let i=0;i<14;i++){w.hurtGrace=0;q.damageUnit(w,1,'direct',w.x+5,w.y);}assert.equal(w.warriorStacks,10);
    const e1=spawn(s,w.x+40,w.y),e2=spawn(s,w.x+70,w.y);roll(p,.29);
    const att=HERO_CLASSES.warrior.attack,st=formationStats(q,w);assert(p.basicAttack(w,att,st));assert.equal(w.warriorStacks,10,'stacks stay');
    const wave=p.waves[0];assert.equal(wave.big,1);for(let i=0;i<60;i++)p.updateWaves(1/60);
    assert(e1.hp<5000&&e2.hp<5000,'through enemies');assert(5000-e1.hp>=att.damage*st.damage*2*.99);
    roll(p,.31);w.warriorStacks=10;assert(!p.basicAttack(w,att,st),'30% < roll');
    const b=setup('warrior',[]);b.h.warriorStacks=10;roll(b.p,0);spawn(b.s,540,500);b.s.warrior.arts.start('warrior');assert(b.p.warriorWave(b.h,10));assert.equal(b.p.waves[0].big,CLASS_PASSIVES.warrior.bigScale);
});
test('rogue: every 20 s stealth + Reaction; dash cancels; Reaction negates the hit, teleports behind the attacker as a black silhouette, strikes ×2 crit, returns',()=>{
    const {s,q,p,units:[r]}=setup('knight',['rogue','mage']);run(s,19.9);assert(!r.rogueStealth);run(s,.2);assert(r.rogueStealth&&r.rogueReact);assert.equal(p.alpha(r),.35);
    s.bus.emit('dash',{});assert(!r.rogueStealth&&!r.rogueReact);run(s,20.1);assert(r.rogueReact);
    const near=spawn(s,r.x+8,r.y+8),e=spawn(s,r.x+90,r.y),hp=r.hp,len=q.chain.length,from={x:r.x,y:r.y};
    // Камінь дальника: джерело enemy:<id> — телепорт саме за нього, а не до найближчого.
    q.damageUnit(r,15,'enemy:'+e.id,r.x+2,r.y);
    assert.equal(r.hp,hp,'no damage');assert.equal(q.chain.length,len,'slot kept');
    const v=p.strikeView(r);assert(v,'silhouette');assert.equal(v.tint,0x000000);assert.equal(p.alpha(r),1);
    assert(Math.hypot(v.x-e.x,v.y-e.y)<15&&v.x>e.x,'behind the thrower');assert.equal(5000-near.hp,0,'not the nearest');
    run(s,.4);assert.equal(e.hp,5000,'0.5 s before the strike');run(s,.15);
    const base=HERO_CLASSES.rogue.attack.damage*formationStats(q,r).damage;assert(5000-e.hp>=base*2*.99,String(5000-e.hp));
    r.hurtGrace=0;q.damageUnit(r,15,'direct',e.x,e.y);assert.equal(r.hp,hp,'immune while away');
    run(s,.3);assert(p.strikeView(r),'0.5 s after the strike');run(s,.2);assert.equal(p.strikeView(r),null,'back in place');assert.equal(p.alpha(r),1);
});
test('warrior stacks fade after 10 s without damage',()=>{
    const {s,q,p,units:[w]}=setup('knight',['warrior']);roll(p,.99);q.damageUnit(w,1,'direct');run(s,.7);w.hurtGrace=0;q.damageUnit(w,1,'direct');assert.equal(w.warriorStacks,2);
    run(s,9.5);assert.equal(w.warriorStacks,2,'still there');w.hurtGrace=0;q.damageUnit(w,1,'direct');run(s,9.5);assert.equal(w.warriorStacks,3,'damage refreshes the timer');run(s,.6);assert.equal(w.warriorStacks,0,'gone after 10 s');
});
test('skald note: no star flash, only the note itself',()=>{
    const {s,p,units:[b]}=setup('knight',['bard','knight']);let stars=0;const fx=s.combat.skills.fx.bind(s.combat.skills);s.combat.skills.fx=(u,kind,...r)=>{if(kind==='bardBurst')stars++;return fx(u,kind,...r);};run(s,10.1);assert.equal(stars,0);assert(p.units.some(u=>u.note));
});
test('priest: light beam every 5 s on a random enemy: 150% of attack (+10% per level)',()=>{
    const {s,p,units:[,pr]}=setup('knight',['knight','priest']);const e=spawn(s,700,500,9999);e.hitCd=99;let beams=0;
    const hp=e.hp;run(s,5.05);assert.equal(p.beams.length+(hp-e.hp>0?1:0)>0,true);assert(hp-e.hp>=core.classStats('priest').attack*1.5*.99);
    pr.perk={level:3};const d=CLASS_PASSIVES.priest,atk=core.classStats('priest').attack;assert(Math.abs(atk*(d.base+d.perLevel*(p.level(pr)-1))-atk*1.7)<1e-9);
});
test('marksman: up to 3 (+1 per 2 levels) red marks; any hit on a mark adds fixed damage and spends it',()=>{
    const {s,p,units:[g]}=setup('knight',['gunner']);s.setViewport({x:900,y:300,width:600,height:400});for(let i=0;i<6;i++)spawn(s,1100+i*30,420);
    run(s,3.2);assert.equal(s.enemies.list.filter(e=>e.gunMark).length,3);g.perk={level:3};assert.equal(p.maxMarks(),4);
    const e=s.enemies.list.find(e=>e.gunMark),hp=e.hp;const dealt=s.enemies.hurt(e,1,e.x,e.y,0,'other');assert.equal(hp-e.hp,1+CLASS_PASSIVES.gunner.damage);assert(!e.gunMark);
});
test('hunter: 7% gold pouch per kill, the leader picks it up; compass points to the nearest unvisited zone',()=>{
    const {s,p,h}=setup('knight',['archer']);roll(p,0);s.bus.emit('enemyDied',{x:h.x+10,y:h.y});assert.equal(p.pouches.length,1);run(s,.1);assert.equal(p.pouches.length,0);assert(p.gold>=CLASS_PASSIVES.archer.goldMin);
    roll(p,.08);s.bus.emit('enemyDied',{x:900,y:900});assert.equal(p.pouches.length,0);
    s.director={};s.squad.world.zones=[{id:'a',name:'Far',x:2000,y:500},{id:'b',name:'Near',x:800,y:500},{id:'c',name:'Seen',x:520,y:500}];s.expeditionVisited.add('c');
    assert.equal(p.compassTarget().id,'b');const n=setup('knight',['mage']);n.s.director={};n.s.squad.world.zones=[{id:'b',x:800,y:500}];assert.equal(n.p.compassTarget(),null,'no hunter, no compass');
});
test('samurai: alone → +20% attack and attack speed, AA heals 5 HP at most once per 0.5 s; with a neighbour — nothing',()=>{
    const {s,q,p,units:[sm]}=setup('knight',['swordsman']);sm.x=q.leader.x+200;sm.y=q.leader.y;assert(p.lone(sm));assert.deepEqual(p.statMult(sm),{damage:1.2,rate:1.2});
    sm.hp=sm.maxHp-30;const hp=sm.hp;p.onDamage({kind:'enemy',amount:50,attackerId:sm.id,source:'melee'});assert(Math.abs(sm.hp-hp-5)<1e-9,'fixed 5');
    p.onDamage({kind:'enemy',amount:50,attackerId:sm.id,source:'melee'});assert(Math.abs(sm.hp-hp-5)<1e-9,'once per 0.5 s');p.onDamage({kind:'enemy',amount:50,attackerId:sm.id,source:'perk'});assert(Math.abs(sm.hp-hp-5)<1e-9,'AA only');
    s.enemies.clock+=.51;p.onDamage({kind:'enemy',amount:50,attackerId:sm.id,source:'melee'});assert(Math.abs(sm.hp-hp-10)<1e-9);
    sm.x=q.leader.x+10;assert(!p.lone(sm));assert.deepEqual(p.statMult(sm),{damage:1,rate:1});
});
test('skald: a note every 10 s; yellow +15% attack speed, red +15% attack, blue −20% cooldowns',()=>{
    const {s,q,p,h}=setup('knight',['bard']);run(s,10.05);assert([h,...q.aliveUnits()].some(u=>u.note));
    const u=q.aliveUnits()[0];const base=formationStats(q,u);u.noteRateUntil=p.clock+5;assert(Math.abs(formationStats(q,u).rate/base.rate-1.15)<1e-9);
    u.noteDamageUntil=p.clock+5;assert(Math.abs(formationStats(q,u).damage/base.damage-1.15)<1e-9);
    s.warrior.abilityCooldownLeft=10;h.skillCd=5;p.rng={next:(()=>{const v=[0,.5];let i=0;return()=>v[i++%2];})()};p.skaldNote(u);assert.equal(h.note.kind,'blue');assert(Math.abs(s.warrior.abilityCooldownLeft-8)<1e-9);assert(Math.abs(h.skillCd-4)<1e-9);
});
test('priest AA heal: 50% of attack + 1% of the target max HP, once per 1.5 s; field tick 1, casts 5/7',()=>{
    const a=HERO_CLASSES.priest.attack;assert.equal(a.healAttack,.5);assert.equal(a.healMaxHp,.01);assert.equal(a.interval,1.5);
    const {s,q,units:[kn,pr]}=setup('knight',['knight','priest']);kn.hp=50;const hp=kn.hp;for(let i=0;i<300&&kn.hp===hp;i++)s.update(1/120,input());const st=formationStats(q,pr);assert(Math.abs(kn.hp-hp-(core.classStats('priest').attack*.5+kn.maxHp*.01)*st.healing*core.classStats('priest').healing/100)<1e-6,String(kn.hp-hp));assert.deepEqual({...PRIEST_HEAL},{fieldTick:1,holdCast:5,chainCast:7});
});
test('old automatic class skills are off: no casts, innates or pickup arts',()=>{
    const {s,q,units}=setup('knight',['priest','mage','knight']);const k=s.combat.skills;let casts=0;s.bus.on('skillCast',()=>casts++);for(const u of units){u.skillCd=0;u.hp=u.maxHp*.5;}spawn(s,540,500);
    run(s,6);assert.equal(k.fields.length,0);assert(!k.cast(units[0]));assert(!k.innate(units[1],s.enemies.list[0]));assert(!k.reserveCast(units[0]));assert.equal(k.pickupArt(units[0]),false);
});
test('only AA, passives, leader F and card buffs remain: every legacy combat mechanic is off',()=>{
    assert.deepEqual({...LEGACY_COMBAT},{classSkills:false,sustain:false,catalysts:false,crossfire:false,trance:false,paladinAura:false});
    const {s,q,units:[w,a]}=setup('knight',['warrior','archer']);const k=s.combat.skills;w.hp=w.maxHp-20;a.hp=a.maxHp-20;const hw=w.hp,ha=a.hp;k.meleeSustain(w,100);k.lightSustain(a);assert.equal(w.hp,hw);assert.equal(a.hp,ha);
    assert.deepEqual({...q.tranceTempo()},{basic:1,skill:1,leader:1});const e=spawn(s,540,500);assert.equal(s.combat.catalysts.pick(e,{id:1,classId:'archer'}),null);assert.equal(s.enemies.crossfire(e,{id:1,x:1,y:1,classId:'archer'}),false);
    s.update(1/120,input({ability:true}));run(s,.5);assert(s.warrior.abilityTimeLeft>0);assert.equal(q.abilitySpeed,0);assert(!(e.slowTime>0),'paladin F no longer slows');
});
test('rogue stealth is a fixed 20 s cycle: hits, dashes and F do not restart it',()=>{
    const {s,q,p,units:[r]}=setup('knight',['rogue','mage']);/* таймер, не бій: розбійниця не має впасти від вовка */r.hp=r.maxHp=1e6;run(s,20.1);assert(r.rogueStealth);run(s,4.9);s.bus.emit('dash',{});assert(!r.rogueStealth);
    const e=spawn(s,r.x+20,r.y);run(s,10);s.bus.emit('abilityStart',{classId:'knight'});run(s,5.05);assert(r.rogueStealth,'stealth again at 40 s, not 45 s');
});
test('mage basic attack: no knockback, no pierce; leader F has no fire vortex',()=>{
    assert.equal(HERO_CLASSES.mage.attack.pierce,0);const {s,units:[mg]}=setup(undefined,['mage']);const e=spawn(s,mg.x+60,mg.y);e.hitCd=99;let hits=0,kicks=0;const hurt=s.enemies.hurt.bind(s.enemies);s.enemies.hurt=(en_,d,x,y,kb,src,att)=>{const k=Math.hypot(en_.kx,en_.ky),r=hurt(en_,d,x,y,kb,src,att);if(att?.classId==='mage'){hits++;if(Math.hypot(en_.kx,en_.ky)>k+1e-9)kicks++;}return r;};
    for(let i=0;i<360;i++)s.update(1/120,input());assert(hits>0,'mage hits');assert.equal(kicks,0,'no knockback from mage');
    const b=setup('mage',['knight']);const fx=[];const k=b.s.combat.skills,orig=k.fx.bind(k);k.fx=(u,kind,...r)=>{fx.push(kind);return orig(u,kind,...r);};b.s.update(1/120,input({ability:true}));assert(b.s.warrior.arts.cur);assert(!fx.includes('inferno'),fx.join());
});
test('stress: all passives together for 40 s — no NaN, no exceptions',()=>{
    const {s,q,h}=setup('knight',['knight','mage','warrior','rogue','priest','gunner','archer','swordsman','bard']);s.setViewport({x:200,y:300,width:600,height:400});
    for(let i=0;i<120*40;i++){if(i%120===0){for(let k=0;k<3;k++){const t=i/90+k*2.1;s.enemies.spawn('wolf',h.x+Math.cos(t)*120,h.y+Math.sin(t)*120);}s.enemies.rebuildGrid();}s.update(1/120,input({turnAxis:Math.sin(i/300),dash:i%900===0,ability:i%1500===0}));if(h.dead){h.dead=false;h.hp=h.maxHp;}}
    for(const u of [h,...q.aliveUnits()])assert(Number.isFinite(u.x)&&Number.isFinite(u.hp));for(const e of s.enemies.list)if(!e.dead)assert(Number.isFinite(e.hp));
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
