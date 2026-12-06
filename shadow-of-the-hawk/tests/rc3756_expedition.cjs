'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {Fn,en,createDarkForestArena,createForestWaveArena}=require(process.argv[2]);
const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
const input={x:0,y:0,aimX:0,aimY:0,brake:true,dash:false,ability:false};
const sim=()=>new Fn({...en,tacticalCommand:false},createDarkForestArena(123),123);
// RC37.95: мапа більша (5200×3200), зони розкидані випадково — маршрут до 5:30 з 10:00 експедиції.
test('500 seeds: estimated travel fits <=7 minutes at effective 45 units/s',()=>{let values=[];for(let i=0;i<500;i++){const a=createDarkForestArena(i);assert(a.estimatedTravelSeconds<=420,`${i}: ${a.estimatedTravelSeconds}`);values.push(a.estimatedTravelSeconds);}values.sort((a,b)=>a-b);console.log(JSON.stringify({min:values[0],median:values[250],max:values[499],samples:values.length}));});
test('deadline ends expedition at exactly 600 active seconds',()=>{const s=sim();let reason;s.bus.on('gameOver',e=>reason=e.reason);s.time=600-1/120;s.update(1/120,input);assert(s.gameOver);assert(s.expeditionExpired);assert.equal(s.time,600);assert.equal(reason,'forestDeadline');s.update(1,input);assert.equal(s.time,600);});
test('wave laboratory does not have deadline',()=>{const s=new Fn({...en,tacticalCommand:false},createForestWaveArena(),1);s.time=600-1/120;s.autoSpawn=false;s.update(1/120,input);assert(!s.expeditionExpired);assert(!s.gameOver);});
test('visited POI and boss-kill counters track distinct IDs',()=>{const s=sim(),z=s.arena.zones[1];s.squad.leader.x=z.x;s.squad.leader.y=z.y;s.autoSpawn=false;s.update(1/120,input);assert(s.expeditionVisited.has(z.id));s.bus.emit('enemyDied',{x:z.x,y:z.y,defId:z.boss});s.bus.emit('enemyDied',{x:z.x,y:z.y,defId:z.boss});assert.equal(s.expeditionBossKills.size,1);});
test('no repeated automatic encounters in spent territory',()=>{const s=sim(),z=s.arena.zones[1],d=s.director;Object.assign(s.squad.leader,{x:z.x,y:z.y});s.setViewport({x:z.x-320,y:z.y-180,width:640,height:360});d.wait=0;d.update(1/120);assert(s.enemies.list.length>0);assert(d.clearedTerritories.has(z.id));s.enemies.clear();d.phase='exploration';d.wait=0;s.time=100;d.update(1);assert.equal(s.enemies.list.length,0);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));for(const r of rows)console.log(r.name,r.pass?'PASS':r.error);if(rows.some(r=>!r.pass))process.exitCode=1;
