'use strict';
// Лідерські здібності (F): паладин, маг, воїн, розбійниця, жриця, мушкетерка, мисливець, самурай, скальд.
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en,LEADER_ARTS,critDamage,HERO_CLASSES,formationStats}=require(process.argv[2]);const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls,roster=['knight','mage','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';q.leader.atkCd=0;const units=roster.map(c=>q.addUnit(c));
    return {s,q,w:s.warrior,a:s.warrior.arts,h:q.leader,units};
}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
const run=(s,sec,o)=>{for(let i=0;i<Math.round(sec*120);i++)s.update(1/120,input(o));};
const press=s=>{s.update(1/120,input({ability:true}));s.update(1/120,input());};
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;s.enemies.rebuildGrid();return e;};

test('paladin: 5 s shield, +12% team damage, crit damage buff',()=>{
    const {s,w,q}=setup('knight');assert.equal(en.warriorAbilityDuration,5);press(s);
    assert(w.abilityTimeLeft>4.9);assert(Math.abs(q.modifiers.get('damage')-1.12)<1e-9);assert(q.modifiers.get('critMult')>1);assert(q.frontGuardHalfArc>0);
    run(s,5.1);assert.equal(w.abilityTimeLeft,0);assert.equal(q.modifiers.get('damage'),1);
});
test('mage: two clones (20% HP, 40% damage) cast basic attacks and vanish after 8 s',()=>{
    const {s,a,h}=setup('mage');const e=spawn(s,560,500);e.state='recover';press(s);
    assert.equal(a.cur.cls,'mage');assert.equal(a.clones.length,2);const c=a.clones[0];
    assert(Math.abs(c.maxHp-h.maxHp*.2)<1e-9);
    assert(Math.abs(formationStats(s.squad,c).damage/formationStats(s.squad,h).damage-.4)<.1);
    const fired=new Set;s.bus.on('attack',ev=>fired.add(ev.unitId));run(s,3);assert(fired.has(c.id),'clone attacks');assert(e.hp<5000);
    run(s,5.2);assert.equal(a.clones.length,0);assert.equal(a.cur,null);
});
test('warrior: self range ×2, damage ×1.3, +5% crit per cat; squad −30% speed and attack rate',()=>{
    const {s,a,h,q,units}=setup('warrior');press(s);assert.equal(a.cur.cls,'warrior');
    assert.deepEqual(a.selfMult(h),{range:2,damage:1.3});assert(Math.abs(a.critBonus(h)-.05*units.length)<1e-9);assert.equal(a.critBonus(units[0]),0);
    assert(Math.abs(q.modifiers.get('speed')-.7)<1e-9);const r=formationStats(q,units[1]).rate;
    run(s,6.1);assert.equal(a.cur,null);assert(Math.abs(r/formationStats(q,units[1]).rate-.7)<1e-9);assert.equal(q.modifiers.get('speed'),1);
});
test('rogue: invisibility 5 s, +30% crit for everyone, −30% speed',()=>{
    const {s,a,q,units}=setup('rogue');press(s);assert(a.invisible);assert(q.concealment?.left>0);
    assert(Math.abs(a.critBonus(units[2])-.3)<1e-9);assert(Math.abs(q.modifiers.get('speed')-.7)<1e-9);
    const e=spawn(s,620,500);run(s,.2);const t=s.enemies.targetPos(e);assert.equal(t,a.cur.lastSeen,'enemies go to the last seen spot');
    run(s,5);assert(!a.invisible);assert.equal(q.concealment,null);
});
test('priest: 5 ticks heal 200% of attack in total; overheal explodes 1 s after the last tick',()=>{
    const {s,a,h,units}=setup('priest',['knight','mage']);const d=LEADER_ARTS.priest,tick=d.attack*d.total/d.ticks;
    units[0].hp=units[0].maxHp-tick*2;const e=spawn(s,515,500);e.state='recover';e.hitCd=99;press(s);
    assert.equal(a.cur.cls,'priest');run(s,4.05);assert.equal(a.cur.tick,5);assert(a.cur.r>d.r0);assert.equal(units[0].hp,units[0].maxHp);
    const expected=tick*5*3-tick*2;assert(a.cur.over>=expected-1e-6&&a.cur.over<=expected+HERO_CLASSES.priest.attack.healAmount*2,a.cur.over+' vs '+expected);
    const hp=e.hp;run(s,1.1);assert(e.hp<hp,'burst hits');assert(hp-e.hp>=expected*.9);
});
test('priest: no overheal → burst deals nothing',()=>{
    const {s,a,h,units}=setup('priest',['knight']);h.hp=1;units[0].hp=1;const e=spawn(s,515,500);e.state='recover';e.hitCd=99;
    const hp=e.hp;press(s);run(s,5.2);assert.equal(a.cur?.burstDamage??0,0);assert(e.hp>=hp-60,'only ordinary hits');
});
test('gunner: 3 s windup (no basic attacks), then one crit shot along movement: +100% range, +20% damage',()=>{
    const {s,a,h,q}=setup('gunner',[]);const e=spawn(s,800,500);e.state='recover';let shots=0;s.bus.on('attack',ev=>{if(ev.unitId===h.id)shots++;});
    press(s);run(s,2.9);assert.equal(shots,0);assert(!a.cur.fired);run(s,.15);
    const p=s.combat.projectiles.find(p=>p.leaderShot);assert(p,'shot exists');const att=HERO_CLASSES.gunner.attack,st=formationStats(q,h);
    assert(Math.abs(p.damage-critDamage(att.damage*st.damage*1.2,q))<1e-6);
    assert(Math.abs(Math.atan2(p.vy,p.vx)-h.heading)<1e-6);assert(p.life>att.range*1.4/att.projectileSpeed*1.5);
});
test('hunter: flare, then 10 arrows (+1 per 10% attack speed) from the top corner, AoE damage',()=>{
    const {s,a}=setup('archer',[]);s.setViewport({x:300,y:350,width:600,height:300});
    const list=[spawn(s,560,500),spawn(s,620,470),spawn(s,700,540)];for(const e of list)e.state='recover';
    press(s);assert.equal(a.cur.count,10);run(s,.6);assert(a.flights.length>0);assert(a.flights[0].sy<=350+60,'from the top');
    run(s,3.5);assert.equal(a.cur,null);assert.equal(a.flights.length,0);assert(list.some(e=>e.hp<5000));
    const b=setup('archer',[]);b.h.skillRally=10;press(b.s);assert.equal(b.a.cur.count,11);
});
test('samurai: marks up to 9 enemies in radius, −50% speed, after 4 s one crit strike each; no basic attacks meanwhile',()=>{
    const {s,a,h,q}=setup('swordsman',[]);for(let i=0;i<12;i++)spawn(s,520+(i%4)*15,470+Math.floor(i/4)*25).state='recover';const far=spawn(s,900,500);
    press(s);assert.equal(a.cur.targets.length,9);assert(!a.cur.targets.includes(far));
    for(const e of a.cur.targets){assert(e.samuraiMarkUntil>s.enemies.clock);assert.equal(e.slowMult,.5);}
    let basic=0;s.bus.on('attack',ev=>{if(ev.unitId===h.id)basic++;});const marked=a.cur.targets.slice();
    run(s,3.9);assert.equal(basic,0);const hp=marked.map(e=>e.hp);run(s,.2);
    const dmg=critDamage(HERO_CLASSES.swordsman.attack.damage*formationStats(q,h).damage,q);
    assert(marked.every((e,i)=>e.dead||hp[i]-e.hp>=dmg*.99));assert(marked.every(e=>!e.samuraiMarkUntil));
});
test('skald: 5 waves one after another, slow and +30% incoming damage for 10 s',()=>{
    const {s,a}=setup('bard',[]);const near=spawn(s,560,500),mid=spawn(s,620,500),far=spawn(s,900,500);for(const e of [near,mid,far])e.state='recover';
    press(s);run(s,.1);assert.equal(a.waves.length,1);run(s,.5);assert.equal(a.waves.length,2);run(s,2.5);
    assert(near.leaderVulnUntil>s.enemies.clock+7);assert(mid.leaderVulnUntil>0);assert(!(far.leaderVulnUntil>0));
    const dealt=s.enemies.hurt(near,10,near.x,near.y,0,'other');assert(Math.abs(dealt-13)<1e-9,String(dealt));
});
test('cooldown starts; class change ends the ability and clears clones',()=>{
    const {s,a,w,h}=setup('mage');press(s);assert(w.abilityCooldownLeft>0);h.classId='priest';run(s,.1);assert.equal(a.cur,null);assert.equal(a.clones.length,0);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
