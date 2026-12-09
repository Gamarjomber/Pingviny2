'use strict';
// VFX мага з pixelfx (кліпи pyre_*, ../pixelfx/src/fx/pyre/*): імпорт кліпів, життя візуальних слідів, нові події
// (спалах підпалу Хаосу, Нагнітання, вибух Поширення, окремий вибух фенікса). Візуально не перевіряє.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,perkState,perkApply,MAGE_FX_LIFE}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(roster=['knight','mage']){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    const q=s.squad;q.leader.classId='knight';q.leader.id='leader';const units=roster.map(c=>q.addUnit(c));
    const ps=s.passives;ps.update=()=>{};ps.incoming=(u,d)=>d;
    return {s,q,m:s.perks.mage,mg:units.find(u=>u.classId==='mage')};
}
const spawn=(s,x,y,hp=5000)=>{const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=hp;e.state='recover';e.hitCd=99;s.enemies.rebuildGrid();return e;};
const give=(u,id,n=1)=>{perkState(u);for(let i=0;i<n;i++)perkApply(u,id);};
const root=path.join(__dirname,'..'),boot=fs.readFileSync(path.join(root,'src','engine','bootstrap-assets.js'),'utf8');
const clips=JSON.parse(boot.match(/var VFX_CLIPS = (.*);/)[1]),lay=JSON.parse(boot.match(/var VFX_LAYOUT = (.*);/)[1]);
const render=fs.readFileSync(path.join(root,'src','rendering','perk-effects.js'),'utf8');
const body=render.slice(render.indexOf('function drawMagePerks'),render.indexOf('// Самурай: удари'));
const used=[...new Set([...body.matchAll(/(?:once|loop)\((?:fxArt|art), '([a-z_]+)'/g)].map(m=>'pyre_'+m[1]))];

test('every pyre clip the mage draws is imported with frames and a layout',()=>{
    assert(used.length>=20,'clips used: '+used.length);
    for(const k of used){assert(clips[k]&&clips[k].ends.length>=6,k+' clip');assert(lay[k]&&lay[k].w>0,k+' layout');assert(boot.includes(k+'_0: "__SHADOW_ASSET_vfx/rc3757/'+k+'_0.png__"'),k+' frames');}
});
test('the old mage art is gone from the perk drawing except the Phoenix Vortex (mage_tornado)',()=>{
    for(const k of ['flame_pillar','meteor_strike','mage_breath','fire_shield','wax_pentagram'])assert(!body.includes(k),k);
    assert(!body.includes("VfxScaled(fxArt, 'orb'")&&!body.includes("VfxScaled(art, 'orb'"),'orb sprite');
    assert(body.includes("'mage_tornado'"));
});
test('every mage blast lives exactly as long as its clip (within a frame)',()=>{
    const clipOf={pillar:'pillar',orb:'orb_burst',ignite:'ignite',pressure:'pressure',charm:'charm_hit',spread:'spread',ring:'fervor',phoenix:'rebirth',phoenixBurst:'phoenix_burst',burst:'salamander_burst',meteor:'meteor_impact',jump:'wisp_jump'};
    for(const [kind,clip] of Object.entries(clipOf))assert(Math.abs(MAGE_FX_LIFE[kind]-clips['pyre_'+clip].ms/1000)<.034,kind+' '+MAGE_FX_LIFE[kind]+' vs '+clips['pyre_'+clip].ms);
    assert(Math.abs(clips.pyre_pentagram.ms/1000-core.MAGE_FIRE.ritual.life)<.034,'pentagram = ritual life');
});
test('Chaos flashes an ignite only on an enemy that was not burning yet',()=>{
    const {s,m,mg}=setup();give(mg,'mage.chaos');s.rng.next=()=>0;const e=spawn(s,700,500);
    m.chaos(mg,e);assert.equal(m.blasts.filter(b=>b.kind==='ignite').length,1);assert.equal(m.blasts[0].enemy,e);
    m.chaos(mg,e);assert.equal(m.blasts.filter(b=>b.kind==='ignite').length,1,'already burning: no second flash');
});
test('Pressure shows a flash on the mage when it cuts cooldowns, once per second',()=>{
    const {m,mg}=setup();give(mg,'mage.pressure');m.onCrit(mg);m.onCrit(mg);
    const f=m.blasts.filter(b=>b.kind==='pressure');assert.equal(f.length,1);assert.equal(f[0].unit,mg);
});
test('Spread leaves its own burst (no generic fire field effect); the phoenix burst is told apart from the salamander one',()=>{
    const {s,m,mg}=setup();give(mg,'mage.spread');const e=spawn(s,700,500);spawn(s,710,500);s.enemies.burn(e);
    let generic=0;m.fx=()=>{generic++;};m.onEnemyKilled(e);
    assert.equal(m.blasts.filter(b=>b.kind==='spread').length,1);assert.equal(generic,0);
    give(mg,'mage.phoenix');m.startPhoenix(mg);m.phoenixBurst(mg);
    assert(m.blasts.some(b=>b.kind==='phoenixBurst'));assert(!m.blasts.some(b=>b.kind==='burst'));
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(r=>!r.pass))process.exitCode=1;
