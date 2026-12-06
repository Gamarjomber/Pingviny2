'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {Fn,en,createDarkForestArena,createForestWaveArena,forestSegmentDistance,solidContact,ENEMY_DEFS}=require(process.argv[2]);
const rows=[];const ARENA_PACK_SOLIDS=name=>require(process.argv[2]).ARENA_PACK?.[name]?.solids?.length??1;
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function sim(seed,party=4,tactical=false){const a=createDarkForestArena(seed),s=new Fn({...en,tacticalCommand:tactical},a,seed);for(let i=1;i<party;i++)s.squad.addUnit(['knight','warrior','mage','priest','archer','gunner','bard','rogue','swordsman'][i-1]);return s;}
function at(s,x,y){s.squad.leader.x=x;s.squad.leader.y=y;s.setViewport({x:x-320,y:y-180,width:640,height:360});}
let variants=new Set(),layouts=new Set(),typesSeen=new Set();
for(let seed=0;seed<100;seed++)test(`seed ${seed}: reproducible, connected full-width paths and clear POIs`,()=>{
    const a=createDarkForestArena(seed);assert.deepEqual(a,createDarkForestArena(seed));variants.add(a.bossVariant);layouts.add(a.zones.map(z=>`${z.x},${z.y}`).join(';'));
    assert.equal(a.zones.length,8);assert.equal(new Set(a.zones.map(z=>z.id)).size,8);assert.equal(a.zones[7].boss,a.bossVariant);
    assert.equal(a.zones[0].kind,'friendly');assert.equal(a.zones[0].id,'village');assert(a.zones[7].final);assert.equal(a.zones[7].id,'oldtree');
    // RC37.96: зони — арени пака у випадкових прямокутниках; старт біля краю, Прадавнє дерево далеко від старту.
    {const v=a.zones[0].rect;assert(Math.min(v.x,v.y,a.width-v.x-v.w,a.height-v.y-v.h)<=300,'village by an edge');assert(a.spawn.x>v.x-80&&a.spawn.x<v.x+v.w+80&&a.spawn.y>v.y-80&&a.spawn.y<v.y+v.h+80,'spawn in village');}assert(Math.hypot(a.zones[7].x-a.spawn.x,a.zones[7].y-a.spawn.y)>Math.hypot(a.width,a.height)*.4);
    assert.deepEqual(a.zones.filter(z=>z.event).map(z=>z.event).sort(),['elfWish','witchesHut']);
    const inRect=(x,y)=>a.zones.some(z=>x>z.rect.x&&x<z.rect.x+z.rect.w&&y>z.rect.y&&y<z.rect.y+z.rect.h);
    for(const z of a.zones){assert(z.pack&&z.rect.x>=0&&z.rect.y>=0&&z.rect.x+z.rect.w<=a.width&&z.rect.y+z.rect.h<=a.height,z.id+' inside map');
        for(const p of a.zones)if(p!==z)assert(Math.max(p.rect.x-(z.rect.x+z.rect.w),z.rect.x-(p.rect.x+p.rect.w),p.rect.y-(z.rect.y+z.rect.h),z.rect.y-(p.rect.y+p.rect.h))>150,'arenas apart');}
    // Дороги: зв'язний граф; поза аренами — без дерев; кінці дороги — на відкритому краю арени.
    const trees=a.solids.filter(s=>s.type==='tree');
    const reached=new Set(['village']);for(let i=0;i<8;i++)for(const r of a.roads){if(reached.has(r.from))reached.add(r.to);if(reached.has(r.to))reached.add(r.from);}
    assert.equal(reached.size,8);assert(a.roads.length>=7);
    for(const road of a.roads){assert(road.halfWidth>=112);assert.equal(road.gates.length,2);for(let i=1;i<road.points.length;i++){
        const p=road.points[i-1],q=road.points[i],n=Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)/25);
        for(let k=0;k<=n;k++){const t=k/n,x=p.x+(q.x-p.x)*t,y=p.y+(q.y-p.y)*t;if(!inRect(x,y))assert(!solidContact(trees,x,y,100),`tree on road at ${Math.round(x)},${Math.round(y)}`);}
    }}
    for(const s of a.solids){assert(s.kind==='circle'?(Number.isFinite(s.r)&&s.r>0):(s.kind==='rect'&&Number.isFinite(s.w)&&Number.isFinite(s.h)&&s.w>0&&s.h>0),`malformed solid ${s.kind}`);if(s.type)typesSeen.add(s.type);}
    for(const t of ['tree','arena'])assert(a.solids.some(s=>s.type===t),`missing ${t}`);
    for(const s of a.solids){if(s.type==='tree'){assert(s.r<=10&&s.vr>s.r,'small trunk');assert(!inRect(s.x,s.y),'no forest trees inside arenas');}}
    for(const z of a.zones)assert(a.solids.some(s=>s.type==='arena'&&s.zone===z.id)||!ARENA_PACK_SOLIDS(z.pack),z.id+' arena colliders');
    const s=sim(seed,10);for(const u of [s.squad.leader,...s.squad.aliveUnits()])assert(!solidContact(a.solids,u.x,u.y,14));
});
test('100 unique layouts, both boss variants',()=>{assert.equal(layouts.size,100);assert.equal(variants.size,2);});
test('obstacle variety across seeds',()=>{for(const t of ['tree','arena'])assert(typesSeen.has(t),`${t} never appeared`);});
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
