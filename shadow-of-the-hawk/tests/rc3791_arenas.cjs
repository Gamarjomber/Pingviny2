'use strict';
// Арени «Тёмного лесу» (пак efb_dark_forest_prod): 13 арен, колізія модулів, старт на вільній землі,
// тематичні вороги й бос (Endless), зони маршруту й вихід (кампанія).
const fs=require('node:fs'),assert=require('node:assert/strict'),core=require(process.argv[2]);
const {Fn,en,ENEMY_DEFS,ARENA_PACK,ARENA_PACK_ORDER,ARENA_THEMES,createPackArena,createPackLocationArena,packArenaForSeed,ENDLESS_ARENA_CYCLE,ZONE_MODULE_ASSETS,instantiateZone,moveZoneObject,zoneDefinitions,solidContact}=core;const rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
const input=(o={})=>({orders:[],targetAngle:null,turnAxis:0,dash:false,brake:false,ability:false,...o});
test('all 13 arenas are listed and themed; Endless keeps only the big procedural forest (RC37.95)',()=>{
    assert.equal(ARENA_PACK_ORDER.length,13);assert.deepEqual([...ARENA_PACK_ORDER].sort(),Object.keys(ARENA_PACK).sort());
    assert.deepEqual([...ENDLESS_ARENA_CYCLE],['forest']);
    for(const n of ARENA_PACK_ORDER){const t=ARENA_THEMES[n];assert(t,n);for(const id of [...t.pool,t.boss])assert(ENEMY_DEFS[id],`${n}: ${id}`);}
    assert(ENEMY_DEFS.lizard&&ENEMY_DEFS.ratman,'new pack enemies');
    assert(ARENA_PACK_ORDER.includes(packArenaForSeed(123456789)));
});
test('arena worlds: 1/3 scale, collision from individual modules, start on free ground, boss zone',()=>{
    for(const n of ARENA_PACK_ORDER){
        const d=ARENA_PACK[n],a=createPackArena(n,7,{forestSpawns:true});
        assert.equal(a.width,Math.round(d.size[0]/3));assert.equal(a.height,Math.round(d.size[1]/3));
        assert.equal(a.solids.length,a.modules.filter(o=>o.solid).length+4,'borders + module footprints');
        assert(!solidContact(a.solids,a.spawn.x,a.spawn.y,20),`${n}: start is free`);
        assert.equal(a.decor,'forest');assert(a.zones.some(z=>z.kind==='friendly'&&z.x===a.spawn.x));
        assert.equal(a.zones.find(z=>z.kind==='boss').boss,ARENA_THEMES[n].boss);
        assert(a.modules.length>=5&&a.modules.every(o=>ZONE_MODULE_ASSETS[o.id]&&Number.isFinite(o.y)),`${n} has placed art`);
        assert(!d.ground&&!d.foreground&&!d.solids&&!d.occluders,`${n} contains only modular source data`);
        const objects=instantiateZone(n,7,0,0);
        assert.deepEqual(objects,instantiateZone(n,7,0,0));
        assert.notDeepEqual(objects,instantiateZone(n,8,0,0));
        const object=objects.find(o=>o.solid), {x,y,w,h}=object.solid;
        const original=object.solid;
        moveZoneObject(object,object.x+64,object.y+80);
        assert.equal(object.solid,original);
        assert(Math.abs(original.x-x-64)<1e-8&&Math.abs(original.y-y-80)<1e-8);
        assert.equal(original.w,w);assert.equal(original.h,h);
    }
});
test('removing a module or changing its scale and rotation is isolated',()=>{
    const zone=ARENA_PACK.village;
    const source=zone.objects;
    const mandatory=source.find(o=>o[0]==='well');
    const without=instantiateZone('village',7,0,0).filter(o=>o.id!=='well');
    const old=instantiateZone('village',7,0,0).find(o=>o.id==='well');
    assert(old?.solid);
    try {
        zone.objects=source.filter(o=>o!==mandatory);
        assert.deepEqual(instantiateZone('village',7,0,0),without);
        zone.objects=source.map(o=>o===mandatory?[...o,1.25,1]:o);
        const changed=instantiateZone('village',7,0,0).find(o=>o.id==='well');
        assert.equal(changed.turns,1);
        assert(Math.abs(changed.solid.w-old.solid.h*1.25)<1e-8);
        assert(Math.abs(changed.solid.h-old.solid.w*1.25)<1e-8);
        assert.deepEqual(instantiateZone('village',7,0,0).filter(o=>o.id!=='well'),without);
        zone.objects=source.map(o=>o===mandatory?['statue',o[1],o[2],0,[-24,-12,48,12]]:o);
        const replaced=instantiateZone('village',7,0,0);
        const statue=replaced.find(o=>o.id==='statue');
        assert.equal(statue.solid.w,16);
        assert.equal(statue.solid.h,4);
        assert.deepEqual(replaced.filter(o=>o.id!=='statue'),without);
    } finally { zone.objects=source; }
});
test('campaign arena keeps campaign spawns and places route zones and an exit',()=>{
    const ids=zoneDefinitions.slice(0,3).map(z=>z.id);
    for(const n of ARENA_PACK_ORDER){const a=createPackLocationArena(n,ids,42);
        assert.equal(a.decor,'pack');assert(a.exit&&Math.hypot(a.exit.x-a.spawn.x,a.exit.y-a.spawn.y)>150,`${n} exit far from start`);
        assert(a.zones.length>=1&&a.zones.every(z=>ids.includes(z.id)&&!solidContact(a.solids,z.x,z.y,16)));}
});
test('a squad runs 6 s in every arena without leaving it or entering walls',()=>{
    for(const n of ARENA_PACK_ORDER){
        const s=new Fn({...en,tacticalCommand:false},createPackArena(n,3,{forestSpawns:true}),3);s.autoSpawn=false;
        for(const c of ['knight','mage','priest'])s.squad.addUnit(c);
        for(let i=0;i<720;i++)s.update(1/120,input({targetAngle:i/240}));
        const h=s.squad.leader;assert(Number.isFinite(h.x)&&h.x>0&&h.y>0&&h.x<s.arena.width&&h.y<s.arena.height,`${n} leader inside`);
        const hit=solidContact(s.arena.solids,h.x,h.y,1);assert(!hit||hit.depth<2,`${n} leader not inside a wall`);
    }
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(r=>r.pass?r.name:{fail:r.name,error:r.error.split('\n').slice(0,3).join(' | ')}),null,1));if(rows.some(x=>!x.pass))process.exitCode=1;
