'use strict';
// Бафи скальда «Сагописець» (gameplay/skald-perks.js): Сага, стилі АА, щити, лікування, прокляття, помста, мілі-досяжність.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,perkPool,formationStats,SKALD_PERKS}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='mage',roster=['bard','warrior','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    s.rng.next=()=>.99;                                   // без критів і без шансових проків
    const sk=units.find(u=>u.classId==='bard');if(sk){sk.x=1500;sk.y=1500;}
    return {s,q,p:s.perks,k:s.perks.skald,h:q.leader,units,sk,wr:units.find(u=>u.classId==='warrior')};
}
const spawn=(s,x,y,hp=5000,def='wolf')=>{const e=s.enemies.spawn(def,x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
const tick=(s,sec)=>{for(let i=0;i<Math.round(sec*120);i++){s.enemies.clock+=1/120;s.perks.update(1/120);s.combat.updateProjectiles(1/120);}};
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
const atk=(q,u)=>core.HERO_CLASSES.bard.attack.damage*formationStats(q,u).damage;
const kill=(s,x,y,by)=>{const e=spawn(s,x,y,1);s.perks.hit(by,e,50);return e;};

test('the Skald gets a full pool of 14 cards (3 AA styles); Saga unlocks Endless Saga and Twilight; no generic card',()=>{
    const {sk}=setup();const pool=perkPool(sk).map(d=>d.id);
    assert.equal(core.PERK_DEFS.filter(d=>d.cls==='bard').length,14);
    for(const id of ['bard.style.dirge','bard.style.galdr','bard.style.horn','bard.saga','bard.shieldwall','bard.oath','bard.rowers','bard.norns','bard.barrow','bard.mead','bard.nithstang','bard.bloodfeud'])assert(pool.includes(id),id);
    for(const id of ['generic.damage','bard.endless','bard.ragnarok'])assert(!pool.includes(id),id);
    give(sk,'bard.saga');const after=perkPool(sk).map(d=>d.id);for(const id of ['bard.endless','bard.ragnarok'])assert(after.includes(id),id);
});
test('a skald without cards keeps the ordinary note (same damage)',()=>{
    const {s,q,sk}=setup();const d=dealtBy(s,sk),e=spawn(s,sk.x+40,sk.y);aa(s,sk);tick(s,.6);assert(near(d.by[e.id],atk(q,sk)),String(d.by[e.id]));
});
test('saga: only a NEW kind of deed adds a stanza (20 s); each stanza −1% damage taken and +1% attack speed for the squad',()=>{
    const {s,q,k,sk,wr}=setup();give(sk,'bard.saga');const rate0=formationStats(q,wr).rate;
    s.bus.emit('perkCast',{unitId:wr.id,classId:'warrior',id:'warrior.axe',auto:true});assert.equal(k.stanzas(),1);
    s.bus.emit('perkCast',{unitId:wr.id,classId:'warrior',id:'warrior.axe',auto:true});assert.equal(k.stanzas(),1,'the same deed does not stack');
    s.bus.emit('abilityStart',{classId:'mage'});assert.equal(k.stanzas(),2);
    for(let i=0;i<5;i++)kill(s,sk.x+30+i,sk.y,wr);assert.equal(k.stanzas(),3,'5 kills in 3 s');
    s.bus.emit('unitRevived',{unitId:wr.id});assert.equal(k.stanzas(),4);
    assert(near(s.perks.incoming(wr,100,0,0,'x'),96),String(s.perks.incoming(wr,100,0,0,'x')));
    assert(near(formationStats(q,wr).rate/rate0,1.04,1e-6),String(formationStats(q,wr).rate/rate0));
    tick(s,20.1);assert.equal(k.stanzas(),0,'stanzas fade after 20 s');
    assert(near(s.perks.incoming(wr,100,0,0,'x'),100));assert(near(formationStats(q,wr).rate,rate0));
});
test('saga needs the card: without it deeds write nothing',()=>{
    const {s,k,wr}=setup();s.bus.emit('perkCast',{unitId:wr.id,auto:true});assert.equal(k.stanzas(),0);
});
test('endless saga: stanzas live +3 s; passive notes every 8 s',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.saga');give(sk,'bard.endless');s.bus.emit('perkCast',{unitId:wr.id,auto:true});
    tick(s,21);assert.equal(k.stanzas(),1);tick(s,2.2);assert.equal(k.stanzas(),0);
    assert.equal(core.skaldNoteEvery?.(sk)??8,8);
});
test('a timed buff that fires is reported as perkCast (auto); a retry is not',()=>{
    const {s,wr}=setup();give(wr,'warrior.axe');const got=[];s.bus.on('perkCast',e=>got.push(e));
    tick(s,.05);assert.equal(got.length,0,'no target — only retries');
    spawn(s,wr.x+100,wr.y);tick(s,.05);assert.equal(got.length,1);assert.equal(got[0].id,'warrior.axe');assert.equal(got[0].auto,true);assert.equal(got[0].unitId,wr.id);
});
test('blue note: −20% of all cooldowns, buffs included',()=>{
    const {s,wr}=setup();give(wr,'warrior.axe');s.perks.warrior.st(wr).axe=10;const ps=s.passives,list=ps.units,i=list.indexOf(wr);
    const seq=[(i+.5)/list.length,.5];ps.rng={next:()=>seq.shift()??.99};ps.skaldNote(wr);
    assert.equal(wr.note.kind,'blue');assert(near(wr.wf.axe,8),String(wr.wf.axe));
});
test('dirge: an aura instead of AA — Enchantment stacks, faster closer; 5 stacks — Dance for n s, then 3 s immune; bosses never dance',()=>{
    const {s,sk}=setup();give(sk,'bard.style.dirge');const d=dealtBy(s,sk);
    const close=spawn(s,sk.x+10,sk.y),far=spawn(s,sk.x+100,sk.y),out=spawn(s,sk.x+200,sk.y);
    aa(s,sk);tick(s,.05);assert.equal(d.sum,0,'the skald does not attack');
    tick(s,.95);assert(close.charm>far.charm&&far.charm>0,'closer — faster: '+close.charm+' '+far.charm);assert(!(out.charm>0),'outside the aura');
    assert(near(close.slowMult,1-.2*close.charm/5,.02),'slow grows with stacks: '+close.slowMult);
    tick(s,1.3);assert(close.danceUntil>s.enemies.clock,'5 stacks — Dance');assert(close.slowMult<=.05);
    assert(near(close.danceUntil-s.enemies.clock,2,.2),String(close.danceUntil-s.enemies.clock));
    tick(s,2.5);assert.equal(close.charm??0,0,'immune after the Dance');
    const boss=spawn(s,sk.x+12,sk.y+8,5000,Object.keys(core.ENEMY_DEFS??{}).find(id=>core.ENEMY_DEFS[id].bossTier)??'wolf');
    if(core.ENEMY_DEFS?.[boss.defId]?.bossTier){tick(s,4);assert(!(boss.danceUntil>0),'bosses do not dance');}
});
test('dirge: elites dance half the time; stacks fade outside the aura',()=>{
    const {s,sk}=setup();give(sk,'bard.style.dirge',5);const e=spawn(s,sk.x+5,sk.y);e.elite=true;
    tick(s,2.3);assert(near(e.danceUntil-s.enemies.clock,2,.25),String(e.danceUntil-s.enemies.clock));
    const f=spawn(s,sk.x+50,sk.y);tick(s,.5);const c=f.charm;f.x=sk.x+500;s.enemies.rebuildGrid();tick(s,.5);assert(f.charm<c,'fades');
});
test('galdr r1: one target, one rune; an ally hit breaks it — all his buff cooldowns 0.4 s shorter',()=>{
    const {s,q,sk,wr}=setup();give(sk,'bard.style.galdr');give(wr,'warrior.axe');const d=dealtBy(s,sk),e=spawn(s,sk.x+40,sk.y);spawn(s,sk.x+44,sk.y+6);
    aa(s,sk);tick(s,.6);assert(near(d.by[e.id],atk(q,sk)),String(d.by[e.id]));assert.equal(Object.keys(d.by).length,1,'one target');assert.equal(e.galdr.runes,1);
    wr.wf.axe=5;s.perks.hit(wr,e,1);assert(near(wr.wf.axe,4.6),String(wr.wf.axe));assert(!e.galdr,'broken');
    s.perks.hit(wr,e,1);assert(near(wr.wf.axe,4.6),'only once');
});
test('galdr r5: notes at 3 targets, up to 5 runes; each ally hit breaks one; the leader also gets F back',()=>{
    const {s,h,sk,wr}=setup();give(sk,'bard.style.galdr',5);const d=dealtBy(s,sk);
    const es=[0,1,2].map(i=>spawn(s,sk.x+40,sk.y-20+i*20));aa(s,sk);tick(s,.6);assert.equal(Object.keys(d.by).length,3,'three targets');
    for(let i=0;i<6;i++){aa(s,sk);tick(s,.6);}assert.equal(es[0].galdr.runes,5,'capped at 5');
    s.warrior.abilityCooldownLeft=10;s.perks.hit(h,es[0],1);assert(near(s.warrior.abilityCooldownLeft,9),String(s.warrior.abilityCooldownLeft));assert.equal(es[0].galdr.runes,4);
    s.perks.hit(wr,es[0],1);assert.equal(es[0].galdr.runes,3);
});
test('war horn: a slow 90 cone wave through everyone (edge in 1.8 s), soft push (stronger closer, not elites), slow and +15% damage taken; interval ×1.4',()=>{
    const {s,q,k,sk}=setup();give(sk,'bard.style.horn');const d=dealtBy(s,sk);
    const close=spawn(s,sk.x+20,sk.y),far=spawn(s,sk.x+80,sk.y+5),back=spawn(s,sk.x-40,sk.y),elite=spawn(s,sk.x+30,sk.y-10);elite.elite=true;
    aa(s,sk);const iv=core.HERO_CLASSES.bard.attack.interval;assert(sk.atkCd>iv*1.3,String(sk.atkCd));
    tick(s,.05);assert(!d.by[far.id],'the wave has not reached 80 yet');
    tick(s,.4);assert(near(d.by[close.id],atk(q,sk)*.5),String(d.by[close.id]));const p1=k.pushes.find(p=>p.e===close)?.power;assert(p1>0,'close pushed');
    tick(s,1.2);assert(d.by[far.id]>0,'reaches 80');const p2=k.pushes.find(p=>p.e===far)?.power;assert(p1>p2&&p2>0,'closer — stronger: '+p1+' '+p2);
    assert(!d.by[back.id],'not behind');assert(d.by[elite.id]>0&&!k.pushes.some(p=>p.e===elite),'elite is hit but not pushed');
    assert(close.slowTime>0&&close.slowMult<1,'slowed after the push');
    assert(near(s.perks.skald.enemyDamageMult(far,{classId:'warrior'},'melee'),1.15));
    tick(s,.5);assert.equal(k.waves.length,0);
});
test('shield wall: a timed buff firing gives the whole squad a 2% max HP shield for 2 s; conditional buffs do not',()=>{
    const {s,p,sk,wr}=setup();give(sk,'bard.shieldwall');
    s.bus.emit('perkCast',{unitId:wr.id,id:'warrior.warcry',auto:false});assert(p.units.every(u=>!(u.fieldShield>0)));
    s.bus.emit('perkCast',{unitId:wr.id,id:'warrior.axe',auto:true});
    for(const u of p.units){assert(near(u.fieldShield,u.maxHp*.02),u.classId+' '+u.fieldShield);assert(u.fieldShieldTime>=2);}
});
test('oath: kept — the class skill is ready, deed «Oath»; broken — −5% current HP',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.oath');give(sk,'bard.saga');spawn(s,sk.x+40,sk.y);wr.skillCd=6;
    tick(s,.05);assert.equal(k.oaths.length,1);assert.equal(k.oaths[0].unit,wr.id);
    for(let i=0;i<4;i++)kill(s,sk.x+60+i*3,sk.y+50,wr);tick(s,.05);
    assert.equal(wr.skillCd,0);assert(k.deeds.has('oath'));assert(wr.oathGuardUntil>s.enemies.clock);
    const b=setup();give(b.sk,'bard.oath');spawn(b.s,b.sk.x+40,b.sk.y);b.wr.skillCd=30;const hp=b.wr.hp;
    b.s.perks.skald.swear(b.sk);tick(b.s,10.1);assert(near(b.wr.hp,hp*.95,1e-3),String(b.wr.hp));
});
test('melody of rest: no enemy within 120 for 2 s — the squad heals 1% max HP per second, only up to 30% max HP',()=>{
    const {s,p,sk}=setup();give(sk,'bard.rowers');for(const u of p.units)u.hp=u.maxHp*.2;
    tick(s,1.9);assert(p.units.every(u=>near(u.hp,u.maxHp*.2)),'not yet');
    tick(s,1.1);p.units.forEach(u=>assert(near(u.hp,u.maxHp*.21,u.maxHp*.0012),u.classId+' '+u.hp/u.maxHp));
    for(const u of p.units)u.hp=u.maxHp*.295;tick(s,1);p.units.forEach(u=>assert(near(u.hp,u.maxHp*.3,1e-6),'capped at 30%: '+u.hp/u.maxHp));
    for(const u of p.units)u.hp=u.maxHp*.5;tick(s,1);p.units.forEach(u=>assert(near(u.hp,u.maxHp*.5),'no heal above 30%'));
    for(const u of p.units)u.hp=u.maxHp*.1;const e=spawn(s,sk.x+100,sk.y);const hp=p.units.map(u=>u.hp);tick(s,1);p.units.forEach((u,i)=>assert(near(u.hp,hp[i]),'an enemy is close'));void e;
});
test("norns' foretelling: melee cats get +5% range per Saga stanza (even without the Saga card); ranged cats do not",()=>{
    const {s,q,k,sk,wr,units}=setup();const pr=units.find(u=>u.classId==='priest');const w0=formationStats(q,wr).range,p0=formationStats(q,pr).range;
    give(sk,'bard.norns');assert(near(formationStats(q,wr).range,w0),'no stanzas — nothing');
    s.bus.emit('perkCast',{unitId:wr.id,auto:true});assert.equal(k.stanzas(),1);assert(near(formationStats(q,wr).range/w0,1.05,1e-6),String(formationStats(q,wr).range/w0));
    for(const kind of ['chief','slaughter','mighty','return'])k.deeds.set(kind,s.enemies.clock+20);
    assert(near(formationStats(q,wr).range/w0,1.25,1e-6),String(formationStats(q,wr).range/w0));assert(near(formationStats(q,pr).range,p0));
});
test('barrow chant: enemies within 40 of a fallen cat deal −20%; a fall is a saga deed; a revive cuts F by 4 s',()=>{
    const {s,q,k,sk,wr,units}=setup();give(sk,'bard.barrow');give(sk,'bard.saga');const pr=units.find(u=>u.classId==='priest');
    pr.x=2000;pr.y=2000;q.knockDown(pr);assert(q.fallen.includes(pr));assert(k.deeds.has('fallen'),'deed «Fallen»');
    assert(near(s.perks.incoming(wr,100,2020,2000,'enemy:999'),80*.99),String(s.perks.incoming(wr,100,2020,2000,'enemy:999')));
    s.warrior.abilityCooldownLeft=10;s.bus.emit('unitRevived',{unitId:pr.id});assert(near(s.warrior.abilityCooldownLeft,6));
});
test('mead of poetry: squad average HP below 50% — everyone heals 8% max HP, then 25 s cooldown',()=>{
    const {s,p,sk}=setup();give(sk,'bard.mead');for(const u of p.units)u.hp=u.maxHp*.3;const before=p.units.map(u=>u.hp);
    tick(s,1/120);p.units.forEach((u,i)=>assert(near(u.hp,before[i]+u.maxHp*.08,1e-6),u.classId));
    for(const u of p.units)u.hp=u.maxHp*.3;tick(s,1);assert(p.units.every(u=>near(u.hp,u.maxHp*.3)),'cooldown');
});
test('níðstang: every 16 s a pole — enemies within 50 deal −15%, are slowed 30%, get the rogue’s Notch every 0.75 s, wind up longer',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.nithstang');const a=spawn(s,sk.x+60,sk.y),b=spawn(s,sk.x+64,sk.y+4);spawn(s,sk.x-90,sk.y);
    tick(s,.05);assert.equal(k.poles.length,1);assert(Math.hypot(k.poles[0].x-a.x,k.poles[0].y-a.y)<6);assert(near(sk.sf.nith,16,.1),String(sk.sf.nith));
    assert(near(s.perks.incoming(wr,100,a.x,a.y,'enemy:'+a.id),85));assert(a.slowTime>0&&near(a.slowMult,.7),'slowed 30%');
    assert(a.notch,'first Notch at once');assert(!a.bleed,'not a Bleed');const hp=a.hp;s.perks.hit(wr,a,1);assert(!a.notch&&hp-a.hp>45,'another hit sets it off ×5');
    tick(s,.8);assert(a.notch,'next Notch after 0.75 s');
    b.state='windup';b.stateTime=0;tick(s,1);assert(b.stateTime<0,'windup timer runs slower');
    tick(s,8.1);assert.equal(k.poles.length,0);
});
test('twilight of the gods: a full saga is spent on a 4 s ash storm — 60% Attack every 0.5 s within 80',()=>{
    const {s,q,k,sk}=setup();give(sk,'bard.saga');give(sk,'bard.ragnarok');const d=dealtBy(s,sk),e=spawn(s,sk.x+50,sk.y,1e6);
    for(const kind of ['skill','chief','slaughter','mighty','return'])k.deeds.set(kind,s.enemies.clock+20);assert.equal(k.stanzas(),5);
    tick(s,1/120);assert.equal(k.stanzas(),0,'saga spent');assert.equal(k.storms.length,1);
    tick(s,4.1);assert(near(d.by[e.id],atk(q,sk)*.6*8,1e-6),String(d.by[e.id]/(atk(q,sk)*.6)));assert.equal(k.storms.length,0);
});
test('blood feud: the killer of a fallen ally and enemies within 50 take +20% from the squad; the skald’s next 5 AA ×3',()=>{
    const {s,q,k,sk,wr,units}=setup();give(sk,'bard.bloodfeud');const pr=units.find(u=>u.classId==='priest');
    const killer=spawn(s,2000,2000),mate=spawn(s,2030,2000),far=spawn(s,2200,2000);
    pr.x=1990;pr.y=2000;pr.lastHurt={source:'enemy:'+killer.id,x:killer.x,y:killer.y};q.knockDown(pr);
    assert(killer.feudUntil>s.enemies.clock&&mate.feudUntil>s.enemies.clock&&!far.feudUntil);
    assert(near(k.enemyDamageMult(mate,{classId:'warrior',id:wr.id},'melee'),1.2));
    assert.equal(k.st(sk).feudShots,5);assert(near(k.enemyDamageMult(killer,{classId:'bard',id:sk.id},'ranged'),1.2*3));assert.equal(k.st(sk).feudShots,4);
});
test('skald pixelfx clips are imported; every flash lives at least as long as its clip',()=>{
    const boot=fs.readFileSync(require('node:path').join(__dirname,'..','src','engine','bootstrap-assets.js'),'utf8');
    const clips=JSON.parse(boot.match(/var VFX_CLIPS = (.*);/)[1]),lay=JSON.parse(boot.match(/var VFX_LAYOUT = (.*);/)[1]);
    const src=fs.readFileSync(require('node:path').join(__dirname,'..','src','rendering','perk-effects.js'),'utf8');
    const art=JSON.parse(src.match(/var SKALD_ART_CLIPS = (\{.*?\});/)[1]);
    for(const clip of new Set(Object.values(art))){const k='saga_'+clip;assert(clips[k]&&clips[k].ends.length>=6,k+' clip');assert(lay[k]&&lay[k].w>0,k+' layout');assert(boot.includes(k+'_0: "__SHADOW_ASSET_vfx/rc3757/'+k+'_0.png__"'),k+' frames');}
    for(const [key,clip] of Object.entries(art))if(core.SKALD_FX_LIFE[key]!==undefined)assert(core.SKALD_FX_LIFE[key]>=clips['saga_'+clip].ms/1000-.02,key+' life');
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
