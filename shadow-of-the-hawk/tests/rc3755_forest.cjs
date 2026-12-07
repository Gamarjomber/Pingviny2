'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {Fn,en,createDarkForestArena,createForestWaveArena,forestSegmentDistance,solidContact,ENEMY_DEFS}=require(process.argv[2]);
const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
function sim(seed,party=4,tactical=false){const a=createDarkForestArena(seed),s=new Fn({...en,tacticalCommand:tactical},a,seed);for(let i=1;i<party;i++)s.squad.addUnit(['knight','warrior','mage','priest','archer','gunner','bard','rogue','swordsman'][i-1]);return s;}
function at(s,x,y){s.squad.leader.x=x;s.squad.leader.y=y;s.setViewport({x:x-320,y:y-180,width:640,height:360});}
function verifyClearance(arena) {
    const step=16,radius=16,w=Math.floor(arena.width/step),h=Math.floor(arena.height/step);
    const cells=new Uint8Array(w*h),queue=new Int32Array(w*h);
    for(const solid of arena.solids){
        const left=solid.kind==='circle'?solid.x-solid.r:solid.x;
        const top=solid.kind==='circle'?solid.y-solid.r:solid.y;
        const width=solid.kind==='circle'?solid.r*2:solid.w;
        const height=solid.kind==='circle'?solid.r*2:solid.h;
        for(let y=Math.max(0,Math.floor((top-radius)/step));y<=Math.min(h-1,Math.floor((top+height+radius)/step));y++){
            for(let x=Math.max(0,Math.floor((left-radius)/step));x<=Math.min(w-1,Math.floor((left+width+radius)/step));x++){
                if(solidContact([solid],(x+.5)*step,(y+.5)*step,radius))cells[y*w+x]=1;
            }
        }
    }
    const start=Math.floor(arena.spawn.y/step)*w+Math.floor(arena.spawn.x/step);
    assert.equal(cells[start],0,'spawn connects to clearance grid');
    queue[0]=start;cells[start]=2;
    let tail=1;
    const add=(i)=>{if(cells[i]===0){cells[i]=2;queue[tail++]=i;}};
    for(let head=0;head<tail;head++){
        const i=queue[head],x=i%w;
        if(x>0)add(i-1);
        if(x<w-1)add(i+1);
        if(i>=w)add(i-w);
        if(i+w<cells.length)add(i+w);
    }
    assert(tail>cells.length*.85,'open connected landscape');
    for(const zone of arena.zones){
        const target=zone.bossAt??zone.eventAt??zone;
        let found=false;
        for(let y=Math.floor((target.y-64)/step);y<=Math.floor((target.y+64)/step);y++){
            for(let x=Math.floor((target.x-64)/step);x<=Math.floor((target.x+64)/step);x++){
                if(cells[y*w+x]===2)found=true;
            }
        }
        assert(found,'reachable landmark '+zone.id);
    }
}
let variants=new Set(),layouts=new Set(),typesSeen=new Set();
for(let seed=0;seed<100;seed++)test(`seed ${seed}: reproducible, connected full-width paths and clear POIs`,()=>{
    const a=createDarkForestArena(seed);assert.deepEqual(a,createDarkForestArena(seed));variants.add(a.bossVariant);layouts.add(a.zones.map(z=>`${z.x},${z.y}`).join(';'));
    assert.equal(a.zones.length,5);assert.equal(new Set(a.zones.map(z=>z.id)).size,5);assert.equal(a.zones.at(-1).boss,a.bossVariant);
    assert.equal(a.zones[0].kind,'friendly');assert.equal(a.zones[0].id,'village');assert(a.zones.at(-1).final);assert.equal(a.zones.at(-1).id,'oldtree');
    // RC37.96: зони — арени пака у випадкових прямокутниках; старт біля краю, Прадавнє дерево далеко від старту.
    {const v=a.zones[0].rect;assert(Math.min(v.x,v.y,a.width-v.x-v.w,a.height-v.y-v.h)<=300,'village by an edge');assert(a.spawn.x>v.x-80&&a.spawn.x<v.x+v.w+80&&a.spawn.y>v.y-80&&a.spawn.y<v.y+v.h+80,'spawn in village');}assert(Math.hypot(a.zones.at(-1).x-a.spawn.x,a.zones.at(-1).y-a.spawn.y)>Math.hypot(a.width,a.height)*.4);
    assert.deepEqual(a.zones.filter(z=>z.event).map(z=>z.event).sort(),['elfWish','witchesHut']);
    const inRect=(x,y)=>a.zones.some(z=>x>z.rect.x&&x<z.rect.x+z.rect.w&&y>z.rect.y&&y<z.rect.y+z.rect.h);
    for(const z of a.zones){assert(z.pack&&z.rect.x>=0&&z.rect.y>=0&&z.rect.x+z.rect.w<=a.width&&z.rect.y+z.rect.h<=a.height,z.id+' inside map');
        for(const p of a.zones)if(p!==z)assert(Math.max(p.rect.x-(z.rect.x+z.rect.w),z.rect.x-(p.rect.x+p.rect.w),p.rect.y-(z.rect.y+z.rect.h),z.rect.y-(p.rect.y+p.rect.h))>=520,'arenas apart');}
    // Дороги: зв'язний граф; поза аренами — без дерев; кінці дороги — на відкритому краю арени.
    const trees=a.solids.filter(s=>s.type==='tree');
    const reached=new Set(['village']);for(let i=0;i<a.zones.length;i++)for(const r of a.roads){if(reached.has(r.from))reached.add(r.to);if(reached.has(r.to))reached.add(r.from);}
    assert.equal(reached.size,5);assert(a.roads.length>=4);
    for(const road of a.roads){assert(road.halfWidth>=112);assert.equal(road.gates.length,2);for(let i=1;i<road.points.length;i++){
        const p=road.points[i-1],q=road.points[i],n=Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)/25);
        for(let k=0;k<=n;k++){const t=k/n,x=p.x+(q.x-p.x)*t,y=p.y+(q.y-p.y)*t;if(!inRect(x,y))assert(!solidContact(trees,x,y,100),`tree on road at ${Math.round(x)},${Math.round(y)}`);}
    }}
    for(const s of a.solids){assert(s.kind==='circle'?(Number.isFinite(s.r)&&s.r>0):(s.kind==='rect'&&Number.isFinite(s.w)&&Number.isFinite(s.h)&&s.w>0&&s.h>0),`malformed solid ${s.kind}`);if(s.type)typesSeen.add(s.type);}
    for(const t of ['tree','arena'])assert(a.solids.some(s=>s.type===t),`missing ${t}`);
    for(const s of a.solids){if(s.type==='tree'){assert(s.r<=10&&s.vr>s.r,'small trunk');assert(!inRect(s.x,s.y),'no forest trees inside arenas');}}
    for(const z of a.zones)assert(z.modules.every(o=>!o.solid||a.solids.includes(o.solid)),z.id+' shared module colliders');
    verifyClearance(a);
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
        assert(s.enemies.list.every(m=>s.forestSpawnHidden(m.defId,m.x,m.y,12)));
        assert(s.enemies.list.every(m=>m.directedEncounter&&m.territoryLeash>=370));
        assert(s.enemies.list.length<=10);
        const original=s.enemies.list.length;d.update(30);assert.equal(s.enemies.list.length,original);assert.equal(d.phase,'encounter');s.enemies.clear();d.update(.1);assert.equal(d.phase,'recovery');d.update(5);assert.equal(s.enemies.list.length,0);assert.equal(d.phase,'recovery');
    }
    assert(total>0);s.enemies.clear();for(const z of a.zones.filter(z=>z.boss)){
        at(s,z.x-z.r-100,z.y);s.spawnForestBoss();const m=s.enemies.list.find(m=>m.homeZone===z.id);assert(m,z.id);assert.equal(m.defId,z.boss);assert.equal(m.maxHp,Math.round(ENEMY_DEFS[z.boss].maxHp*Math.max(1,party/4)));s.spawnForestBoss();assert.equal(s.enemies.list.filter(m=>m.homeZone===z.id).length,1);s.enemies.clear();s.spawnForestBoss();assert.equal(s.enemies.list.length,0);
    }
});
test('late patrols select a local elite and keep the original loot behavior',()=>{
    const s=sim(4,4,true),a=s.arena,z=a.zones.find(z=>z.id==='kobolds'),d=s.director;
    s.loot.enabled=true;at(s,z.x,z.y);s.time=220;
    const count=d.launch(z),report=d.history.at(-1);
    assert(count>=3&&count<=8);
    assert.equal(report.pressure,2);assert.equal(report.elites,1);
    assert.equal(report.territory,z.id);
    assert(s.enemies.list.every(m=>s.forestPool(m.x,m.y).includes(m.defId)));
    const e=s.enemies.list.find(m=>m.elite);
    assert(s.forestSpawnHidden(e.defId,e.x,e.y,12));
    at(s,e.homeX+e.territoryLeash+70,e.homeY);
    s.enemies.step(s.enemies.list.indexOf(e),1/120);
    assert(e.returningHome);
});
test('staged bosses spawn outside the camera and only once',()=>{
    const s=sim(4),z=s.arena.zones.at(-1);
    at(s,z.x-z.r-170,z.y);s.time=160;
    s.spawnForestBoss(true);
    const m=s.enemies.list.find(m=>m.homeZone===z.id);
    assert(m&&s.forestSpawnHidden(m.defId,m.x,m.y,16));
    at(s,z.x,z.y);s.spawnForestBoss(true);
    assert.equal(s.enemies.list.filter(m=>m.homeZone===z.id).length,1);
});
test('legacy wave lab remains separate',()=>{const a=createForestWaveArena(),s=new Fn({...en},a,1);assert(!s.director);assert.equal(a.zones[0].x,640);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(`${rows.filter(r=>r.pass).length}/${rows.length} passed`);for(const r of rows.filter(r=>!r.pass))console.log(r.name,r.error);if(rows.some(r=>!r.pass))process.exitCode=1;
