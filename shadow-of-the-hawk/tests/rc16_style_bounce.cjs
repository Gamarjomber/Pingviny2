'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{Fn,en}=require(process.argv[2]);
const rows=[];
function test(name,fn){try{rows.push({name,pass:true,...fn()});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function setup(){const s=new Fn({...en},{width:5000,height:5000,solids:[{kind:'rect',x:510,y:100,w:25,h:1000}],spawn:{x:500,y:500,heading:0}},123);s.autoSpawn=false;return s;}
function hit(s,angle=90,fresh=true){const q=s.squad,h=q.leader;if(fresh)q.bounceLeft=0;h.x=504;h.y=500;h.heading=(90-angle)*Math.PI/180;h.speed=63;q.resolveLeaderCollisions();}
for(const angle of [44,45,90])test('physical contact awards no style '+angle,()=>{const s=setup();for(let i=0;i<5;i++){s.time=i*3;hit(s,angle);}assert.equal(s.trance.value,0);assert.equal(s.trance.score,0);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));if(rows.some(r=>!r.pass))process.exitCode=1;
