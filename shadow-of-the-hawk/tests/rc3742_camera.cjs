'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),rows=[];
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
const geo=fs.readFileSync(path.join(root,'src/engine/input-and-geometry.js'),'utf8');
const render=fs.readFileSync(path.join(root,'src/rendering/combat-view.js'),'utf8');
test('camera compatibility hooks never call camera shake',()=>{
 const ctx=vm.createContext({});vm.runInContext(geo.slice(0,geo.indexOf('var SpatialGrid')),ctx);
 let calls=0;const cam={setZoom(){},centerOn(){},shake(){calls++;}};const rig=new ctx.CameraRig(cam,{zoomSteps:[]},{x:0,y:0});rig.shake(120,.005);rig.impact();assert.equal(calls,0);
});
test('combat events produce local feedback without camera displacement',()=>{
 const events=new Map();let visuals=0,cameraCalls=0;
 const obj={setData(){return this},setOrigin(){return this},setDepth(){return this},setDisplaySize(){return this},setRotation(){return this},setAlpha(){return this},destroy(){}};
 const scene={time:{now:1000},textures:{exists:()=>true},add:{image(){visuals++;return obj},text(){visuals++;return obj}},tweens:{add(){}}};
 const ctx=vm.createContext({LEGACY_COMBAT:{trance:true},createTranceHud(){},tr:k=>k,HERO_CLASSES:{},clamp:(v,a,b)=>Math.min(b,Math.max(a,v))});
 const boot=fs.readFileSync(path.join(root,'src/engine/bootstrap-assets.js'),'utf8'),fx=fs.readFileSync(path.join(root,'src/rendering/formation-effects.js'),'utf8');
 vm.runInContext(boot.match(/var VFX_CLIPS = .*?;/)[0]+'\n'+boot.match(/var VFX_LAYOUT = .*?;/)[0]+'\n'+boot.match(/var rosterVisual = .*?;/)[0]+'\n'+fx.slice(fx.indexOf('function vfxLayout('),fx.indexOf('// One reused graphics layer'))+'\n'+fx.slice(fx.indexOf('function vfxFrame('),fx.indexOf('var FORMATION_EFFECT_TEXTURE'))+'\n'+render.slice(render.indexOf('var COMBAT_TEXT_STYLE')),ctx);
 ctx.spawnHitParticles(scene,{on:(name,cb)=>events.set(name,cb)},{shake(){cameraCalls++},impact(){cameraCalls++}});
 for(const [name,extra] of [['split',{}],['rejoin',{}],['bounce',{nx:1,ny:0}],['damage',{kind:'leader',amount:5}],['damage',{kind:'unit',amount:5}],['unitDown',{}],['unitRevived',{}]])events.get(name)?.({x:10,y:10,...extra});
 assert.equal(cameraCalls,0);assert(visuals>=5);
});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
