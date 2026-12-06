// RC37.21 — appearance only. The combat PRNG is never consumed for cosmetics.
const HAIR_IDS = Object.keys(HAIR_PALETTES);
const HAIR_WEIGHTS = [15,10,13,13,9,8,9,9,7,7];
function randomHairColorId(exclude = null) {
    const excluded = HAIR_IDS.indexOf(exclude);
    let roll = Math.random()*(100-(HAIR_WEIGHTS[excluded]??0));
    for(let i=0;i<HAIR_IDS.length;i++){if(i===excluded)continue;roll-=HAIR_WEIGHTS[i];if(roll<0)return HAIR_IDS[i];}
    return HAIR_IDS[excluded===HAIR_IDS.length-1?HAIR_IDS.length-2:HAIR_IDS.length-1];
}
function validHairColorId(id) { return typeof id==='string' && Object.prototype.hasOwnProperty.call(HAIR_PALETTES,id); }
const hairLuts = new Map();
function hairLut(id) {
    if(hairLuts.has(id))return hairLuts.get(id);
    const stops=HAIR_PALETTES[id], out=new Uint8Array(256*3);
    for(let i=0;i<256;i++){const a=Math.min(2,Math.floor(i/85)),p=(i-a*85)/85;for(let c=0;c<3;c++)out[i*3+c]=Math.round(stops[a][c]*(1-p)+stops[a+1][c]*p);}
    hairLuts.set(id,out);return out;
}
/** Apply the reviewed indexed hair-only mask. RGB of unmasked pixels and all alpha remain intact. */
function applyHairMask(data, encoded, id) {
    const bytes=atob(encoded), lut=hairLut(id);
    for(let i=0;i<bytes.length;i+=4){
        const x=(bytes.charCodeAt(i)|bytes.charCodeAt(i+1)<<8|bytes.charCodeAt(i+2)<<16|bytes.charCodeAt(i+3)<<24)>>>0;
        const start=(x&0xfffff)*4, end=start+(((x>>>20)&15)+1)*4, shade=(x>>>24)*3;
        for(let j=start;j<end;j+=4){data[j]=lut[shade];data[j+1]=lut[shade+1];data[j+2]=lut[shade+2];}
    }
}
const sceneHairCache = new WeakMap();
function hairTexture(scene, key, id) {
    if(!validHairColorId(id)||!HAIR_MASKS[key]||!scene.textures.exists(key))return key;
    const variant=key+'__hair_'+id;
    if(scene.textures.exists(variant))return variant;
    const source=scene.textures.get(key).getSourceImage();
    const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return key;
    ctx.drawImage(source,0,0);const img=ctx.getImageData(0,0,canvas.width,canvas.height);
    applyHairMask(img.data,HAIR_MASKS[key],id);ctx.putImageData(img,0,0);
    // Original generated action frames have a large 800x800 transparent canvas.
    // Halve them with nearest-neighbour sampling to limit GPU memory; caller compensates scale.
    const factor=canvas.width===800&&canvas.height===800?2:1;
    let dest=canvas;
    if(factor!==1){dest=document.createElement('canvas');dest.width=canvas.width/factor;dest.height=canvas.height/factor;const dc=dest.getContext('2d');dc.imageSmoothingEnabled=false;dc.drawImage(canvas,0,0,dest.width,dest.height);}
    if(!scene.textures.addCanvas(variant,dest))return key;
    let cache=sceneHairCache.get(scene);
    if(!cache){cache=new Set();sceneHairCache.set(scene,cache);scene.events.once('shutdown',()=>{for(const k of cache)if(scene.textures.exists(k))scene.textures.remove(k);sceneHairCache.delete(scene);});}
    cache.add(variant);
    return variant;
}
