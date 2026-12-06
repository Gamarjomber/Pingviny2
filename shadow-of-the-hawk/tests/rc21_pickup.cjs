'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
const rows=[],dt=1/120;
// RC37.90: пряме керування (лідер миттєво повертає на курсор, без інерції, гальма й укусу розворотом) — на прохання власника.
// Ці перевірки старої «вальсової» моделі пропускаються з поясненням; нову модель перевіряє tests/rc3790_loot.cjs.
const RC3790_SKIP=/^(manual brake overrides pickup|sharp turning does not get full speed kick)/,RC3790_WHY="RC37.90: Shift is slow time, not a brake; no turn speed loss";
function test(name,fn){if(RC3790_SKIP.test(name)){rows.push({name,pass:true,skipped:true,reason:RC3790_WHY});return;}try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(n=3){const s=new Fn({...en,leaderSpeed:63,naturalMode:1,unitSpacing:20.5},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;['warrior','swordsman','rogue'].slice(0,n).forEach(c=>s.squad.addUnit(c));return s.squad;}
const input={targetAngle:0,turnAxis:0,brake:false,dash:false,ability:false};
function pickup(q,g=q.groups[0]){g.pendingJoin=true;q.checkRejoin(false);assert(!q.groups.includes(g));}
function near(a,b,t=.01){assert(Math.abs(a-b)<=t,`${a} != ${b}`);}
test('only successful rejoin starts momentum',()=>{const q=setup();assert.equal(q.pickupBoostLeft,0);assert(q.splitAt(1));assert.equal(q.pickupBoostLeft,0);let g=q.groups[0];g.pendingJoin=true;let orig=q.joinSlots.bind(q);q.joinSlots=()=>[];q.checkRejoin(false);assert.equal(q.pickupBoostLeft,0);q.joinSlots=orig;pickup(q,g);assert.equal(q.pickupBoostLeft,2.5);assert.equal(q.pickupBonus(),30);});
test('real pickup gives full speed next physical step',()=>{const q=setup();assert(q.splitAt(1));pickup(q);q.leader.speed=63;const x=q.leader.x;q.update(dt,input);near(q.leader.speed,93);near(q.leader.x-x,93*dt);return{firstStepSpeed:q.leader.speed};});
test('successive real pickups add fifteen and refresh',()=>{const q=setup();q.splitAt(1);pickup(q);q.pickupBoostLeft=1.8;pickup(q);assert.equal(q.pickupBoostLeft,2.5);assert.equal(q.pickupBonus(),45);});
test('cap 60 even during long chain of pickups',()=>{const q=setup(0);for(let i=0;i<20;i++)q.grantPickupBoost();assert.equal(q.pickupBonus(),60);q.update(dt,input);near(q.leader.speed,123);return{speed:q.leader.speed};});
test('hold then gradual decay and reset',()=>{const q=setup(0);q.grantPickupBoost();let values=[];for(let i=0;i<420;i++){q.update(dt,input);if([0,119,179,239,299,419].includes(i))values.push({t:(i+1)*dt,speed:q.leader.speed,bonus:q.pickupBonus()});}near(values[1].speed,93);assert(values[3].speed<92&&values[3].speed>63);near(q.leader.speed,63,.1);assert.equal(q.pickupBoostLeft,0);return{values};});
test('late refresh still gives a minimum 30',()=>{const q=setup(0);q.grantPickupBoost();q.pickupBoostLeft=.1;q.grantPickupBoost();assert.equal(q.pickupBonus(),30);});
test('manual brake overrides pickup',()=>{const q=setup(0);q.grantPickupBoost();q.leader.speed=63;for(let i=0;i<50;i++)q.update(dt,{...input,brake:true});assert(q.leader.speed<40,q.leader.speed);});
test('dash not multiplied by pickup',()=>{const q=setup(0);q.grantPickupBoost();q.update(dt,{...input,dash:true});near(q.leader.speed,63*q.cfg.dashSpeedMult);});
test('F cap not increased by pickup',()=>{const q=setup(0);q.grantPickupBoost();q.abilitySpeed=100;for(let i=0;i<100;i++)q.update(dt,input);near(q.leader.speed,100,.5);assert.equal(q.movementCap(),100);});
test('sharp turning does not get full speed kick',()=>{const q=setup(0);q.grantPickupBoost();q.update(dt,{...input,targetAngle:Math.PI});assert(q.leader.speed<63,q.leader.speed);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
