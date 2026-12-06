'use strict';
// Бафи воїна (gameplay/warrior-perks.js): стилі АА, лють, автокасти, синергії.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,perkPool,formationStats,PERK_BY_ID,WARRIOR_PERKS,warriorRageMax}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls='mage',roster=['warrior','mage','priest']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId=cls;q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    s.rng.next=()=>.99;                                   // без критів, без хвилі люті й без шансових проків
    const wr=units.find(u=>u.classId==='warrior');if(wr){wr.x=1500;wr.y=1500;}
    return {s,q,p:s.perks,w:s.perks.warrior,h:q.leader,units,wr};
}
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const dealtBy=(s,u)=>{const box={by:{},sum:0};s.bus.on('damage',e=>{if(e.kind==='enemy'&&e.attackerId===(u.id??'leader')){box.by[e.enemyId]=(box.by[e.enemyId]??0)+e.amount;box.sum+=e.amount;}});return box;};
const tick=(s,w,sec)=>{for(let i=0;i<Math.round(sec*120);i++){s.enemies.clock+=1/120;w.update(1/120);s.combat.updateProjectiles(1/120);}};
const aa=(s,u)=>{u.atkCd=0;s.combat.updateUnit(u,0);};
const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
const atk=(q,u)=>core.classStats('warrior').attack*formationStats(q,u).damage;

test('the Warrior gets his own full card pool with three AA styles (no generic card)',()=>{
    const {wr}=setup();const pool=perkPool(wr).map(d=>d.id);
    for(const id of ['warrior.style.whirl','warrior.style.rupture','warrior.style.frenzy','warrior.harden','warrior.warcry','warrior.bladestorm','warrior.undying','warrior.leap','warrior.guardian'])assert(pool.includes(id),id);
    assert(!pool.includes('generic.damage'));
});
test('leader warrior: no AA styles and no Deployment-only cards (he keeps the sweeping slash)',()=>{
    const {h}=setup('warrior',['mage']);const pool=perkPool(h).map(d=>d.id);
    for(const id of ['warrior.style.whirl','warrior.leap','warrior.guardian'])assert(!pool.includes(id),id);
    assert(pool.includes('warrior.berserk'));
});
test('whirlwind: hits every enemy around (radius = AA range +25%) for 60%',()=>{
    const {s,q,wr}=setup();give(wr,'warrior.style.whirl');const d=dealtBy(s,wr);
    const list=[[20,0],[-20,0],[0,22]].map(([dx,dy])=>spawn(s,wr.x+dx,wr.y+dy)),far=spawn(s,wr.x+80,wr.y);aa(s,wr);
    for(const e of list)assert(near(d.by[e.id],atk(q,wr)*.6),String(d.by[e.id]));assert(!d.by[far.id]);
});
test('rupture: the crack hits everyone on the line ahead for 90%; attack speed −20%',()=>{
    const {s,q,wr}=setup();const r0=formationStats(q,wr).rate;give(wr,'warrior.style.rupture');
    assert(near(formationStats(q,wr).rate/r0,1/1.2,1e-9));
    const d=dealtBy(s,wr),a=spawn(s,wr.x+15,wr.y),b=spawn(s,wr.x+50,wr.y+3),side=spawn(s,wr.x+30,wr.y+40);aa(s,wr);
    assert(near(d.by[a.id],atk(q,wr)*.9));assert(near(d.by[b.id],atk(q,wr)*.9));assert(!d.by[side.id],'off the line');
});
test('frenzy: each hit in a row adds attack speed (max 5), stacks burn out after 2 s',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.style.frenzy');spawn(s,wr.x+15,wr.y);const r0=formationStats(q,wr).rate;
    for(let i=0;i<7;i++)aa(s,wr);assert.equal(wr.wf.frenzy,5);assert(near(formationStats(q,wr).rate/r0,1.4,1e-9));
    tick(s,w,2.1);assert.equal(wr.wf.frenzy,0);assert(near(formationStats(q,wr).rate,r0,1e-9));
});
test('hardening: each Rage stack cuts incoming damage by 1%',()=>{
    const hit=perk=>{const {q,wr}=setup();if(perk)give(wr,'warrior.harden');wr.warriorStacks=10;const hp=wr.hp;q.damageUnit(wr,20,'direct');return hp-wr.hp;};
    assert(near(hit(true)/hit(false),.9,1e-9),String(hit(true)/hit(false)));
});
test('relentless: Rage cap +2; the passive stacks up to it',()=>{
    const {q,wr}=setup();give(wr,'warrior.relentless');assert.equal(warriorRageMax(wr),12);
    for(let i=0;i<20;i++){wr.hurtGrace=0;q.damageUnit(wr,1,'direct');}assert.equal(wr.warriorStacks,12);
});
test('bloodthirst: AA heals for 2% of damage; finisher: +20% vs enemies below 30% HP',()=>{
    const {s,q,wr}=setup();give(wr,'warrior.bloodthirst');give(wr,'warrior.finisher');wr.hp=50;
    const e=spawn(s,wr.x+15,wr.y),d=dealtBy(s,wr);aa(s,wr);const first=d.by[e.id];assert(near(first,atk(q,wr)),String(first));assert(wr.hp>50,'healed');
    e.hp=e.maxHp*.2;const before=d.by[e.id];aa(s,wr);assert(near(d.by[e.id]-before,atk(q,wr)*1.2),String(d.by[e.id]-before));
});
test('berserk: +4% damage and attack speed for every 10% of missing HP',()=>{
    const {q,wr}=setup();const d0=formationStats(q,wr).damage,r0=formationStats(q,wr).rate;give(wr,'warrior.berserk');wr.hp=wr.maxHp*.45;
    assert(near(formationStats(q,wr).damage/d0,1.2,1e-9));assert(near(formationStats(q,wr).rate/r0,1.2,1e-9));
});
test('war cry: slows enemies within 60, exposes them to +15% damage from everyone, +3 Rage',()=>{
    const {s,p,w,wr}=setup();give(wr,'warrior.warcry');const e=spawn(s,wr.x+30,wr.y);tick(s,w,1/120);
    assert(e.slowTime>0&&e.slowMult<=.6+1e-9);assert.equal(wr.warriorStacks,3);
    assert(near(p.enemyDamageMult(e,{id:'x',classId:'mage'},'ranged'),1.15,1e-9));
});
test('leap (Deployment only): lands at the farthest enemy within 120, 150% around and stun',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.leap');const d=dealtBy(s,wr);const a=spawn(s,wr.x+30,wr.y),b=spawn(s,wr.x+110,wr.y);
    tick(s,w,1/120);assert(!d.by[b.id],'not deployed');
    wr.mode='hold';tick(s,w,1/120);assert(Math.hypot(wr.x-b.x,wr.y-b.y)<15,'landed');assert(near(d.by[b.id],atk(q,wr)*1.5));assert(b.slowMult<=.05);assert(!d.by[a.id]);
});
test('bladestorm: at full Rage spends it all and spins for 3 s',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.bladestorm');const e=spawn(s,wr.x+20,wr.y),d=dealtBy(s,wr);wr.warriorStacks=10;
    tick(s,w,1/120);assert.equal(wr.warriorStacks,0);tick(s,w,3);
    assert(near(d.by[e.id],atk(q,wr)*.4*10,1e-3),String(d.by[e.id]/atk(q,wr)));assert(!(wr.wf.storm>0));
});
test('throwing axe: hits the farthest enemy within 150 for 150% and stuns',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.axe');const a=spawn(s,wr.x+40,wr.y-40),b=spawn(s,wr.x+140,wr.y+30),d=dealtBy(s,wr);
    tick(s,w,1);assert(near(d.by[b.id],atk(q,wr)*1.5),String(d.by[b.id]));assert(b.slowMult<=.05);
});
test('ground slam: shockwave around for 120% every 15 s',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.slam');const e=spawn(s,wr.x+30,wr.y),d=dealtBy(s,wr);
    tick(s,w,14.9);assert(!d.by[e.id]);tick(s,w,.2);assert(near(d.by[e.id],atk(q,wr)*1.2));
});
test('wave of wrath: the Rage wave deals +30% damage and is 50% longer',()=>{
    const {s,wr}=setup();give(wr,'warrior.wrathwave');spawn(s,wr.x+20,wr.y);wr.warriorStacks=10;s.rng.next=()=>0;
    assert(s.passives.warriorWave(wr,10));const wv=s.passives.waves.at(-1);
    assert(near(wv.damage,10*core.CLASS_PASSIVES.warrior.damage*1.3));assert(near(wv.length,core.CLASS_PASSIVES.warrior.length*1.5));
});
test('under the banner: leader F → +5 Rage and +20% damage for 6 s',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.banner');const d0=formationStats(q,wr).damage;s.bus.emit('abilityStart',{classId:'mage'});
    assert.equal(wr.warriorStacks,5);assert(near(formationStats(q,wr).damage/d0,1.2,1e-9));tick(s,w,6.1);assert(near(formationStats(q,wr).damage,d0,1e-9));
});
test('carnage: a kill gives a Rage stack (by chance)',()=>{
    const {s,wr}=setup();give(wr,'warrior.carnage');s.rng.next=()=>.1;const e=spawn(s,wr.x+15,wr.y,1);aa(s,wr);assert(e.dead);assert.equal(wr.warriorStacks,1);
});
test('vanguard: taunts nearby enemies and gains a 5% HP shield',()=>{
    const {s,w,wr}=setup();give(wr,'warrior.guardian');const e=spawn(s,wr.x+30,wr.y);tick(s,w,1/120);
    assert.equal(e.targetUnitId,wr.id);assert(near(wr.fieldShield,wr.maxHp*.05));
});
test('undying: a lethal hit leaves 1 HP, 3 s at ≥1 HP, then heals 10%; cooldown 90 s',()=>{
    const {s,q,w,wr}=setup();give(wr,'warrior.undying');q.damageUnit(wr,9999,'direct');assert.equal(wr.hp,1);assert.notEqual(wr.mode,'down');
    wr.hurtGrace=0;q.damageUnit(wr,9999,'direct');assert.equal(wr.hp,1);
    tick(s,w,3.1);assert(wr.hp>1+wr.maxHp*.09,String(wr.hp));
    wr.hurtGrace=0;q.damageUnit(wr,9999,'direct');assert(wr.hp<=0||wr.mode==='down','cooldown');
});
test('dossier: rage line shows the raised cap',()=>{
    const {q,wr}=setup();give(wr,'warrior.relentless');wr.warriorStacks=4;wr.warriorHurtAt=0;const st=core.effectiveStats?.(q,wr);
    if(st)assert(JSON.stringify(st).includes('4/12'));
});
// ─────────── арт pixelfx (hawk_*): лише малювання, розмір збігається з ігровим ───────────
const arts=w=>w.waves.filter(v=>v.kind==='art');
test('warrior perk art: slam, war cry, leap and vanguard spawn pixelfx effects sized to their gameplay radius',()=>{
    const A=core.WARRIOR_ART;assert(A,'WARRIOR_ART exported');
    {const {s,w,wr}=setup();give(wr,'warrior.slam');spawn(s,wr.x+30,wr.y);tick(s,w,15.05);const v=arts(w).find(v=>v.key==='hawk_slam');assert(v,'slam art');assert(near(v.scale*A.slam,WARRIOR_PERKS.slam.radius));}
    {const {s,w,wr}=setup();give(wr,'warrior.warcry');spawn(s,wr.x+30,wr.y);tick(s,w,1/120);const v=arts(w).find(v=>v.key==='hawk_warcry');assert(v,'warcry art');assert(near(v.scale*A.warcry,WARRIOR_PERKS.warcry.radius));assert.equal(v.unit,wr.id);}
    {const {s,w,wr}=setup();give(wr,'warrior.guardian');spawn(s,wr.x+30,wr.y);tick(s,w,1/120);const v=arts(w).find(v=>v.key==='hawk_taunt');assert(v,'taunt art');assert(near(v.scale*A.taunt,WARRIOR_PERKS.guardian.radius));}
});
test('warrior AA style art: whirl ring = hit radius, rupture crack = crack length and faces the target; the plain swing is skipped',()=>{
    {const {s,w,wr}=setup();give(wr,'warrior.style.whirl');const ev=[];s.bus.on('attack',e=>ev.push(e));spawn(s,wr.x+20,wr.y);aa(s,wr);const v=arts(w).find(v=>v.key==='hawk_whirl');assert(v);assert(near(v.scale*core.WARRIOR_ART.whirl,v.r));assert.equal(ev.at(-1).style,'whirl');}
    {const {s,w,wr}=setup();give(wr,'warrior.style.rupture');const ev=[];s.bus.on('attack',e=>ev.push(e));spawn(s,wr.x,wr.y+20);aa(s,wr);const v=arts(w).find(v=>v.key==='hawk_rupture');assert(v);assert(near(v.scale*core.WARRIOR_ART.rupture,WARRIOR_PERKS.rupture.length));assert(near(v.angle,Math.PI/2,1e-6));assert.equal(ev.at(-1).style,'rupture');}
    {const {s,wr}=setup();give(wr,'warrior.style.frenzy');const ev=[];s.bus.on('attack',e=>ev.push(e));spawn(s,wr.x+15,wr.y);aa(s,wr);assert.equal(ev.at(-1).style,'frenzy');}
});
test('warrior art waves live exactly as long as their clip and then disappear',()=>{
    const {s,w,wr}=setup();give(wr,'warrior.slam');spawn(s,wr.x+30,wr.y);tick(s,w,15.05);const v=arts(w).find(v=>v.key==='hawk_slam');
    const ms=(typeof core.VFX_CLIPS!=='undefined'?core.VFX_CLIPS:null)?.hawk_slam?.ms;if(ms)assert(near(v.max,ms/1000));
    tick(s,w,v.max+.05);assert(!arts(w).includes(v));
});
test('warrior pixelfx clips are imported: every hawk_* key has frames, a layout and a pivot',()=>{
    const boot=fs.readFileSync(require('node:path').join(__dirname,'../src/engine/bootstrap-assets.js'),'utf8');
    const clips=JSON.parse(boot.match(/var VFX_CLIPS = (.*);/)[1]),lay=JSON.parse(boot.match(/var VFX_LAYOUT = (.*);/)[1]);
    for(const n of ['cleave','frenzy','whirl','bladestorm','rupture','warcry','rage','leap','slam','axe','undying','taunt','excalibur','excal_scar','excal_call','excal_aura','wave','wave_holy']){
        const k='hawk_'+n;assert(clips[k]&&clips[k].ends.length>=7,k+' clip');assert(lay[k]&&lay[k].w>0,k+' layout');assert(boot.includes(k+'_0: "__SHADOW_ASSET_vfx/rc3757/'+k+'_0.png__"'),k+' frames');
    }
    assert(clips.hawk_bladestorm.loop&&clips.hawk_undying.loop&&clips.hawk_axe.loop&&clips.hawk_excal_aura.loop&&clips.hawk_wave.loop&&clips.hawk_wave_holy.loop&&!clips.hawk_excalibur.loop,'loops');
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
