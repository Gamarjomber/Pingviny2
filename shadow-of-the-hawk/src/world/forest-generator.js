// RC37.55 — topology uses an independent seeded stream, not combat RNG.
function forestSegmentDistance(x,y,a,b) {
    const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
}
// RC37.66 — layered value noise drives an organic density field, so thickets and
// clearings emerge instead of a uniform grid. Fully deterministic from the seed.
function makeForestDensity(seed) {
    const rng=new SeededRandom(seed>>>0||1);
    const p=new Uint8Array(512), g=new Float32Array(256);
    for(let i=0;i<256;i++)p[i]=i;
    for(let i=255;i>0;i--){const j=Math.floor(rng.next()*(i+1)),t=p[i];p[i]=p[j];p[j]=t;}
    for(let i=0;i<256;i++){p[256+i]=p[i];g[i]=rng.range(-1,1);}
    const fade=t=>t*t*(3-2*t);
    const lattice=(ix,iy)=>g[p[(p[ix&255]+(iy&255))&511]];
    function value(x,y){
        const ix=Math.floor(x),iy=Math.floor(y),fx=fade(x-ix),fy=fade(y-iy);
        const a=lattice(ix,iy),b=lattice(ix+1,iy),c=lattice(ix,iy+1),d=lattice(ix+1,iy+1);
        return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;
    }
    return (x,y)=>value(x*.00085,y*.00085)*.52+value(x*.0021,y*.0021)*.30+value(x*.0052,y*.0052)*.18;
}
// Галявина (RC37.73): числа дерев і стін.
var FOREST_GLADE = ({
    trees:{step:142, jitter:62, base:.018, grove:.45, crownMin:24, crownMax:42, trunkMin:7, trunkMax:10, gap:54},
    // half — частка радіуса зони під половину сторони квадрата; gap — півширина проходу; thick — товщина стіни.
    walls:{half:.8, gap:58, thick:14, minPiece:14, ruinBreaks:2, graze:36, roadClear:28,
        style:{village:`wood`, banditCamp:`wood`, cemetery:`stone`, abandonedPost:`ruin`}}
});
// Стіни зони z: сторони квадрата (n/s/w/e) мінус проходи там, де дорога перетинає квадрат.
function forestZoneWalls(z,roads,style,rng,backAngle=null){
    const c=FOREST_GLADE.walls,S=Math.round(z.r*c.half),T=c.thick,gaps={n:[],s:[],w:[],e:[]};
    // RC37.95: зони стоять випадково, тож чужа дорога теж може перетнути квадрат — прохід у кожній точці перетину.
    const cheb=v=>Math.max(Math.abs(v.x-z.x),Math.abs(v.y-z.y))-c.graze,at=(p,q,m)=>({x:p.x+(q.x-p.x)*m,y:p.y+(q.y-p.y)*m});
    for(const road of roads){
        const pts=road.points;
        for(let i=1;i<pts.length;i++){
            const p=pts[i-1],q=pts[i],n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/8));
            for(let k=1;k<=n;k++){
                let lo=(k-1)/n,hi=k/n;const inLo=cheb(at(p,q,lo))<S;if(inLo===(cheb(at(p,q,hi))<S))continue;
                for(let j=0;j<30;j++){const m=(lo+hi)/2;if((cheb(at(p,q,m))<S)===inLo)lo=m;else hi=m;}
                const v=at(p,q,hi),dx=v.x-z.x,dy=v.y-z.y;
                if(Math.abs(dx)>=Math.abs(dy))gaps[dx>0?`e`:`w`].push(dy);else gaps[dy>0?`s`:`n`].push(dx);
            }
        }
    }
    if(backAngle!==null){const dx=Math.cos(backAngle),dy=Math.sin(backAngle),k=S/Math.max(Math.abs(dx),Math.abs(dy));
        if(Math.abs(dx)>=Math.abs(dy))gaps[dx>0?`e`:`w`].push(dy*k);else gaps[dy>0?`s`:`n`].push(dx*k);}
    // Дорога біля самого кута: відкрити кут і на сусідній стороні, щоб її край не стирчав на шляху.
    const adjacent={n:[`w`,`e`],s:[`w`,`e`],w:[`n`,`s`],e:[`n`,`s`]},end={n:-S,s:S,w:-S,e:S};
    for(const side of [`n`,`s`,`w`,`e`])for(const g of [...gaps[side]])if(Math.abs(g)>S-c.gap*1.6){const other=adjacent[side][g<0?0:1];gaps[other].push(end[side]);}
    const opposite={n:`s`,s:`n`,w:`e`,e:`w`},used=Object.keys(gaps).filter(k=>gaps[k].length);
    if(used.length===1&&gaps[used[0]].length===1)gaps[opposite[used[0]]].push(0);
    // Зруйнований мур: ще кілька проломів.
    if(style===`ruin`)for(let i=0;i<c.ruinBreaks;i++)gaps[[`n`,`s`,`w`,`e`][Math.floor(rng.next()*4)]].push(Math.round(rng.range(-S*.6,S*.6)));
    const walls=[];
    for(const side of [`n`,`s`,`w`,`e`]){
        const holes=gaps[side].map(g=>[clamp(g,-S+c.gap,S-c.gap)-c.gap,clamp(g,-S+c.gap,S-c.gap)+c.gap]).sort((a,b)=>a[0]-b[0]);
        let from=-S-T/2;const pieces=[];
        for(const [h0,h1] of holes){if(h0-from>=c.minPiece)pieces.push([from,h0]);from=Math.max(from,h1);}
        if(S+T/2-from>=c.minPiece)pieces.push([from,S+T/2]);
        // Короткий обрубок стіни в куті між проходом і кутом квадрата лише заважає дорозі — без нього.
        for(let i=pieces.length-1;i>=0;i--){const [p0,p1]=pieces[i];if((p0<=-S-T/2+1e-6||p1>=S+T/2-1e-6)&&p1-p0<c.gap&&gaps[side].length)pieces.splice(i,1);}
        // Дорога ніде не впирається в стіну: частини стін ближче за clear до осі будь-якої дороги вирізаються.
        const horiz=side===`n`||side===`s`,off=side===`n`||side===`w`?-S:S,clear=c.roadClear+T/2;
        const near=roads.filter(r=>r.points.some(p=>Math.hypot(p.x-z.x,p.y-z.y)<S*3+600));
        const blocked=t=>{const x=horiz?z.x+t:z.x+off,y=horiz?z.y+off:z.y+t;
            return near.some(r=>r.points.slice(1).some((b,i)=>forestSegmentDistance(x,y,r.points[i],b)<clear));};
        const carved=[];
        for(const [p0,p1] of pieces){
            let run=null;
            for(let t=p0;t<p1+2;t+=2){const at=Math.min(t,p1);if(blocked(at)){if(run!==null&&at-2-run>=c.minPiece)carved.push([run,at-2]);run=null;}else if(run===null)run=at;}
            if(run!==null&&p1-run>=c.minPiece)carved.push([run,p1]);
        }
        for(const [p0,p1] of carved){
            walls.push(horiz?{kind:`rect`,type:`wall`,style,zone:z.id,side,x:Math.round(z.x+p0),y:Math.round(z.y+off-T/2),w:Math.round(p1-p0),h:T}
                :{kind:`rect`,type:`wall`,style,zone:z.id,side,x:Math.round(z.x+off-T/2),y:Math.round(z.y+p0),w:T,h:Math.round(p1-p0)});
        }
    }
    return walls;
}
// RC37.96 — одна велика локація з кількох арен пака одночасно. Кожен забіг: старт — арена «Village», фінальний бос —
// «Ancient Tree» (oldtree), ще `random` арен — випадкові з решти пака; усі стоять у випадкових місцях мапи. Дві з
// випадкових арен приймають події Хатина відьом і Бажання ельфа (event-boons.js). Між аренами — ліс і дороги, що
// заходять в арени через їхні відкриті краї (packArenaPorts).
// margin — відступ арени від краю мапи; gap — мінімальна смуга лісу між двома аренами; start — найбільша відстань
// стартової арени від краю мапи; boss — фінальна арена не ближче цієї частки діагоналі від старту.
var FOREST_LAYOUT = ({width:6900, height:4350, margin:220, gap:520, start:300, boss:.53, tries:140, random:3, treeClear:34});
var FOREST_ROLES = Object.freeze({start:`village`, final:`oldtree`, events:[`witchesHut`, `elfWish`]});
var FOREST_EVENT_NAMES = Object.freeze({witchesHut:`Witches Hut`, elfWish:`Elf Wish`});
/** Найменший проміжок між двома прямокутниками (від'ємний — перетин). */
function forestRectGap(a, b) { return Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h)); }
/**
 * Випадкові позиції прямокутників (лівий верхній кут), детерміновано з rng: перший — біля краю мапи, останній — далеко
 * від першого, решта — будь-де з проміжком gap. Не вистачило місця — проміжок м'якшає (×0.9).
 * @param {any} rng @param {Array<{w:number,h:number}>} sizes @returns {Array<{x:number,y:number,w:number,h:number}>}
 */
function forestZoneSlots(rng, sizes, width, height) {
    const L = FOREST_LAYOUT, n = sizes.length, diag = Math.hypot(width, height);
    for (let attempt=0;attempt<24;attempt++) {
        const out = [];
        for (let i = 0; i < n; i++) {
            const {w, h} = sizes[i]; let spot = null;
            for (let k = 0; k < L.tries && !spot; k++) {
                const r = {x: Math.round(rng.range(L.margin, width - L.margin - w)), y: Math.round(rng.range(L.margin, height - L.margin - h)), w, h};
                if (i === 0 && Math.min(r.x, width - r.x - w, r.y, height - r.y - h) > L.start) continue;
                if (i === n - 1 && Math.hypot(r.x + w / 2 - out[0].x - out[0].w / 2, r.y + h / 2 - out[0].y - out[0].h / 2) < diag * L.boss) continue;
                if (out.every(o => forestRectGap(o, r) >= L.gap)) spot = r;
            }
            if (!spot) break;
            out.push(spot);
        }
        if (out.length === n) return out;
    }
    // Reserve five clear regions if rejection sampling exhausts its budget.
    const flipX=rng.next()<.5,flipY=rng.next()<.5;
    const anchors=[[.11,.12],[.52,.23],[.28,.72],[.65,.58],[.89,.85]];
    return sizes.map(({w,h},i)=>{
        const [u,v]=anchors[i];
        return {x:Math.round((flipX?1-u:u)*width-w/2),y:Math.round((flipY?1-v:v)*height-h/2),w,h};
    });
}
function createDarkForestArena(seed=1) {
    const L=FOREST_LAYOUT,width=L.width,height=L.height,rng=new SeededRandom(seed),bossRng=new SeededRandom(seed^0x2e6bf91);
    const base=createForestWaveArena(),k=ARENA_ART_SCALE;
    // Які арени: старт, фінал і випадкові з решти пака (порядок розміщення: старт, випадкові, фінал).
    const rest=ARENA_PACK_ORDER.filter(n=>n!==FOREST_ROLES.start&&n!==FOREST_ROLES.final);
    for(let i=rest.length-1;i>0;i--){const j=Math.floor(rng.next()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}
    const names=[FOREST_ROLES.start,...rest.slice(0,L.random),FOREST_ROLES.final];
    const rects=forestZoneSlots(rng,names.map(n=>({w:Math.round(ARENA_PACK[n].size[0]*k),h:Math.round(ARENA_PACK[n].size[1]*k)})),width,height);
    const bossVariant=bossRng.next()<.5?`forestSerpent`:`guardianBeast`;
    // Події — у двох випадкових аренах серед випадкових.
    const hosts=names.slice(1,-1).map((_,i)=>i+1);
    for(let i=hosts.length-1;i>0;i--){const j=Math.floor(rng.next()*(i+1));[hosts[i],hosts[j]]=[hosts[j],hosts[i]];}
    /** @type {Array<any>} */
    const zones=names.map((name,i)=>{
        const theme=ARENA_THEMES[name],rect=rects[i],data=ARENA_PACK[name];
        const mark=kind=>{const m=data.marks.find(m=>m[0]===kind);return m?{x:Math.round(rect.x+m[1]*k),y:Math.round(rect.y+m[2]*k)}:null;};
        const z={id:name,pack:name,name:theme.name,place:theme.name,x:Math.round(rect.x+rect.w/2),y:Math.round(rect.y+rect.h/2),r:Math.round((rect.w+rect.h)/4),rect,
            color:0xbf604f,kind:`hostile`,pool:theme.pool,boss:theme.boss,bossAt:mark(`boss`),eventAt:mark(`event`)};
        if(i===0)Object.assign(z,{kind:`friendly`,color:0x66b36d,boss:undefined});
        if(i===names.length-1)Object.assign(z,{kind:`boss`,color:0x5f89c4,boss:bossVariant,final:true});
        const e=hosts.slice(0,FOREST_ROLES.events.length).indexOf(i);
        if(e>=0)Object.assign(z,{kind:`neutral`,color:0xcdb35f,boss:undefined,event:FOREST_ROLES.events[e],name:FOREST_EVENT_NAMES[FOREST_ROLES.events[e]]});
        return z;
    });
    // Прохід арени, найближчий до точки (дорога заходить через відкритий край).
    const portOf=(z,tx,ty)=>{const ports=packArenaPorts(z.pack).map(p=>({...p,x:z.rect.x+p.x,y:z.rect.y+p.y}));
        const best=ports.sort((a,b)=>Math.hypot(a.x-tx,a.y-ty)-Math.hypot(b.x-tx,b.y-ty))[0]??{x:z.x,y:z.y,side:`n`};
        const out={n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]}[best.side];return {x:Math.round(best.x+out[0]*40),y:Math.round(best.y+out[1]*40),inner:{x:best.x,y:best.y}};};
    const roads=[],connected=new Set([0]),edges=new Set();
    const addRoad=(i,j)=>{
        const za=zones[i],zb=zones[j],a=portOf(za,zb.x,zb.y),b=portOf(zb,a.x,a.y),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,bend=rng.range(-110,110);
        const mid={x:Math.round((a.x+b.x)/2-dy/len*bend),y:Math.round((a.y+b.y)/2+dx/len*bend)};
        const bend2=rng.range(-85,85);
        const q1={x:Math.round(a.x+dx*.29-dy/len*bend2),y:Math.round(a.y+dy*.29+dx/len*bend2)},q2={x:Math.round(a.x+dx*.73+dy/len*bend2*.6),y:Math.round(a.y+dy*.73-dx/len*bend2*.6)};
        roads.push({from:za.id,to:zb.id,points:[{x:a.x,y:a.y},q1,mid,q2,{x:b.x,y:b.y}],gates:[a.inner,b.inner],halfWidth:Math.round(rng.range(112,146))});
        edges.add(`${Math.min(i,j)}:${Math.max(i,j)}`);
    };
    while(connected.size<zones.length){
        let best=Infinity,from=0,to=0;
        for(const i of connected)for(let j=0;j<zones.length;j++)if(!connected.has(j)){
            const d=Math.hypot(zones[i].x-zones[j].x,zones[i].y-zones[j].y);
            if(d<best){best=d;from=i;to=j;}
        }
        addRoad(from,to);connected.add(to);
    }
    const extras=[];
    for(let i=0;i<zones.length;i++)for(let j=i+1;j<zones.length;j++)if(!edges.has(`${i}:${j}`)){
        const d=Math.hypot(zones[i].x-zones[j].x,zones[i].y-zones[j].y);
        // Додаткова дорога не пролягає крізь третю арену.
        const crosses=zones.some((z,q)=>q!==i&&q!==j&&Array.from({length:21},(_,t)=>t/20).some(t=>{const x=zones[i].x+(zones[j].x-zones[i].x)*t,y=zones[i].y+(zones[j].y-zones[i].y)*t;return x>z.rect.x-60&&x<z.rect.x+z.rect.w+60&&y>z.rect.y-60&&y<z.rect.y+z.rect.h+60;}));
        if(d<4000&&!crosses)extras.push({i,j,score:d*rng.range(.65,1.35)});
    }
    extras.sort((a,b)=>a.score-b.score).slice(0,3).forEach(e=>addRoad(e.i,e.j));
    // Найкоротший маршрут через усі арени: від старту до фінальної (дорога + шлях усередині арени до центру).
    const n=zones.length,last=n-1,full=(1<<(n-1))-1;
    const distances=zones.map((a,i)=>zones.map((b,j)=>i===j?0:Infinity));
    for(const road of roads){const i=zones.findIndex(z=>z.id===road.from),j=zones.findIndex(z=>z.id===road.to);
        const length=road.points.slice(1).reduce((sum,b,q)=>sum+Math.hypot(b.x-road.points[q].x,b.y-road.points[q].y),0)+Math.hypot(road.gates[0].x-zones[i].x,road.gates[0].y-zones[i].y)+Math.hypot(road.gates[1].x-zones[j].x,road.gates[1].y-zones[j].y);
        distances[i][j]=distances[j][i]=Math.min(distances[i][j],length);}
    for(let q=0;q<n;q++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)distances[i][j]=Math.min(distances[i][j],distances[i][q]+distances[q][j]);
    const dp=Array.from({length:full+1},()=>Array(last).fill(Infinity));dp[1][0]=0;
    for(let mask=1;mask<=full;mask++)for(let i=0;i<last;i++)if(mask&(1<<i))for(let j=1;j<last;j++)if(!(mask&(1<<j)))dp[mask|(1<<j)][j]=Math.min(dp[mask|(1<<j)][j],dp[mask][i]+distances[i][j]);
    const routeLength=Math.min(...dp[full].map((d,i)=>d+distances[i][last]));
    /** @type {Array<any>} */
    const borders=[{kind:`rect`,x:-64,y:-64,w:width+128,h:64},{kind:`rect`,x:-64,y:height,w:width+128,h:64},{kind:`rect`,x:-64,y:0,w:64,h:height},{kind:`rect`,x:width,y:0,w:64,h:height}];
    // Колізія арен (маска пака), зсунута в їхні місця на мапі.
    /** @type {Array<any>} */
    const arenaSolids=zones.flatMap(z=>ARENA_PACK[z.pack].solids.map(([x,y,w,h])=>({kind:`rect`,type:`arena`,zone:z.id,x:Math.round((z.rect.x+x*k)*100)/100,y:Math.round((z.rect.y+y*k)*100)/100,w:Math.round(w*k*100)/100,h:Math.round(h*k*100)/100})));
    // Старт: вільна земля біля центру селища, з запасом позаду для ланцюга загону; дивимось на перший прохід.
    const start=zones[0],firstRoad=roads.find(r=>r.from===start.id||r.to===start.id),gate=firstRoad.from===start.id?firstRoad.gates[0]:firstRoad.gates[1];
    let spawn={x:start.x,y:start.y,heading:0};
    for(let d=0,found=false;d<start.r&&!found;d+=8)for(let i=0,m=Math.max(1,Math.round(d/4));i<m&&!found;i++){
        const x=start.x+Math.cos(i/m*TAU)*d,y=start.y+Math.sin(i/m*TAU)*d,heading=Math.atan2(gate.y-y,gate.x-x);
        let ok=!solidContact(arenaSolids,x,y,24);
        for(let s=20;s<=240&&ok;s+=20)ok=!solidContact(arenaSolids,x-Math.cos(heading)*s,y-Math.sin(heading)*s,16);
        if(ok){spawn={x:Math.round(x),y:Math.round(y),heading};found=true;}
    }
    // Ліс: дерева лише поза аренами й дорогами (колізія — стовбур r, крона vr — малюнок).
    /** @type {Array<any>} */
    const obstacles=[];
    const extent=s=>s.kind===`circle`?s.r:Math.hypot(s.w,s.h)/2;
    const roadClear=(x,y,r)=>roads.every(road=>road.points.slice(1).every((b,i)=>forestSegmentDistance(x,y,road.points[i],b)>road.halfWidth+r+12));
    const zoneClear=(x,y,r)=>zones.every(z=>x<z.rect.x-r-L.treeClear||x>z.rect.x+z.rect.w+r+L.treeClear||y<z.rect.y-r-L.treeClear||y>z.rect.y+z.rect.h+r+L.treeClear);
    const fitsCircle=(x,y,r,gap)=>x>r+8&&y>r+8&&x<width-r-8&&y<height-r-8&&roadClear(x,y,r)&&zoneClear(x,y,r)&&obstacles.every(o=>Math.hypot(o.x-x,o.y-y)>extent(o)+r+gap);
    const density=makeForestDensity((seed^0x51d3a1)>>>0);
    const T=FOREST_GLADE.trees;
    for(let y=60;y<height-40;y+=T.step)for(let x=60;x<width-40;x+=T.step){
        const px=Math.round(x+rng.range(-T.jitter,T.jitter)),py=Math.round(y+rng.range(-T.jitter,T.jitter));
        if(rng.next()>T.base+T.grove*Math.max(0,density(px,py)))continue;
        const vr=Math.round(rng.range(T.crownMin,T.crownMax)),r=Math.round(rng.range(T.trunkMin,T.trunkMax));
        if(fitsCircle(px,py,vr*.55,T.gap)&&obstacles.every(o=>Math.hypot(o.x-px,o.y-py)>(o.vr??extent(o))+vr*.7))obstacles.push({kind:`circle`,type:`tree`,x:px,y:py,r,vr});
    }
    const solids=[...borders,...arenaSolids,...obstacles];
    return {...base,width,height,seed:seed>>>0,procedural:true,roads,zones,spawn,solids,bossVariant,expeditionSeconds:600,routeLength,estimatedTravelSeconds:routeLength/45,
        defaultEnemyPool:[`koboldKnife`,`koboldSpear`,`koboldSlinger`,`hoodedHexer`,`forestWolf`,`forestSpider`,`wildBoar`]};
}
