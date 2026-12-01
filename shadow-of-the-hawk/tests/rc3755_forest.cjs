'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {Fn,en,createDarkForestArena,createForestWaveArena,forestSegmentDistance,solidContact,ENEMY_DEFS}=require(process.argv[2]);
const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function sim(seed,party=4,tactical=false){const a=createDarkForestArena(seed),s=new Fn({...en,tacticalCommand:tactical},a,seed);for(let i=1;i<party;i++)s.squad.addUnit(['knight','warrior','mage','priest','archer','gunner','bard','rogue','swordsman'][i-1]);return s;}
function at(s,x,y){s.squad.leader.x=x;s.squad.leader.y=y;s.setViewport({x:x-320,y:y-180,width:640,height:360});}
let variants=new Set(),layouts=new Set(),typesSeen=new Set();
for(let seed=0;seed<100;seed++)test(`seed ${seed}: reproducible, connected full-width paths and clear POIs`,()=>{
    const a=createDarkForestArena(seed);assert.deepEqual(a,createDarkForestArena(seed));variants.add(a.bossVariant);layouts.add(a.zones.map(z=>`${z.x},${z.y}`).join(';'));
    assert.equal(a.zones.length,8);assert.equal(new Set(a.zones.map(z=>z.id)).size,8);assert.equal(a.zones[7].boss,a.bossVariant);
    assert.equal(a.zones[0].kind,'friendly');assert(a.spawn.x<a.width*.25&&a.zones[7].x>a.width*.75);
    for(const z of a.zones){assert(z.building,z.id+' building');for(const p of a.zones)if(p!==z)assert(Math.hypot(z.x-p.x,z.y-p.y)>z.r+p.r+100);}
    // Roads stay clear of trees; a POI building at the end of a road is intentional; zone walls leave a gap where a road enters.
    const nonBuilding=a.solids.filter(s=>s.type!==`building`&&s.type!==`wall`),walls=a.solids.filter(s=>s.type===`wall`);
    const reached=new Set(['village']);for(let i=0;i<8;i++)for(const r of a.roads){if(reached.has(r.from))reached.add(r.to);if(reached.has(r.to))reached.add(r.from);}
    assert.equal(reached.size,8);assert(a.roads.length>=8);
    for(const road of a.roads){assert(road.halfWidth>=112);for(let i=1;i<road.points.length;i++){
        const p=road.points[i-1],q=road.points[i],n=Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)/25);
        for(let k=0;k<=n;k++){const t=k/n,x=p.x+(q.x-p.x)*t,y=p.y+(q.y-p.y)*t;assert(!solidContact(nonBuilding,x,y,100));assert(!solidContact(walls,x,y,24),`road through a wall at ${Math.round(x)},${Math.round(y)}`);}
    }}
    // Every obstacle is a well-formed collider. Glade: only trees with a small trunk collider (crown vr is drawing only), buildings and walls of built-up zones.
    for(const s of a.solids){assert(s.kind==='circle'?(Number.isFinite(s.r)&&s.r>0):(s.kind==='rect'&&Number.isFinite(s.w)&&Number.isFinite(s.h)&&s.w>0&&s.h>0),`malformed solid ${s.kind}`);if(s.type)typesSeen.add(s.type);}
    for(const t of ['tree','wall','building'])assert(a.solids.some(s=>s.type===t),`missing ${t}`);
    for(const s of a.solids){assert(['tree','wall','building',undefined].includes(s.type),'no other obstacles: '+s.type);if(s.type==='tree')assert(s.r<=10&&s.vr>s.r,'small trunk');}
    assert.deepEqual([...new Set(walls.map(w=>w.zone))].sort(),['abandonedPost','banditCamp','cemetery','village']);
    const s=sim(seed,10);for(const u of [s.squad.leader,...s.squad.aliveUnits()])assert(!solidContact(a.solids,u.x,u.y,14));
});
test('100 unique layouts, both boss variants',()=>{assert.equal(layouts.size,100);assert.equal(variants.size,2);});
test('obstacle variety across seeds',()=>{for(const t of ['tree','wall','building'])assert(typesSeen.has(t),`${t} never appeared`);});
for(const tactical of [false,true])for(const party of [4,10])test(`${tactical?'Tactical':'Classic'}, ${party}: group local, safe, finite, recovery, boss stable`,()=>{
    const s=sim(123+party,party,tactical),d=s.director,a=s.arena;
    d.update(60);assert.equal(s.enemies.list.length,0);assert.equal(d.phase,'exploration');
    let total=0;
    for(const z of a.zones.filter(z=>z.kind!=='friendly')){
        at(s,z.x,z.y);s.enemies.clear();
        const n=d.launch(z);total+=n;assert(n>0,z.id+' no encounter');
        const ids=new Set(s.enemies.list.map(m=>m.encounterId));assert.equal(ids.size,1);
        const territory=new Set(s.enemies.list.map(m=>m.homeZone));assert.equal(territory.size,1);
        for(const m of s.enemies.list){const def=ENEMY_DEFS[m.defId],v=s.spawnRect();assert(s.forestPool(m.x,m.y).includes(m.defId));assert(!def.bossTier);assert(!s.forestSafe(m.x,m.y,def.radius));assert(!solidContact(a.solids,m.x,m.y,def.radius));assert([s.squad.leader,...s.squad.aliveUnits()].every(u=>Math.hypot(u.x-m.x,u.y-m.y)>def.radius+s.cfg.leaderRadius+28));assert(m.dropLeft===.9||m.x<v.x||m.x>v.x+v.w||m.y<v.y||m.y>v.y+v.h);}
        if(s.enemies.list.some(m=>m.defId==='wildBoar'))assert.equal(n,1);
        const original=s.enemies.list.length;d.update(30);assert.equal(s.enemies.list.length,original);assert.equal(d.phase,'encounter');s.enemies.clear();d.update(.1);assert.equal(d.phase,'recovery');d.update(5);assert.equal(s.enemies.list.length,0);assert.equal(d.phase,'recovery');
    }
    assert(total>0);s.enemies.clear();for(const z of a.zones.filter(z=>z.boss)){
        at(s,z.x-z.r-100,z.y);s.spawnForestBoss();const m=s.enemies.list.find(m=>m.homeZone===z.id);assert(m,z.id);assert.equal(m.defId,z.boss);assert.equal(m.maxHp,Math.round(ENEMY_DEFS[z.boss].maxHp*Math.max(1,party/4)));s.spawnForestBoss();assert.equal(s.enemies.list.filter(m=>m.homeZone===z.id).length,1);s.enemies.clear();s.spawnForestBoss();assert.equal(s.enemies.list.length,0);
    }
});
test('legacy wave lab remains separate',()=>{const a=createForestWaveArena(),s=new Fn({...en},a,1);assert(!s.director);assert.equal(a.zones[0].x,640);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(`${rows.filter(r=>r.pass).length}/${rows.length} passed`);for(const r of rows.filter(r=>!r.pass))console.log(r.name,r.error);if(rows.some(r=>!r.pass))process.exitCode=1;
