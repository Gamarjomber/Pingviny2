// Імпорт паку «Resurrected RPG 1.1» у assets/terrain: вирізає спрайти, затемнює під нічну галявину, пише маніфест і таблицю ключів.
// node import-terrain.cjs <тека-паку> <корінь-гри>
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const sharp=require('C:/Users/wodfo/Documents/Pingviny/node_modules/sharp');
const [pack,root]=process.argv.slice(2),out=path.join(root,'assets/terrain');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
// Профілі затемнення: b — яскравість, s — насиченість, t — холодний відтінок [r,g,b].
const LOOK={
    tree:{b:.52,s:.72,t:[.88,.97,1.08]}, bush:{b:.5,s:.7,t:[.88,.97,1.08]},
    stone:{b:.42,s:.3,t:[.95,.95,1.06]}, prop:{b:.46,s:.35,t:[.95,.95,1.06]}, wall:{b:.42,s:.3,t:[.94,.94,1.06]},
    patch:{b:.34,s:.55,t:[.86,1,1.05]}, tuft:{b:.46,s:.6,t:[.88,1,1.05]}, flake:{b:.3,s:.18,t:[.96,.96,1.1]}, flower:{b:.8,s:.3,t:[1,1,1.05]}
};
async function cut(file,[x,y,w,h]){return sharp(path.join(pack,file)).extract({left:x,top:y,width:w,height:h}).ensureAlpha().raw().toBuffer({resolveWithObject:true});}
function recolor({data,info},look){
    const o=Buffer.from(data);
    for(let i=0;i<o.length;i+=4){if(!o[i+3])continue;const r=o[i],g=o[i+1],b=o[i+2],l=.3*r+.59*g+.11*b;
        for(const [k,c] of [[0,r],[1,g],[2,b]])o[i+k]=Math.max(0,Math.min(255,Math.round((l+(c-l)*look.s)*look.b*look.t[k])));}
    return {data:o,info};
}
// Обрізати прозорі краї; null — порожньо.
function trim({data,info}){
    const W=info.width,H=info.height;let x0=W,y0=H,x1=-1,y1=-1;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(data[(y*W+x)*4+3]>12){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(x1<0)return null;const w=x1-x0+1,h=y1-y0+1,o=Buffer.alloc(w*h*4);
    for(let y=0;y<h;y++)data.copy(o,y*w*4,((y+y0)*W+x0)*4,((y+y0)*W+x0+w)*4);
    return {data:o,info:{width:w,height:h,channels:4}};
}
const made=[];
async function save(key,img,look){
    const t=trim(recolor(img,LOOK[look]));if(!t)return false;
    const file=`terrain/${key}.png`,buf=await sharp(t.data,{raw:{width:t.info.width,height:t.info.height,channels:4}}).png({compressionLevel:9}).toBuffer();
    fs.writeFileSync(path.join(root,'assets',file),buf);made.push({key,file,buf,w:t.info.width,h:t.info.height});return true;
}
(async()=>{
    const P='Plants.png';
    const rows={d:[[7,436,109,189],[128,433,117,150],[258,444,84,125],[361,463,84,110],[459,472,73,99],[548,443,119,125]],
        g:[[11,14,109,189],[131,30,118,150],[262,41,84,125],[365,60,84,110],[463,69,73,99],[552,40,119,125]],
        o:[[15,825,109,189],[135,841,118,150],[266,852,84,125],[369,871,84,110],[467,880,73,99],[556,851,119,125]],
        a:[[9,632,109,189],[129,632,118,150],[550,642,119,125]]};
    for(const [c,list] of Object.entries(rows))for(const [i,r] of list.entries())await save(`tree_${c}${i}`,await cut(P,r),'tree');
    for(const [i,r] of [[701,452,33,23],[763,448,38,30],[821,443,47,38],[882,439,54,46],[943,438,50,41]].entries())await save(`bush_d${i}`,await cut(P,r),'bush');
    for(const [i,r] of [[705,49,33,23],[767,45,38,30],[825,40,47,38],[886,36,54,46],[947,35,50,41]].entries())await save(`bush_g${i}`,await cut(P,r),'bush');
    for(const [i,r] of [[785,518,33,48],[844,518,34,55],[789,115,33,48],[848,115,34,55]].entries())await save(`pine${i}`,await cut(P,r),'tree');
    for(const [i,r] of [[696,552,23,23],[722,550,38,25]].entries())await save(`stump${i}`,await cut(P,r),'bush');
    const R='Props.png';
    const props={angel0:[205,16,51,160],angel1:[304,16,51,160],obelisk:[16,16,32,80],pillar_broken:[152,41,40,56],rubble:[86,56,46,40],pillar:[400,64,32,112],altar:[208,198,31,46],
        rock_big0:[2,376,59,70],rock_big1:[113,380,59,66]};
    for(const [k,r] of Object.entries(props))await save(k,await cut(R,r),k.startsWith('rock')?'stone':'prop');
    for(const [i,r] of [[2,449,29,28],[33,452,31,23],[0,482,33,29],[34,483,30,29],[66,481,30,15],[68,450,26,14]].entries())await save(`rock${i}`,await cut(R,r),'stone');
    for(const [i,r] of [[282,62,43,19],[378,69,59,23],[157,76,73,27],[36,81,67,28],[146,165,79,30],[46,176,48,15],[368,177,18,10],[421,183,26,10]].entries())await save(`patch${i}`,await cut('PlantShadow.png',r),'patch');
    // Дрібні клаптики — клітинки 32×32 аркуша «Grass 2 layer»: квіточки (стовпці 0–3), травинки (4–9), пласкі камінці (10+).
    const G='Grass 2 layer.png';let nf=0,nt=0,nk=0;
    for(let row=0;row<16;row++)for(let col=0;col<28;col++){
        const kind=col<4?'flower':col<10?'tuft':'flake',cap={flower:10,tuft:16,flake:20}[kind],n=kind==='flower'?nf:kind==='tuft'?nt:nk;
        if(n>=cap||(kind==='flake'&&(col>19||row%3)))continue;
        if(kind!=='flake'&&row%2)continue;
        if(await save(`${kind}${n}`,await cut(G,[col*32,row*32,32,32]),kind)){if(kind==='flower')nf++;else if(kind==='tuft')nt++;else nk++;}
    }
    const W='Wall.png';
    await save('wall_arch',await cut(W,[640,640,384,64]),'wall');
    await save('wall_brick',await cut(W,[40,448,368,126]),'wall');
    await save('wall_cap',await cut(W,[448,320,192,32]),'wall');
    // Маніфест: додати/оновити terrain_*; таблиця ключів для гри.
    const mf=path.join(root,'assets/manifest.json'),m=JSON.parse(fs.readFileSync(mf,'utf8'));
    for(const k of Object.keys(m))if(k.startsWith('terrain_'))delete m[k];
    for(const a of made)m[`terrain_${a.key}`]={file:a.file,sha256:crypto.createHash('sha256').update(a.buf).digest('hex'),width:a.w,height:a.h,mode:'RGBA'};
    fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
    const lines=made.map(a=>`    ${a.key}: '__SHADOW_ASSET_${a.file}__',`).join('\n');
    fs.writeFileSync(path.join(root,'src/world/terrain-art.js'),`// Арт галявини з паку «Resurrected RPG 1.1» (затемнений; імпорт — скрипт import-terrain, вихідник у art-source/terrain-pack).
// Ключ текстури в Phaser — terrain_<ключ>. Розміри (у пікселях аркуша) — TERRAIN_ART_SIZE.
var TERRAIN_ART = {
${lines}
};
var TERRAIN_ART_SIZE = ${JSON.stringify(Object.fromEntries(made.map(a=>[a.key,[a.w,a.h]])))};
function preloadTerrainArt(scene) { for (const [key, uri] of Object.entries(TERRAIN_ART)) if (!scene.textures.exists(\`terrain_\${key}\`)) scene.load.image(\`terrain_\${key}\`, uri); }
`);
    console.log(made.length,'sprites;',made.map(a=>a.key).join(' '));
})();
