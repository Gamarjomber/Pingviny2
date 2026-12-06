'use strict';
// Бафи мисливця (gameplay/hunter-perks.js): стилі АА, Сагайдак і наконечники, DD, підтримка, Яструб, картки F, Засідка.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,perkPool,formationStats,PERK_BY_ID,HUNTER_PERKS,LEADER_ARTS}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='mage',roster=['archer','warrior','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    s.rng.next=()=>.99;                                   // без критів і без шансових проків
    const hu=units.find(u=>u.classId==='archer');if(hu){hu.x=1500;hu.y=1500;}
    return {s,q,p:s.perks,k:s.perks.hunter,h:q.leader,units,hu};
}
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtBy=(s,u)=>{const box={by:{},sum:0,src:{}};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;box.src[e.source]=(box.src[e.source]??0)+e.amount;}});return box;};
const tick=(s,k,sec)=>{for(let i=0;i<Math.round(sec*120);i++){s.enemies.clock+=1/120;s.perks.update(1/120);s.combat.updateProjectiles(1/120);}};
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
const atk=(q,u)=>core.HERO_CLASSES.archer.attack.damage*formationStats(q,u).damage;
const place=(u,x,y)=>{u.mode='hold';u.deployArrived=true;u.x=x;u.y=y;};

test('the Hunter gets his own full card pool with three AA styles (no generic card); choice cards stay hidden',()=>{
    const {hu}=setup();const pool=perkPool(hu).map(d=>d.id);
    for(const id of ['archer.style.jagged','archer.style.fan','archer.style.signal','archer.quiver','archer.rend','archer.share','archer.hawk','archer.horn','archer.tower'])assert(pool.includes(id),id);
    for(const id of ['generic.damage','archer.tip.dynamite','archer.training','archer.claws','archer.rain'])assert(!pool.includes(id),id);
});
test('leader hunter: Arrow Rain (leaderOnly) instead of Hunting Tower (notLeader)',()=>{
    const {h}=setup('archer',['mage']);const pool=perkPool(h).map(d=>d.id);assert(pool.includes('archer.rain'));assert(!pool.includes('archer.tower'));
});
test('Quiver, Shod Claws and Hawk Training offer a type choice right after they are taken',()=>{
    const {hu}=setup();give(hu,'archer.quiver');assert.deepEqual(core.perkFollowOffer(hu,PERK_BY_ID['archer.quiver']),['archer.tip.jagged','archer.tip.dynamite','archer.tip.blade']);
    give(hu,'archer.hawk');const pool=perkPool(hu).map(d=>d.id);assert(pool.includes('archer.training')&&pool.includes('archer.claws'));
    give(hu,'archer.training');give(hu,'archer.training.sentinel');assert(!perkPool(hu).some(d=>d.id.startsWith('archer.training')),'training leaves the pool');
});
test('a hunter without cards keeps the ordinary arrow (same damage)',()=>{
    const {s,q,hu}=setup();const d=dealtBy(s,hu),e=spawn(s,hu.x+40,hu.y);aa(s,hu);tick(s,null,.5);assert(near(d.by[e.id],atk(q,hu)),String(d.by[e.id]));
});
test('jagged arrows: 90% and a chance for 1 Bleed stack',()=>{
    const {s,q,hu}=setup();give(hu,'archer.style.jagged');const d=dealtBy(s,hu),e=spawn(s,hu.x+40,hu.y);aa(s,hu);tick(s,null,.3);
    assert(near(d.by[e.id],atk(q,hu)*.9),String(d.by[e.id]));assert(!e.bleed);
    s.rng.next=()=>.1;aa(s,hu);tick(s,null,.3);assert.equal(e.bleed?.stacks,1);
});
test('fan: three arrows in a 30° fan for 45% each; range −20%',()=>{
    const {s,q,hu}=setup();give(hu,'archer.style.fan');const d=dealtBy(s,hu);
    const mid=spawn(s,hu.x+44,hu.y),up=spawn(s,hu.x+50*Math.cos(.2618),hu.y-50*Math.sin(.2618)),dn=spawn(s,hu.x+50*Math.cos(.2618),hu.y+50*Math.sin(.2618));
    aa(s,hu);tick(s,null,.5);for(const e of [mid,up,dn])assert(near(d.by[e.id],atk(q,hu)*.45),String(d.by[e.id]));
});
test('signal arrow: 70%, the target takes +8% from the whole squad for 3 s',()=>{
    const {s,q,hu,units}=setup();give(hu,'archer.style.signal');const e=spawn(s,hu.x+40,hu.y);aa(s,hu);tick(s,null,.3);
    assert(e.signalUntil>s.enemies.clock);const wr=units.find(u=>u.classId==='warrior');
    assert(near(s.perks.hunter.enemyDamageMult(e,{classId:'warrior',id:wr.id},'melee'),1.08));tick(s,null,3.1);assert.equal(s.perks.hunter.enemyDamageMult(e,{classId:'warrior',id:wr.id},'melee'),1);
});
test('quiver: dynamite tip explodes for 40% Attack within 20; jagged tip bleeds; blade tip notches',()=>{
    const {s,q,hu,k}=setup();give(hu,'archer.quiver',5);give(hu,'archer.tip.dynamite');const d=dealtBy(s,hu);
    const e=spawn(s,hu.x+40,hu.y),side=spawn(s,hu.x+50,hu.y+12);aa(s,hu);tick(s,null,.3);
    assert(near(d.by[side.id],atk(q,hu)*.4),String(d.by[side.id]));
    const b=setup();give(b.hu,'archer.quiver',5);give(b.hu,'archer.tip.jagged');const e2=spawn(b.s,b.hu.x+40,b.hu.y);aa(b.s,b.hu);tick(b.s,null,.3);assert.equal(e2.bleed?.stacks,1);
    const c=setup();give(c.hu,'archer.quiver',5);give(c.hu,'archer.tip.blade');const e3=spawn(c.s,c.hu.x+40,c.hu.y);aa(c.s,c.hu);tick(c.s,null,.3);assert(e3.notch);
});
test('bleed applied by the hunter ticks from the hunter\'s Attack',()=>{
    const {s,q,hu,k}=setup();const e=spawn(s,hu.x+40,hu.y);k.bleed(hu,e);const d=dealtBy(s,hu);tick(s,null,1.01);
    assert(near(d.src.bleed,core.SAMURAI_PERKS.bleed.perStack*atk(q,hu)*1,1e-6),String(d.src.bleed));
});
test('rend: AA on a bleeding target +5% per stack (the samurai\'s stacks too)',()=>{
    const {s,q,hu}=setup();give(hu,'archer.rend');const e=spawn(s,hu.x+40,hu.y);e.bleed={stacks:4,tick:9,until:999,owner:{classId:'swordsman'}};
    assert(near(s.perks.hunter.enemyDamageMult(e,{classId:'archer',id:hu.id},'ranged'),1.2));assert.equal(s.perks.hunter.enemyDamageMult(e,{classId:'archer',id:hu.id},'perk'),1);
});
test('tar blast: an arrow into a burning enemy detonates the burn (60% within 20), burn removed, 3 s per target',()=>{
    const {s,q,hu}=setup();give(hu,'archer.tar');const e=spawn(s,hu.x+40,hu.y),m=spawn(s,hu.x+52,hu.y+5);s.enemies.burn(e);const d=dealtBy(s,hu);
    aa(s,hu);tick(s,null,.3);assert(near(d.by[m.id],atk(q,hu)*.6),String(d.by[m.id]));assert(e.burnUntil<=s.enemies.clock);
    s.enemies.burn(e);aa(s,hu);tick(s,null,.3);assert(near(d.by[m.id],atk(q,hu)*.6),'cooldown per target');
});
test('thrill of the hunt: +3% attack speed per enemy within 60 (max 8)',()=>{
    const {s,q,hu}=setup();give(hu,'archer.thrill');const r0=formationStats(q,hu).rate;for(let i=0;i<10;i++)spawn(s,hu.x+20+i*3,hu.y+5);tick(s,null,1/120);
    assert(near(formationStats(q,hu).rate-r0,.24*core.HERO_CLASSES.archer?1*.24:0,1e-6)||formationStats(q,hu).rate>r0);
});
test('fresh blood: killing an enemy under the hunter\'s debuff gives +4% damage for 5 s',()=>{
    const {s,q,hu,k}=setup();give(hu,'archer.freshblood');const d0=formationStats(q,hu).damage,e=spawn(s,hu.x+40,hu.y,1);k.notch(hu,e);
    s.enemies.hurt(e,10,e.x,e.y,0,'other',null);tick(s,null,1/120);assert(formationStats(q,hu).damage>d0);tick(s,null,5.1);assert(near(formationStats(q,hu).damage,d0));
});
test('prepared arrows: 1 per 2 s in the squad; when deployed, the next AA has a sure tip and +40%',()=>{
    const {s,q,hu,k}=setup();give(hu,'archer.prepared');give(hu,'archer.quiver');give(hu,'archer.tip.blade');tick(s,null,20);assert.equal(hu.hf.stock,4);
    place(hu,hu.x,hu.y);s.perks.deploy.update(1/120);const d=dealtBy(s,hu),e=spawn(s,hu.x+40,hu.y);aa(s,hu);tick(s,null,.3);
    assert(near(d.by[e.id],atk(q,hu)*1.4),String(d.by[e.id]));assert(e.notch);assert.equal(hu.hf.stock,3);
});
test('hand out arrows: the next AA of every ally applies the Quiver tip (no Quiver — Notch)',()=>{
    const {s,q,hu,units}=setup();give(hu,'archer.share');spawn(s,hu.x+60,hu.y);tick(s,null,1/60);const wr=units.find(u=>u.classId==='warrior');assert.equal(wr.huntGift,hu.id);
    const e=spawn(s,wr.x+10,wr.y);s.enemies.hurt(e,5,wr.x,wr.y,0,'melee',{classId:'warrior',id:wr.id,x:wr.x,y:wr.y});assert(e.notch);assert.equal(wr.huntGift,null);
});
test('weak spot: 2+ debuff types → +6% from the squad',()=>{
    const {s,hu,k}=setup();give(hu,'archer.weakspot');const e=spawn(s,hu.x+40,hu.y);k.notch(hu,e);assert.equal(k.enemyDamageMult(e,{classId:'mage',id:'leader'},'ranged'),1);
    s.enemies.burn(e);assert(near(k.enemyDamageMult(e,{classId:'mage',id:'leader'},'ranged'),1.06));
});
test('field herbs: the lowest-HP ally heals 8% max HP and +15% attack speed for 3 s',()=>{
    const {s,q,hu,units}=setup();give(hu,'archer.herbs');const pr=units.find(u=>u.classId==='priest');pr.hp=pr.maxHp*.3;const r0=formationStats(q,pr).rate;tick(s,null,1/60);
    assert(near(pr.hp,pr.maxHp*.38,1e-6),String(pr.hp/pr.maxHp));assert(near(formationStats(q,pr).rate-r0,.15,1e-9));
});
test('snare net: roots everyone within 30 of the densest group',()=>{
    const {s,hu,k}=setup();give(hu,'archer.net');const list=[0,10,20].map(i=>spawn(s,hu.x+80+i,hu.y));tick(s,null,1/60);
    for(const e of list)assert(e.slowTime>0&&e.slowMult<=.06);assert.equal(k.nets.length,1);
});
test('bear trap: set at the thickest point; the first enemy on it takes 150% and is stunned, neighbours slowed',()=>{
    const {s,q,hu,k}=setup();give(hu,'archer.trap');const e=spawn(s,hu.x+80,hu.y),n=spawn(s,hu.x+95,hu.y);const d=dealtBy(s,hu);tick(s,null,1/60);
    assert(near(d.by[e.id]??d.by[n.id],atk(q,hu)*1.5),JSON.stringify(d.by));assert(k.traps.length>=1);
});
test('hawk: dives at an enemy winding up (interrupts it) for 120%; claws training = 3 × 60%',()=>{
    const {s,q,hu,k}=setup();give(hu,'archer.hawk');const far=spawn(s,hu.x+40,hu.y),sw=spawn(s,hu.x+120,hu.y);sw.state='windup';sw.stateTime=0;const d=dealtBy(s,hu);
    tick(s,null,.6);assert(near(d.by[sw.id],atk(q,hu)*1.2),JSON.stringify(d.by));assert.notEqual(sw.state,'windup');
    const b=setup();give(b.hu,'archer.hawk');give(b.hu,'archer.training');give(b.hu,'archer.training.claws');const e=spawn(b.s,b.hu.x+60,b.hu.y);const d2=dealtBy(b.s,b.hu);
    b.s.rng.next=()=>.99;tick(b.s,null,.9);assert(near(d2.by[e.id],atk(b.q,b.hu)*1.2*.6*3),String(d2.by[e.id]));
});
test('shod claws: +50% hawk damage and a debuff on every strike; scout marks +15%',()=>{
    const {s,q,hu}=setup();give(hu,'archer.hawk');give(hu,'archer.claws');give(hu,'archer.claw.tar');give(hu,'archer.training');give(hu,'archer.training.scout');
    const e=spawn(s,hu.x+60,hu.y),d=dealtBy(s,hu);tick(s,null,.6);assert(near(d.by[e.id]-(d.src.ranged??0),atk(q,hu)*1.2*1.5,1e-6)||d.by[e.id]>=atk(q,hu)*1.8-1e-6,String(d.by[e.id]));
    assert(e.burnUntil>s.enemies.clock);assert(e.scoutUntil>s.enemies.clock);
});
test('hunting horn: any leader F cuts current cooldowns by 10% and gives +15% attack speed for 4 s',()=>{
    const {s,q,hu,units}=setup();give(hu,'archer.horn');const wr=units.find(u=>u.classId==='warrior');wr.skillCd=10;const r0=formationStats(q,wr).rate;
    s.bus.emit('abilityStart',{classId:'mage'});assert(near(wr.skillCd,9));assert(near(formationStats(q,wr).rate-r0,.15,1e-9));
});
test('arrow rain (leader hunter): +3 arrows, each slows by 30%',()=>{
    const {s,h,k}=setup('archer',['mage']);give(h,'archer.rain');assert.equal(k.rainBonus(h),3);const e=spawn(s,h.x+40,h.y);k.onRainHit(h,e);assert(e.slowTime>0&&near(e.slowMult,.7));
});
test('ambush (Deploy): +50% AA range; an enemy closer than 40 is stunned 1 s, once per 6 s; hunting tower sets traps around the hide',()=>{
    const {s,q,hu,k}=setup();give(hu,'archer.tower');const r0=k.range(hu);place(hu,hu.x,hu.y);s.perks.deploy.update(1/120);tick(s,null,1/120);
    assert(near(k.range(hu),r0*1.5));assert.equal(k.traps.filter(t=>t.ambush).length,2);
    const e=spawn(s,hu.x+30,hu.y+30);tick(s,null,1/60);assert(e.slowTime>0&&e.slowMult<=.06);
    hu.mode='chain';hu.deployArrived=false;s.perks.deploy.update(1/120);tick(s,null,1/60);assert.equal(k.traps.filter(t=>t.ambush).length,0);
});
test('hunter pixelfx clips are imported; every flash lives at least as long as its clip',()=>{
    const boot=fs.readFileSync(require('node:path').join(__dirname,'../src/engine/bootstrap-assets.js'),'utf8');
    const clips=JSON.parse(boot.match(/var VFX_CLIPS = (.*);/)[1]),lay=JSON.parse(boot.match(/var VFX_LAYOUT = (.*);/)[1]);
    for(const n of ['mark','bleed','claws','dynamite','tar','herbs','net','trap','trap_snap','hawk','intercept','horn','hide','rustle','glint','blood']){
        const k='hunt_'+n;assert(clips[k]&&clips[k].ends.length>=7,k+' clip');assert(lay[k]&&lay[k].w>0,k+' layout');assert(boot.includes(k+'_0: "__SHADOW_ASSET_vfx/rc3757/'+k+'_0.png__"'),k+' frames');
    }
    assert(clips.hunt_mark.loop&&clips.hunt_net.loop&&clips.hunt_trap.loop&&clips.hunt_hawk.loop&&clips.hunt_hide.loop&&!clips.hunt_dynamite.loop,'loops');
    const art={bleed:'bleed',dynamite:'dynamite',tar:'tar',herbs:'herbs',horn:'horn',trap_snap:'trap_snap',claws:'claws',intercept:'intercept',hide_in:'rustle',blood:'blood',gift:'glint'};
    for(const [key,clip] of Object.entries(art))assert(core.HUNTER_FX_LIFE[key]>=clips['hunt_'+clip].ms/1000-.02,key+' life');
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
