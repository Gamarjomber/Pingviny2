'use strict';
// Вкладка дев-панелі «Скіли й бафи» (gameplay/skill-tuning.js): реєстр усіх чисел, перевизначення під час гри, скидання, JSON.
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,HERO_CLASSES,SKILL_TUNING,setSkillTuning,resetSkillTuning,resetAllSkillTuning,exportSkillTuning,importSkillTuning,skillTuningValue,perkN,perkState,perkApply,LEADER_ARTS,CLASS_PASSIVES,KNIGHT_PERKS,MAGE_FIRE,LEADER_ABILITIES}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}finally{resetAllSkillTuning();}}
function setup(cls='archer'){
    const s=new Fn({...en,tacticalCommand:false},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;
    s.squad.leader.classId=cls;s.squad.leader.id='leader';return s;
}

test('registry covers every class: F and passive for all, AA styles and perks for mage and knight, plus a common section',()=>{
    assert.deepEqual(SKILL_TUNING.skipped,[],'no parameter is stuck in a frozen table');
    const has=(cls,sub)=>SKILL_TUNING.params.some(p=>p.cls===cls&&p.sub===sub);
    for(const cls of Object.keys(HERO_CLASSES)){assert(has(cls,'f'),cls+' F');assert(has(cls,'passive'),cls+' passive');}
    for(const cls of ['mage','knight']){assert(has(cls,'aa'),cls+' aa');assert(has(cls,'perk'),cls+' perk');}
    assert(SKILL_TUNING.params.some(p=>p.cls==='*'),'common');
    const ids=SKILL_TUNING.params.map(p=>p.id);assert.equal(new Set(ids).size,ids.length,'unique ids');
    for(const id of ['LEADER_ABILITIES.archer.cd','LEADER_ARTS.bard.waves','CLASS_PASSIVES.rogue.every','KNIGHT_PERKS.quake.kick','MAGE_FIRE.castRange','PERK_DEFS.knight.forge.n.3','PERK_DEFS.generic.damage.n.1','CLASS_SKILLS.mage.cd'])assert(ids.includes(id),id);
});
test('defaults are the untouched code values',()=>{
    assert.equal(skillTuningValue('LEADER_ABILITIES.archer.cd'),15);assert.equal(skillTuningValue('KNIGHT_PERKS.quake.kick'),40);
    assert.equal(skillTuningValue('PERK_DEFS.knight.forge.n.3'),150);assert.equal(skillTuningValue('MAGE_FIRE.castRange'),260);
    for(const p of SKILL_TUNING.params)assert.equal(p.obj[p.key],p.def,p.id);
});
test('override applies to the running game at once (F cooldown) and reset restores it',()=>{
    const s=setup('archer'),base=s.warrior.abilityCooldown;assert(Math.abs(base-15)<1e-9,String(base));
    setSkillTuning('LEADER_ABILITIES.archer.cd',5);assert.equal(LEADER_ABILITIES.archer.cd,5);assert(Math.abs(s.warrior.abilityCooldown-5)<1e-9);
    s.warrior.abilityCooldownLeft=0;
    for(let i=0;i<3;i++)s.update(1/120,{orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:true});
    assert(s.warrior.abilityCooldownLeft>0&&s.warrior.abilityCooldownLeft<=5+1e-9,'cast uses the overridden cooldown: '+s.warrior.abilityCooldownLeft);
    resetSkillTuning('LEADER_ABILITIES.archer.cd');assert.equal(LEADER_ABILITIES.archer.cd,15);assert(Math.abs(s.warrior.abilityCooldown-15)<1e-9);
});
test('perk rank values and nested tables are overridden live',()=>{
    const s=setup('knight'),u=s.squad.addUnit('knight');perkState(u);perkApply(u,'knight.forge');
    assert.equal(perkN(u,'knight.forge'),80);setSkillTuning('PERK_DEFS.knight.forge.n.1',999);assert.equal(perkN(u,'knight.forge'),999);
    setSkillTuning('LEADER_ARTS.mage.time',12);assert.equal(LEADER_ARTS.mage.time,12);
    setSkillTuning('CLASS_PASSIVES.bard.every',3);assert.equal(CLASS_PASSIVES.bard.every,3);
    setSkillTuning('MAGE_FIRE.castRange',400);assert.equal(MAGE_FIRE.castRange,400);
    assert.equal(setSkillTuning('no.such.param',1),null);assert.equal(setSkillTuning('LEADER_ARTS.mage.time','abc'),null);
});
test('reset all, export and import round-trip only the changed values',()=>{
    setSkillTuning('KNIGHT_PERKS.forge.radius',50);setSkillTuning('CLASS_PASSIVES.priest.every',2);
    const json=exportSkillTuning(),data=JSON.parse(json);assert.deepEqual(data.values,{'KNIGHT_PERKS.forge.radius':50,'CLASS_PASSIVES.priest.every':2});
    resetAllSkillTuning();assert.equal(KNIGHT_PERKS.forge.radius,38);assert.equal(CLASS_PASSIVES.priest.every,5);assert.deepEqual({...SKILL_TUNING.values},{});
    const r=importSkillTuning(json);assert.equal(r.applied,2);assert.deepEqual(r.unknown,[]);assert.equal(KNIGHT_PERKS.forge.radius,50);assert.equal(CLASS_PASSIVES.priest.every,2);
    const r2=importSkillTuning({'LEADER_ARTS.rogue.time':9,'bogus.key':1});assert.equal(KNIGHT_PERKS.forge.radius,38,'replace resets others');assert.equal(LEADER_ARTS.rogue.time,9);assert.deepEqual(r2.unknown,['bogus.key']);
    setSkillTuning('LEADER_ARTS.rogue.time',LEADER_ARTS.rogue.time);setSkillTuning('LEADER_ARTS.rogue.time',5);assert.deepEqual({...SKILL_TUNING.values},{},'setting back to default clears the override');
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));
const failed=rows.filter(r=>!r.pass);if(failed.length){console.error(failed.map(r=>r.name+'\n'+r.error).join('\n'));process.exitCode=1;}
