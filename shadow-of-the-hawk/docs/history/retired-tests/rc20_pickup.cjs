'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
const rows=[],dt=1/120;
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}console.log(JSON.stringify(rows.at(-1)));}
function setup(n=3){const s=new Fn({...en,leaderSpeed:63,naturalMode:1,unitSpacing:20.5},{width:5000,height:5000,solids:[],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;['warrior','swordsman','rogue'].slice(0,n).forEach(c=>s.squad.addUnit(c));return s.squad;}
const input={targetAngle:0,turnAxis:0,brake:false,dash:false,ability:false};
function pickup(q,g=q.groups[0]){g.pendingJoin=true;q.checkRejoin(false);assert(!q.groups.includes(g));}
test('only successful rejoin starts boost',()=>{const q=setup();assert.equal(q.pickupBoostLeft,0);assert(q.splitAt(1));assert.equal(q.pickupBoostLeft,0);let g=q.groups[0];g.pendingJoin=true;let orig=q.joinSlots.bind(q);q.joinSlots=()=>[];q.checkRejoin(false);assert.equal(q.pickupBoostLeft,0);q.joinSlots=orig;pickup(q,g);assert.equal(q.pickupBoostLeft,.65);});
test('multiple pickups refresh, never stack',()=>{const q=setup();q.splitAt(1);pickup(q);q.pickupBoostLeft=.12;pickup(q);assert.equal(q.pickupBoostLeft,.65);});
test('cruise speed increases then returns to baseline',()=>{const q=setup();q.splitAt(1);pickup(q);q.leader.speed=63;let peak=0;for(let i=0;i<240;i++){q.update(dt,input);peak=Math.max(peak,q.leader.speed);}assert(peak>70&&peak<=73.01,peak);assert.equal(q.pickupBoostLeft,0);assert(Math.abs(q.leader.speed-63)<.1,q.leader.speed);return{peak,end:q.leader.speed};});
test('manual brake overrides pickup',()=>{const q=setup(0);q.pickupBoostLeft=.65;q.leader.speed=63;for(let i=0;i<50;i++)q.update(dt,{...input,brake:true});assert(q.leader.speed<40,q.leader.speed);});
test('dash not multiplied by pickup',()=>{const q=setup(0);q.pickupBoostLeft=.65;q.update(dt,{...input,dash:true});assert(Math.abs(q.leader.speed-63*q.cfg.dashSpeedMult)<1e-8,q.leader.speed);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
