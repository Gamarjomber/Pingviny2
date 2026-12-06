'use strict';
// Бафи мушкетерки (gameplay/gunner-perks.js): стилі АА, Розстріл, Ва-банк, Бронебійний патрон, Останній аргумент, Аугменти, Бомба, Поспіх, 追い打ち.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,perkPool,formationStats}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId='mage';q.leader.id='leader';const gu=q.addUnit('gunner');q.addUnit('knight');
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    s.rng.next=()=>.99;                                   // без критів і без шансових проків
    gu.x=1500;gu.y=1500;
    return {s,q,gp:s.perks.gunner,gu};
}
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
const fly=(s,sec=.6)=>{for(let i=0;i<Math.round(sec*120);i++)s.combat.updateProjectiles(1/120);};
const tick=(s,gp,sec)=>{for(let i=0;i<Math.round(sec*120);i++){s.enemies.clock+=1/120;gp.update(1/120);s.combat.updateProjectiles(1/120);}};
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
const HERO_CLASSES_INTERVAL=c=>c.HERO_CLASSES?.gunner?.attack?.interval??1.5;

test('the Musketeer gets her own full card pool with three AA styles',()=>{
    const {gu}=setup();const pool=perkPool(gu).map(d=>d.id);
    for(const id of ['gunner.style.buckshot','gunner.style.ricochet','gunner.style.roulette','gunner.volley','gunner.allin','gunner.arsenal','gunner.sniper','gunner.haste'])assert(pool.includes(id),id);
    assert(!pool.includes('generic.damage'));
});
test('musket (standard): one bullet for 100% of Attack',()=>{
    const {s,gp,gu}=setup();const e=spawn(s,gu.x+60,gu.y),d=dealtBy(s,gu);aa(s,gu);fly(s);assert(near(d.by[e.id],gp.attack(gu)),String(d.by[e.id]));
});
test('buckshot: 7 pellets in a cone, 12% each at rank 1',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.style.buckshot');const e=spawn(s,gu.x+20,gu.y),n0=s.combat.projectiles.length;
    aa(s,gu);assert.equal(s.combat.projectiles.length-n0,7);
    for(const p of s.combat.projectiles.slice(n0))assert(near(p.damage,gp.attack(gu)*.12));
});
test('russian roulette: every sixth shot deals 300% at rank 1',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.style.roulette');const e=spawn(s,gu.x+60,gu.y);const dmg=[];
    for(let i=0;i<6;i++){aa(s,gu);dmg.push(s.combat.projectiles.at(-1).damage);}
    assert(near(dmg[0],gp.attack(gu))&&near(dmg[4],gp.attack(gu)));assert(near(dmg[5],gp.attack(gu)*3));
});
test('ricochet: the bullet bounces to the nearest enemies within 20 (2 bounces at rank 1), 100% each',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.style.ricochet');
    const a=spawn(s,gu.x+60,gu.y),b=spawn(s,gu.x+60,gu.y+18),c=spawn(s,gu.x+60,gu.y+36),far=spawn(s,gu.x+60,gu.y+90),d=dealtBy(s,gu);
    aa(s,gu);fly(s,1);const atk=gp.attack(gu);
    assert(near(d.by[a.id],atk)&&near(d.by[b.id],atk)&&near(d.by[c.id],atk),JSON.stringify(d.by));assert(!d.by[far.id]);
});
test('volley: +100% attack speed for the next 5 AA',()=>{
    const {s,q,gp,gu}=setup();const r0=formationStats(q,gu).rate;give(gu,'gunner.volley');spawn(s,gu.x+60,gu.y);
    tick(s,gp,1/120);assert.equal(gu.gf.volley,5);assert(near(formationStats(q,gu).rate-r0,1,1e-6));
    for(let i=0;i<5;i++)aa(s,gu);assert.equal(gu.gf.volley,0);assert(near(formationStats(q,gu).rate,r0));
});
test('all in: −45% attack speed, +12% crit chance, 15% chance for a 400% crit',()=>{
    const {s,q,gu}=setup();const r0=formationStats(q,gu).rate;give(gu,"gunner.allin");
    assert(near(formationStats(q,gu).rate,r0-.45,1e-6));
    s.rng.next=()=>0;const r=s.perks.gunner.roll(gu,10,true);assert(r.lucky&&r.crit);assert(near(r.amount,10*4*q.modifiers.get('critMult')*q.modifiers.get('damage')));
});
test('armor-piercing round: AA pierce 2 more targets at rank 1',()=>{
    const {s,gu}=setup();give(gu,'gunner.pierce');spawn(s,gu.x+60,gu.y);aa(s,gu);assert.equal(s.combat.projectiles.at(-1).pierceLeft,2);
});
test('unstable powder: the first contact explodes for 30% of Attack around the target',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.powder');const e=spawn(s,gu.x+60,gu.y),n=spawn(s,gu.x+70,gu.y),d=dealtBy(s,gu);
    aa(s,gu);fly(s);assert(near(d.by[n.id],gp.attack(gu)*.3),String(d.by[n.id]));
});
test('last argument: a point-blank blast for 250% with a strong knockback, cooldown 9 s',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.lastword');const e=spawn(s,gu.x+18,gu.y),d=dealtBy(s,gu);
    tick(s,gp,1/120);assert(near(d.by[e.id],gp.attack(gu)*2.5),String(d.by[e.id]));assert(e.kx>120&&e.kx<200,'kick halved: '+e.kx);assert(gu.gf.lastword>8.9);
});
test('arsenal augments: incendiary 400% + Burn on the line, underbarrel 1 grenade without crit luck, machine gun 10 AA while AA pause',()=>{
    const {s,gp,gu}=setup();const e=spawn(s,gu.x+40,gu.y),d=dealtBy(s,gu);
    gp.runAugment(gu,'incendiary');assert(near(d.by[e.id],gp.attack(gu)*4));assert(e.burnUntil>s.enemies.clock);
    gp.runAugment(gu,'underbarrel');assert.equal(gu.gf.nades.left,1);assert(gp.busy(gu));tick(s,gp,.7);assert(!gu.gf.nades);
    gp.runAugment(gu,'machinegun');assert(s.perks.suppressBasic(gu));let shots=0;s.bus.on('attack',ev=>{if(ev.unitId===gu.id)shots++;});
    tick(s,gp,4.6);assert.equal(shots,10);assert(!gp.busy(gu));
});
test('arsenal fires its chosen augment every 15 s at rank 1; jackpot repeats it',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.arsenal');give(gu,'gunner.augment.machinegun');give(gu,'gunner.jackpot');spawn(s,gu.x+40,gu.y);const fired=[];const run=gp.runAugment.bind(gp);gp.runAugment=(u,k)=>{fired.push(k);run(u,k);};
    s.rng.next=()=>0;tick(s,gp,1/120);assert(fired.length>=2&&fired.every(k=>k==='machinegun'),'jackpot chained: '+fired);assert(near(gu.gf.arsenal,15,.02));
});
test('bomb: thrown up to 70 every 9 s, explodes for 200% of Attack',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.bomb');const e=spawn(s,gu.x+50,gu.y),d=dealtBy(s,gu);
    tick(s,gp,1/120);assert.equal(s.perks.rogue.bombs.length,1);for(let i=0;i<360;i++){s.enemies.clock+=1/120;s.perks.rogue.update(1/120);}
    assert(near(d.by[e.id],gp.attack(gu)*2),String(d.by[e.id]));
});
test('haste: activating a buff can activate another random one (cooldown 10 s)',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.volley');give(gu,'gunner.bomb');give(gu,'gunner.haste');spawn(s,gu.x+50,gu.y);
    s.rng.next=()=>0;gp.activate(gu,'volley');assert.equal(s.perks.rogue.bombs.length,1);assert(gu.gf.hasteReady>s.enemies.clock+9);
});
test('追い打ち: 5 kills within 1.5 s activate an augment',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.arsenal');give(gu,'gunner.augment.incendiary');give(gu,'gunner.oiuchi');spawn(s,gu.x+40,gu.y);let n=0;gp.runAugment=()=>{n++;};
    for(let i=0;i<5;i++)gp.onKill({attackerId:gu.id});assert.equal(n,1);gp.onKill({attackerId:gu.id});assert.equal(n,1,'cooldown');
});
test('military arsenal: right after it a free forced pick of 1 of 3 augments; then only Arsenal ranks (cooldown)',()=>{
    const {s,gp,gu}=setup();const m=s.mastery;m.enabled=true;m.xp=9999;
    let pool=perkPool(gu).map(d=>d.id);for(const id of ['gunner.augment.incendiary','gunner.augment.underbarrel','gunner.augment.machinegun','gunner.jackpot','gunner.oiuchi'])assert(!pool.includes(id),'locked '+id);
    m.pending={units:[gu],unit:gu};perkState(gu).offer=['gunner.arsenal'];assert(m.choose(gu,'gunner.arsenal'));
    assert.deepEqual([...perkState(gu).offer].sort(),['gunner.augment.incendiary','gunner.augment.machinegun','gunner.augment.underbarrel']);
    const xp=m.xp,lvl=gu.perk.level;m.xp=0;assert(m.affordable(gu),'free');assert(m.choose(gu,'gunner.augment.machinegun'));assert.equal(gu.perk.level,lvl,'no level');assert.equal(m.xp,0,'no cost');
    assert.deepEqual(gp.augmentsOf(gu),['machinegun']);
    pool=perkPool(gu).map(d=>d.id);assert(pool.includes('gunner.arsenal'),'arsenal ranks');assert(pool.includes('gunner.jackpot')&&pool.includes('gunner.oiuchi'));
    for(const id of ['gunner.augment.incendiary','gunner.augment.underbarrel','gunner.augment.machinegun'])assert(!pool.includes(id),'no other augments '+id);
});
test('underbarrel grenades leave a grey trail that goes away with the grenade',()=>{
    const {s,gp,gu}=setup();spawn(s,gu.x+100,gu.y);gp.throwGrenade(gu);tick(s,gp,.2);assert(gp.grenades[0].trail.length>5);tick(s,gp,1);assert.equal(gp.grenades.length,0);
});
test('all musketeer knockback is halved',()=>{
    const {s,gu}=setup();const e=spawn(s,gu.x+60,gu.y),o={id:gu.id,x:gu.x,y:gu.y,classId:'gunner'},m={...o,classId:'mage'};
    s.enemies.hurt(e,1,gu.x,gu.y,200,'perk',o);const k1=e.kx;e.kx=0;e.ky=0;const e2=spawn(s,gu.x+60,gu.y+40);s.enemies.hurt(e2,1,gu.x,gu.y+40,200,'perk',m);
    assert(Math.abs(k1*2-e2.kx)<1e-6,k1+' vs '+e2.kx);
});
test('crit: musketeer bullets carry the crit flag to the hit',()=>{
    const {s,gu}=setup();const e=spawn(s,gu.x+60,gu.y);let crit=null;s.bus.on('damage',ev=>{if(ev.kind==='enemy'&&ev.enemyId===e.id)crit=ev.crit;});
    s.rng.next=()=>0;aa(s,gu);s.rng.next=()=>.99;fly(s);assert.equal(crit,true);
});
test('unstable powder: cooldown 7 s',()=>{
    const {s,gp,gu}=setup();give(gu,'gunner.powder');const e=spawn(s,gu.x+60,gu.y),n=spawn(s,gu.x+70,gu.y),d=dealtBy(s,gu);
    aa(s,gu);fly(s);const one=d.by[n.id];aa(s,gu);fly(s);assert(near(d.by[n.id],one),'no second blast within 7 s');
    s.enemies.clock+=7.1;aa(s,gu);fly(s);assert(d.by[n.id]>one+1e-6,'blast again after 7 s');
});
test('machine gun: 700% attack speed and −30% move speed while firing (leader: squad speed modifier)',()=>{
    const {s,q,gp,gu}=setup();spawn(s,gu.x+40,gu.y);gp.runAugment(gu,'machinegun');tick(s,gp,1/120);assert.equal(gu.moveMult,.7);
    assert(near(gu.gf.mg.t,s.perks.gunner.constructor?HERO_CLASSES_INTERVAL(core)/7:0,1e-6));
    tick(s,gp,3);assert(!gu.gf.mg);assert.equal(gu.moveMult,1);
});
test('sniper: after 3 s in Deployment — stealth: hidden from enemies farther than 50, +10% crit, +100 range, +25% attack speed',()=>{
    const {s,q,gp,gu}=setup();give(gu,'gunner.sniper');const r0=formationStats(q,gu).rate,range0=gp.range(gu);gu.mode='hold';
    tick(s,gp,2.9);assert(!gu.gf.stealth);tick(s,gp,.2);assert(gu.gf.stealth);
    assert(near(formationStats(q,gu).rate-r0,.25,1e-6));assert(near(gp.range(gu)-range0,100));
    const farE=spawn(s,gu.x+80,gu.y),closeE=spawn(s,gu.x+30,gu.y);s.enemies.alive=q.aliveUnits();
    s.enemies.pickTarget(farE);s.enemies.pickTarget(closeE);assert.notEqual(farE.targetUnitId,gu.id);assert.equal(closeE.targetUnitId,gu.id);
    gu.mode='chain';tick(s,gp,1/120);assert(!gu.gf.stealth);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
