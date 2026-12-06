'use strict';
// Базові стати класів (data/class-stats.js) і їхній вплив на бій; постріл ЗЛ мушкетерки наскрізь.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,HERO_CLASSES,CLASS_STATS,CLASS_BASE_STATS,BASE_ATTACK_INTERVAL,setClassStat,resetClassStats,classStats,rollDamage,formationStats,LEADER_ARTS}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}finally{resetClassStats();}}
function setup(cls='knight',roster=['knight','mage']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const p=s.passives;p.update=()=>{};p.incoming=(u,d)=>d;
    return {s,q,h:q.leader,units};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const run=(s,sec,o)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input(o));};
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';s.enemies.rebuildGrid();return e;};

test('every class has all 9 stats; base attack speed is one AA per 1.5 s for everyone',()=>{
    setup();const keys=['hp','attack','attackSpeed','critChance','critDamage','defence','damage','range','healing'];
    for(const [cls,s] of Object.entries(CLASS_STATS)){assert.deepEqual(Object.keys(s).sort(),[...keys].sort(),cls);const d=HERO_CLASSES[cls];
        assert.equal(d.maxHp,s.hp,cls);assert.equal(d.attack.range,s.range,cls);assert(Math.abs(d.attack.interval-1.5/(s.attackSpeed/100))<1e-9&&BASE_ATTACK_INTERVAL===1.5,cls);if(d.attack.kind!=='heal')assert.equal(d.attack.damage,s.attack,cls);
        assert.equal(s.critChance,CLASS_BASE_STATS[cls].critChance);assert.equal(s.critDamage,150);assert.equal(s.defence,0);assert.equal(s.damage,0);}
    assert.deepEqual({hp:HERO_CLASSES.knight.maxHp,dmg:HERO_CLASSES.mage.attack.damage,int:HERO_CLASSES.rogue.attack.interval,rng:HERO_CLASSES.gunner.attack.range},{hp:160,dmg:10,int:1.5,rng:175});
});
test('editing stats applies at once: attack, attack speed %, range, HP (existing cats keep their HP share)',()=>{
    const {units:[,mg]}=setup();mg.hp=mg.maxHp/2;
    setClassStat('mage','attack',30);setClassStat('mage','attackSpeed',200);setClassStat('mage','range',150);setClassStat('mage','hp',120);
    const d=HERO_CLASSES.mage.attack;assert.equal(d.damage,30);assert(Math.abs(d.interval-.75)<1e-9);assert.equal(d.range,150);assert.equal(mg.maxHp,120);assert.equal(mg.hp,60);
    setClassStat('mage','critChance',500);assert.equal(classStats('mage').critChance,100,'clamped');
    resetClassStats();assert.deepEqual({...classStats('mage')},{...CLASS_BASE_STATS.mage});assert.equal(HERO_CLASSES.mage.attack.damage,CLASS_BASE_STATS.mage.attack);
});
test('crit chance and crit damage come from the attacker class',()=>{
    const {q,units:[kn,mg]}=setup();setClassStat('mage','critChance',100);setClassStat('mage','critDamage',200);
    assert.equal(rollDamage(10,q,{next:()=>.5},mg),20);setClassStat('mage','critChance',0);assert.equal(rollDamage(10,q,{next:()=>0},mg),10);
    assert.equal(rollDamage(10,q,{next:()=>.05},kn),15,'knight keeps 10% / 150%');
});
test('defence % cuts incoming damage for cats and the leader',()=>{
    const {q,h,units:[kn]}=setup('knight');setClassStat('knight','defence',50);const a=kn.hp,b=h.hp;
    q.damageUnit(kn,20,'direct',kn.x+5,kn.y);assert.equal(a-kn.hp,10);q.damageLeader(20,h.x-40,h.y+40);assert.equal(b-h.hp,10);
});
test('damage % is an overall amplifier in formation stats',()=>{
    const {q,units:[,mg]}=setup();const base=formationStats(q,mg).damage;setClassStat('mage','damage',50);assert(Math.abs(formationStats(q,mg).damage/base-1.5)<1e-9);
});
test('priest attack stat drives the light beam and the dome heal',()=>{
    const {s,units:[,pr]}=setup('knight',['knight','priest']);setClassStat('priest','attack',80);
    const e=spawn(s,700,500,99999);e.hitCd=99;s.passives.update=core.ClassPassives?.prototype?.update??s.passives.constructor.prototype.update;
    const hp=e.hp;run(s,5.05);assert(hp-e.hp>=80*1.5*.99,String(hp-e.hp));
});
test('Healing % multiplies every heal the cat gives (priest AA, lifesteal, future buffs)',()=>{
    const {q,units:[kn,pr]}=setup('knight',['knight','priest']);assert.equal(classStats('priest').healing,150);kn.hp=50;q.healUnit(kn,10,pr);assert.equal(kn.hp,65);
    setClassStat('priest','healing',200);q.healUnit(kn,10,pr);assert.equal(kn.hp,85);q.healUnit(kn,10,null);assert.equal(kn.hp,95,'no healer — no multiplier');
    const h=q.leader;h.hp=100;q.healLeader(10,pr);assert.equal(h.hp,120);setClassStat('priest','healing',0);q.healLeader(10,pr);assert.equal(h.hp,120);
});
test('marksman F shot pierces every enemy on its line',()=>{
    const {s,h}=setup('gunner',[]);const list=[spawn(s,600,500),spawn(s,640,500),spawn(s,680,500)];
    s.update(1/120,input({ability:true}));run(s,3.6);assert(list.every(e=>e.hp<5000),list.map(e=>e.hp).join(','));
});
test('warrior attack stat scales the warrior leader sweep',()=>{
    const hit=atk=>{const {s,h}=setup('warrior',[]);setClassStat('warrior','attack',atk);setClassStat('warrior','critChance',0);const e=spawn(s,530,500,99999);let dealt=0;s.bus.on('damage',ev=>{if(ev.kind==='enemy'&&ev.source==='sweep')dealt+=ev.amount;});run(s,1.5);resetClassStats();return dealt;};
    const a=hit(12),b=hit(24);assert(a>0);assert(Math.abs(b/a-2)<.05,a+' '+b);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
