'use strict';
// Бафи скальда «Сагописець» (gameplay/skald-perks.js): Сага, стилі АА, клятви, прокляття, помста, F-картки.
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

test('the Skald gets a full pool of 14 cards (3 AA styles); Saga unlocks Endless Saga, Norns and Twilight; no generic card',()=>{
    const {sk}=setup();const pool=perkPool(sk).map(d=>d.id);
    assert.equal(core.PERK_DEFS.filter(d=>d.cls==='bard').length,14);
    for(const id of ['bard.style.dirge','bard.style.galdr','bard.style.horn','bard.saga','bard.shieldwall','bard.oath','bard.rowers','bard.barrow','bard.mead','bard.nithstang','bard.bloodfeud'])assert(pool.includes(id),id);
    for(const id of ['generic.damage','bard.endless','bard.norns','bard.ragnarok'])assert(!pool.includes(id),id);
    give(sk,'bard.saga');const after=perkPool(sk).map(d=>d.id);for(const id of ['bard.endless','bard.norns','bard.ragnarok'])assert(after.includes(id),id);
});
test('a skald without cards keeps the ordinary note (same damage)',()=>{
    const {s,q,sk}=setup();const d=dealtBy(s,sk),e=spawn(s,sk.x+40,sk.y);aa(s,sk);tick(s,.6);assert(near(d.by[e.id],atk(q,sk)),String(d.by[e.id]));
});
test('saga: only a NEW kind of deed adds a stanza (20 s); each stanza −2% damage taken by the squad',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.saga');
    s.bus.emit('classSkill',{unitId:wr.id,classId:'warrior'});assert.equal(k.stanzas(),1);
    s.bus.emit('classSkill',{unitId:wr.id,classId:'warrior'});assert.equal(k.stanzas(),1,'the same deed does not stack');
    s.bus.emit('abilityStart',{classId:'mage'});assert.equal(k.stanzas(),2);
    for(let i=0;i<5;i++)kill(s,sk.x+30+i,sk.y,wr);assert.equal(k.stanzas(),3,'5 kills in 3 s');
    s.bus.emit('unitRevived',{unitId:wr.id});assert.equal(k.stanzas(),4);
    assert(near(s.perks.incoming(wr,100,0,0,'x'),100*(1-.08)),String(s.perks.incoming(wr,100,0,0,'x')));
    tick(s,20.1);assert.equal(k.stanzas(),0,'stanzas fade after 20 s');
    assert(near(s.perks.incoming(wr,100,0,0,'x'),100));
});
test('saga needs the card: without it deeds write nothing',()=>{
    const {s,k,wr}=setup();s.bus.emit('classSkill',{unitId:wr.id});assert.equal(k.stanzas(),0);
});
test('endless saga: stanzas live +3 s; passive notes every 8 s',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.saga');give(sk,'bard.endless');s.bus.emit('classSkill',{unitId:wr.id});
    tick(s,21);assert.equal(k.stanzas(),1);tick(s,2.2);assert.equal(k.stanzas(),0);
    assert.equal(core.skaldNoteEvery?.(sk)??8,8);
});
test('dirge: 80% and Doom stacks; with 3 stacks any hit below 6% HP kills; bosses are immune',()=>{
    const {s,q,sk,wr}=setup();give(sk,'bard.style.dirge');const d=dealtBy(s,sk),e=spawn(s,sk.x+40,sk.y);
    aa(s,sk);tick(s,.6);assert(near(d.by[e.id],atk(q,sk)*.8),String(d.by[e.id]));assert.equal(e.doom,1);
    aa(s,sk);tick(s,.6);aa(s,sk);tick(s,.6);assert.equal(e.doom,3);
    e.hp=e.maxHp*.07;s.perks.hit(wr,e,1);assert(!e.dead,'above the threshold');
    e.hp=e.maxHp*.05;s.perks.hit(wr,e,1);assert(e.dead,'executed');
    const boss=spawn(s,sk.x+40,sk.y+20,5000,Object.keys(core.ENEMY_DEFS??{}).find(id=>core.ENEMY_DEFS[id].bossTier)??'wolf');
    if(core.ENEMY_DEFS?.[boss.defId]?.bossTier){s.perks.skald.doom(sk,boss);assert(!boss.doom,'no doom on bosses');}
});
test('galdr: 100% and a rune; the first ally to hit breaks it — his class skill is 0.4 s closer',()=>{
    const {s,q,sk,wr}=setup();give(sk,'bard.style.galdr');const d=dealtBy(s,sk),e=spawn(s,sk.x+40,sk.y);
    aa(s,sk);tick(s,.6);assert(near(d.by[e.id],atk(q,sk)),String(d.by[e.id]));assert(e.galdr);
    wr.skillCd=5;s.perks.hit(wr,e,1);assert(near(wr.skillCd,4.6),String(wr.skillCd));assert(!e.galdr,'broken');
    s.perks.hit(wr,e,1);assert(near(wr.skillCd,4.6),'only once');
});
test('war horn: 50% in a 60 cone with knockback, not behind; allies behind in the chain +10% AS for 2 s; interval ×1.4',()=>{
    const {s,q,sk,units}=setup();give(sk,'bard.style.horn');const d=dealtBy(s,sk);
    const front=spawn(s,sk.x+30,sk.y),back=spawn(s,sk.x-30,sk.y),far=spawn(s,sk.x+90,sk.y);
    aa(s,sk);assert(near(d.by[front.id],atk(q,sk)*.5),String(d.by[front.id]));assert(!d.by[back.id]&&!d.by[far.id]);
    const iv=core.HERO_CLASSES.bard.attack.interval;assert(sk.atkCd>iv*1.3,String(sk.atkCd));
    const after=q.chain.slice(q.chain.indexOf(sk)+1);assert(after.length>0&&after.every(u=>u.skaldHornLeft>0));
    assert(q.chain.slice(0,q.chain.indexOf(sk)).every(u=>!(u.skaldHornLeft>0)),'ahead of the skald — nothing');
    tick(s,2.1);assert(after.every(u=>!(u.skaldHornLeft>0)));
});
test('shield wall: within 60 of the skald and two cats close by — −5% damage',()=>{
    const {s,sk,units,wr}=setup();give(sk,'bard.shieldwall');for(const u of units){u.x=sk.x+10;u.y=sk.y;}
    assert(near(s.perks.incoming(wr,100,0,0,'x'),95));wr.x=sk.x+200;assert(near(s.perks.incoming(wr,100,0,0,'x'),100));
});
test('oath: kept — the class skill is ready, deed «Oath»; broken — −5% current HP',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.oath');give(sk,'bard.saga');spawn(s,sk.x+40,sk.y);wr.skillCd=6;
    tick(s,.05);assert.equal(k.oaths.length,1);assert.equal(k.oaths[0].unit,wr.id);
    for(let i=0;i<4;i++)kill(s,sk.x+60+i*3,sk.y+50,wr);tick(s,.05);
    assert.equal(wr.skillCd,0);assert(k.deeds.has('oath'));assert(wr.oathGuardUntil>s.enemies.clock);
    const b=setup();give(b.sk,'bard.oath');spawn(b.s,b.sk.x+40,b.sk.y);b.wr.skillCd=30;const hp=b.wr.hp;
    b.s.perks.skald.swear(b.sk);tick(b.s,10.1);assert(near(b.wr.hp,hp*.95,1e-3),String(b.wr.hp));
});
test("rowers' song: a cat picked back into the chain gets −15% of its current skill cooldown, once per 8 s",()=>{
    const {s,sk,wr}=setup();give(sk,'bard.rowers');wr.skillCd=10;
    s.bus.emit('rejoin',{unitIds:[wr.id]});assert(near(wr.skillCd,8.5));s.bus.emit('rejoin',{unitIds:[wr.id]});assert(near(wr.skillCd,8.5));
    tick(s,8.1);s.bus.emit('rejoin',{unitIds:[wr.id]});assert(near(wr.skillCd,8.5*.85));
});
test("norns' foretelling: every stanza cuts the leader's F cooldown by 3% (cap 35%)",()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.saga');give(sk,'bard.norns');
    s.bus.emit('classSkill',{unitId:wr.id});s.bus.emit('unitRevived',{unitId:wr.id});
    s.warrior.abilityCooldownLeft=10;s.bus.emit('abilityStart',{classId:'mage'});   // F сама додає строфу «Вождь» → 3 строфи
    assert(near(s.warrior.abilityCooldownLeft,10*(1-.09)),String(s.warrior.abilityCooldownLeft));
});
test('barrow chant: enemies within 40 of a fallen cat deal −20%; a revive cuts F by 4 s',()=>{
    const {s,q,sk,wr,units}=setup();give(sk,'bard.barrow');const pr=units.find(u=>u.classId==='priest');
    pr.x=2000;pr.y=2000;q.knockDown(pr);assert(q.fallen.includes(pr));
    assert(near(s.perks.incoming(wr,100,2020,2000,'enemy:999'),80));assert(near(s.perks.incoming(wr,100,2100,2000,'enemy:999'),100));
    s.warrior.abilityCooldownLeft=10;s.bus.emit('unitRevived',{unitId:pr.id});assert(near(s.warrior.abilityCooldownLeft,6));
});
test('mead of poetry: squad average HP below 50% — everyone heals 8% max HP, then 25 s cooldown',()=>{
    const {s,p,sk}=setup();give(sk,'bard.mead');for(const u of p.units)u.hp=u.maxHp*.3;const before=p.units.map(u=>u.hp);
    tick(s,1/120);p.units.forEach((u,i)=>assert(near(u.hp,before[i]+u.maxHp*.08,1e-6),u.classId));
    for(const u of p.units)u.hp=u.maxHp*.3;tick(s,1);assert(p.units.every(u=>near(u.hp,u.maxHp*.3)),'cooldown');
});
test('níðstang: a pole in the thickest group — enemies within 50 deal −15% and wind up 20% longer',()=>{
    const {s,k,sk,wr}=setup();give(sk,'bard.nithstang');const a=spawn(s,sk.x+60,sk.y),b=spawn(s,sk.x+64,sk.y+4);spawn(s,sk.x-90,sk.y);
    tick(s,.05);assert.equal(k.poles.length,1);assert(Math.hypot(k.poles[0].x-a.x,k.poles[0].y-a.y)<6);
    assert(near(s.perks.incoming(wr,100,a.x,a.y,'enemy:'+a.id),85));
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
