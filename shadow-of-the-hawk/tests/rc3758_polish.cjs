'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),rows=[];
const src=fs.readFileSync(path.join(root,'src/rendering/formation-effects.js'),'utf8'),boot=fs.readFileSync(path.join(root,'src/engine/bootstrap-assets.js'),'utf8');
const ctx=vm.createContext({clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),rosterVisual:{scale:1.4}});
vm.runInContext(boot.match(/var VFX_CLIPS = .*?;/)[0]+'\n'+boot.match(/var VFX_LAYOUT = .*?;/)[0]+'\n'+src,ctx);
function test(name,fn){try{fn();rows.push({name,pass:true});}catch(e){rows.push({name,pass:false,error:String(e.stack)});}}
for(const [key,m] of Object.entries(ctx.VFX_LAYOUT))test(`${key}: aspect, clip-wide bounds and stable pivot at 3 sizes`,()=>{
 for(const [w,h] of [[12,12],[35,11],[60,95]]){const d=ctx.vfxLayout(key,w,h);assert(Math.abs(d.width/d.height-m.tw/m.th)<1e-8);assert(d.width*m.w/m.tw<=w+1e-8);assert(d.height*m.h/m.th<=h+1e-8);assert.equal(d.ox,m.ox);assert.equal(d.oy,m.oy);assert(d.ox>=0&&d.ox<=1&&d.oy>=0&&d.oy<=1);}
 const clips=ctx.VFX_CLIPS[key];assert.equal(clips.ends.at(-1),1);assert(clips.ends.every((v,i)=>i===0||v>clips.ends[i-1]));
});
test('muzzle placement follows aim and hero scale, never screen scale',()=>{const a=ctx.vfxWeaponAnchor('gunner',100,100,0),b=ctx.vfxWeaponAnchor('gunner',100,100,Math.PI),c=ctx.vfxWeaponAnchor('gunner',100,100,Math.PI/2);assert.equal(a.x,111);assert.equal(b.x,89);assert.equal(a.y,97);assert.equal(c.y,108);ctx.rosterVisual.scale=.7;assert.equal(ctx.vfxWeaponAnchor('gunner',100,100,0).x,105.5);ctx.rosterVisual.scale=1.4;});
test('meteor pre-impact frame is never explosion, post-impact frame is 6 or later',()=>{for(const phase of [0,.1,.239,.24,.5,.99]){assert(Number(ctx.vfxFrame('meteor',ctx.vfxMeteorPhase({},phase)).split('_').at(-1))<6);assert(Number(ctx.vfxFrame('meteor',ctx.vfxMeteorPhase({landed:true},phase)).split('_').at(-1))>=6);}});
test('pool resets origin when reused for a different clip or raw sprite',()=>{let make=()=>({setDepth(){return this},texture:{key:''},setTexture(key){this.texture.key=key;return this},setPosition(){return this},setRotation(){return this},setAlpha(){return this},setVisible(){return this},setFlipY(){return this},setOrigin(x,y){this.ox=x;this.oy=y;return this},setDisplaySize(w,h){this.w=w;this.h=h;return this}});const scene={cameras:{main:{worldView:{width:1000,x:0,y:0,right:1000,bottom:1000}}},textures:{exists:()=>true},time:{now:0},add:{image:make}};const pool=new ctx.CombatArtPool(scene);pool.begin();pool.stamp('arrow',20,20,0,16,6,1);assert(pool.images[0].ox>.7);pool.begin();pool.stampTexture('spr_rogue',20,20,0,20,20,1);assert.equal(pool.images[0].ox,.5);assert.equal(pool.images[0].oy,.5);});
fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
