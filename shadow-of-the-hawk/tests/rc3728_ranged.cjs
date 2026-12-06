'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
// Старі механіки бою в грі вимкнено (LEGACY_COMBAT); цей набір перевіряє їхній код, тож вмикає.
Object.assign(require(process.argv[2]).LEGACY_COMBAT,{classSkills:true,sustain:true,catalysts:true,crossfire:true,trance:true,paladinAura:true});

const rows=[];
function test(name,f){try{f();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(cls,held=false){const s=new Fn({...en},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123),q=s.squad,k=s.combat.skills;s.autoSpawn=false;const g=q.addUnit('knight'),u=q.addUnit(cls);if(held)assert(q.splitAt(1));Object.assign(u,{x:700,y:700,skillCd:0,skillProbe:0,hp:30});Object.assign(g,{x:680,y:700,skillCd:10,hp:30});Object.assign(q.leader,{x:670,y:700,skillCd:10,hp:30});return {s,q,k,u,g};}
function spawn(s,x,y){const e=s.enemies.spawn('wolf',x,y);e.hp=e.maxHp=1000;s.enemies.rebuildGrid();return e;}
for(const cls of ['archer','gunner','bard'])for(const held of [false,true])test(cls+' sustain '+(held?'deployed':'mobile'),()=>{const {s,q,k,u,g}=setup(cls,held);spawn(s,770,700);const hp=u.hp,other=g.hp;assert(k.cast(u));assert.equal(u.hp,hp+3);assert.equal(g.hp,other+3);assert(!k.cast(u));assert.equal(u.hp,hp+3);});
test('heal clamps to max and cannot revive',()=>{const {k,u}=setup('archer');u.hp=u.maxHp-1;k.lightSustain(u);assert.equal(u.hp,u.maxHp);u.hp=0;k.lightSustain(u);assert.equal(u.hp,0);});
test('no free heal on failed offensive skill',()=>{const {k,u}=setup('gunner');assert(!k.cast(u));assert.equal(u.hp,30);assert.equal(u.skillCd,0);});
test('distant hunter traps deploy at 80 units, trigger once',()=>{const {s,q,k,u}=setup('archer',true),e=spawn(s,780,700);assert(k.cast(u));const f=k.fields[0];assert.equal(f.x,780);assert.equal(f.traps.length,5);assert(f.traps.every(t=>Math.hypot(t.x-u.x,t.y-u.y)>=80));for(const a of q.aliveUnits())a.skillCd=10;k.update(.11,q.aliveUnits());assert(e.hp<1000);assert.equal(f.traps.filter(t=>t.spent).length,1);const hp=e.hp;k.update(.11,q.aliveUnits());assert.equal(e.hp,hp);});
test('hunter trap placement cannot cross wall or spend cooldown',()=>{const {s,k,u}=setup('archer',true);spawn(s,780,700);s.arena.solids.push({kind:'rect',x:730,y:650,w:10,h:100});assert(!k.cast(u));assert.equal(k.fields.length,0);assert.equal(u.skillCd,0);assert.equal(u.hp,30);});
test('deployed mage fire field centered on remote enemy',()=>{const {s,k,u}=setup('mage',true);spawn(s,790,700);assert(k.cast(u));assert.equal(k.fields[0].x,790);assert.equal(k.fields[0].y,700);});
for(const cls of ['archer','gunner','mage','bard'])test(cls+' distant role art',()=>{const {s,k,u}=setup(cls);const e=spawn(s,765,700);assert(k.roleArt(u,'front',e));assert(k.effects.length);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
