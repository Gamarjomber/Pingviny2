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
    trees:{step:110, jitter:48, base:.07, grove:.65, crownMin:24, crownMax:42, trunkMin:7, trunkMax:10, gap:10},
    // half — частка радіуса зони під половину сторони квадрата; gap — півширина проходу; thick — товщина стіни.
    walls:{half:.8, gap:58, thick:14, minPiece:14, ruinBreaks:2,
        style:{village:`wood`, banditCamp:`wood`, cemetery:`stone`, abandonedPost:`ruin`}}
});
// Стіни зони z: сторони квадрата (n/s/w/e) мінус проходи там, де дорога перетинає квадрат.
function forestZoneWalls(z,roads,style,rng,backAngle=null){
    const c=FOREST_GLADE.walls,S=Math.round(z.r*c.half),T=c.thick,gaps={n:[],s:[],w:[],e:[]};
    for(const road of roads){
        if(road.from!==z.id&&road.to!==z.id)continue;
        const pts=road.from===z.id?road.points:[...road.points].reverse();
        for(let i=1;i<pts.length;i++){
            const p=pts[i-1],q=pts[i],cheb=v=>Math.max(Math.abs(v.x-z.x),Math.abs(v.y-z.y));
            if(cheb(q)<S)continue;
            let lo=0,hi=1;for(let k=0;k<30;k++){const m=(lo+hi)/2,v={x:p.x+(q.x-p.x)*m,y:p.y+(q.y-p.y)*m};if(cheb(v)<S)lo=m;else hi=m;}
            const v={x:p.x+(q.x-p.x)*hi,y:p.y+(q.y-p.y)*hi},dx=v.x-z.x,dy=v.y-z.y;
            if(Math.abs(dx)>=Math.abs(dy))gaps[dx>0?`e`:`w`].push(dy);else gaps[dy>0?`s`:`n`].push(dx);
            break;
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
        for(const [p0,p1] of pieces){
            const horiz=side===`n`||side===`s`,off=side===`n`||side===`w`?-S:S;
            walls.push(horiz?{kind:`rect`,type:`wall`,style,zone:z.id,side,x:Math.round(z.x+p0),y:Math.round(z.y+off-T/2),w:Math.round(p1-p0),h:T}
                :{kind:`rect`,type:`wall`,style,zone:z.id,side,x:Math.round(z.x+off-T/2),y:Math.round(z.y+p0),w:T,h:Math.round(p1-p0)});
        }
    }
    return walls;
}
function createDarkForestArena(seed=1) {
    const width=4000,height=2400,rng=new SeededRandom(seed),bossRng=new SeededRandom(seed^0x2e6bf91);
    const base=createForestWaveArena();
    const templates=base.zones;
    const slots=Array.from({length:8},(_,i)=>({x:Math.round(500+(i%4)*1000+rng.range(-125,125)),y:Math.round(600+Math.floor(i/4)*1200+rng.range(-155,155))}));
    const start=rng.next()<.5?0:4,end=rng.next()<.5?3:7;
    const rest=slots.map((_,i)=>i).filter(i=>i!==start&&i!==end);
    for(let i=rest.length-1;i>0;i--){const j=Math.floor(rng.next()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}
    /** @type {Array<any>} */
    const zones=templates.map((z,i)=>({...z,...slots[i===0?start:i===7?end:rest[i-1]]}));
    const bossVariant=bossRng.next()<.5?`forestSerpent`:`guardianBeast`;
    zones[7].boss=bossVariant;
    const roads=[],connected=new Set([0]),edges=new Set();
    const addRoad=(i,j)=>{
        const a=zones[i],b=zones[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),bend=rng.range(-110,110);
        const mid={x:Math.round((a.x+b.x)/2-dy/len*bend),y:Math.round((a.y+b.y)/2+dx/len*bend)};
        const bend2=rng.range(-85,85);
        const q1={x:Math.round(a.x+dx*.29-dy/len*bend2),y:Math.round(a.y+dy*.29+dx/len*bend2)},q2={x:Math.round(a.x+dx*.73+dy/len*bend2*.6),y:Math.round(a.y+dy*.73-dx/len*bend2*.6)};
        roads.push({from:a.id,to:b.id,points:[{x:a.x,y:a.y},q1,mid,q2,{x:b.x,y:b.y}],halfWidth:Math.round(rng.range(112,146))});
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
        if(d<1550)extras.push({i,j,score:d*rng.range(.65,1.35)});
    }
    extras.sort((a,b)=>a.score-b.score).slice(0,3).forEach(e=>addRoad(e.i,e.j));
    // Shortest all-POI itinerary, starting in Village and ending at Ancient Tree.
    const distances=zones.map((a,i)=>zones.map((b,j)=>i===j?0:Infinity));
    for(const road of roads){const i=zones.findIndex(z=>z.id===road.from),j=zones.findIndex(z=>z.id===road.to);const length=road.points.slice(1).reduce((sum,b,k)=>sum+Math.hypot(b.x-road.points[k].x,b.y-road.points[k].y),0);distances[i][j]=distances[j][i]=length;}
    for(let k=0;k<8;k++)for(let i=0;i<8;i++)for(let j=0;j<8;j++)distances[i][j]=Math.min(distances[i][j],distances[i][k]+distances[k][j]);
    const dp=Array.from({length:128},()=>Array(7).fill(Infinity));dp[1][0]=0;
    for(let mask=1;mask<128;mask++)for(let i=0;i<7;i++)if(mask&(1<<i))for(let j=1;j<7;j++)if(!(mask&(1<<j)))dp[mask|(1<<j)][j]=Math.min(dp[mask|(1<<j)][j],dp[mask][i]+distances[i][j]);
    const routeLength=Math.min(...dp[127].map((d,i)=>d+distances[i][7]));
    const firstRoad=roads.find(road=>road.from===zones[0].id||road.to===zones[0].id);
    const firstTurn=firstRoad.from===zones[0].id?firstRoad.points[1]:firstRoad.points[firstRoad.points.length-2];
    const spawn={x:zones[0].x,y:zones[0].y,heading:Math.atan2(firstTurn.y-zones[0].y,firstTurn.x-zones[0].x)};
    /** @type {Array<any>} */
    const borders=[{kind:`rect`,x:-64,y:-64,w:width+128,h:64},{kind:`rect`,x:-64,y:height,w:width+128,h:64},{kind:`rect`,x:-64,y:0,w:64,h:height},{kind:`rect`,x:width,y:0,w:64,h:height}];
    /** @type {Array<any>} */
    const obstacles=[];
    const extent=s=>s.kind===`circle`?s.r:Math.hypot(s.w,s.h)/2;
    const roadClear=(x,y,r)=>roads.every(road=>road.points.slice(1).every((b,i)=>forestSegmentDistance(x,y,road.points[i],b)>road.halfWidth+r+12));
    const zoneClear=(x,y,r)=>zones.every(z=>Math.hypot(z.x-x,z.y-y)>z.r+r+48);
    const fitsCircle=(x,y,r,gap)=>x>r+8&&y>r+8&&x<width-r-8&&y<height-r-8&&roadClear(x,y,r)&&zoneClear(x,y,r)&&obstacles.every(o=>Math.hypot(o.x-x,o.y-y)>extent(o)+r+gap);
    const density=makeForestDensity((seed^0x51d3a1)>>>0);
    // Галявина: перешкод майже нема — лише рідкі гаї дерев із маленькою колізією стовбура (r), крона — vr (лише малюнок).
    // Трава, кущі, пеньки, камінці й калюжі — декор без колізії (малює castle.js → drawExpeditionForest).
    const T=FOREST_GLADE.trees;
    for(let y=60;y<height-40;y+=T.step)for(let x=60;x<width-40;x+=T.step){
        const px=Math.round(x+rng.range(-T.jitter,T.jitter)),py=Math.round(y+rng.range(-T.jitter,T.jitter));
        if(rng.next()>T.base+T.grove*Math.max(0,density(px,py)))continue;
        const vr=Math.round(rng.range(T.crownMin,T.crownMax)),r=Math.round(rng.range(T.trunkMin,T.trunkMax));
        if(fitsCircle(px,py,vr*.55,T.gap)&&obstacles.every(o=>Math.hypot(o.x-px,o.y-py)>(o.vr??extent(o))+vr*.7))obstacles.push({kind:`circle`,type:`tree`,x:px,y:py,r,vr});
    }
    // RC37.68 — each POI carries one real building collider, offset from the zone centre
    // so roads and the village spawn stay clear. Rendering aligns to the same shape.
    const buildingSpec={
        village:{dx:.34,dy:-.18,w:76,h:56}, cemetery:{dx:.30,dy:.16,w:54,h:62},
        wolfPit:{circle:.34}, banditCamp:{dx:-.30,dy:-.12,w:60,h:48},
        witchesHut:{dx:.28,dy:.18,w:50,h:48}, elfWish:{dx:-.26,dy:-.16,w:46,h:46},
        abandonedPost:{dx:-.30,dy:.20,w:48,h:58}, ancientTree:{circleAbs:30}
    };
    for(const z of zones){
        const spec=buildingSpec[z.id]; if(!spec)continue;
        let b;
        if(spec.circle)b={kind:`circle`,type:`building`,x:z.x,y:z.y,r:Math.round(z.r*spec.circle)};
        else if(spec.circleAbs)b={kind:`circle`,type:`building`,x:z.x,y:z.y,r:spec.circleAbs};
        else b={kind:`rect`,type:`building`,x:Math.round(z.x+spec.dx*z.r-spec.w/2),y:Math.round(z.y+spec.dy*z.r-spec.h/2),w:spec.w,h:spec.h};
        z.building=b;obstacles.push(b);
    }
    // Стіни «забудованих» зон: квадрат із проходами там, де заходять дороги (мінімум два проходи).
    // У стартовій зоні — ще прохід позаду лідера: ланцюг загону на старті тягнеться туди й не має впиратися в стіну.
    for(const z of zones){const style=FOREST_GLADE.walls.style[z.id];if(style)obstacles.push(...forestZoneWalls(z,roads,style,rng,z===zones[0]?spawn.heading+Math.PI:null));}
    const solids=[...borders,...obstacles];
    return {...base,width,height,seed:seed>>>0,procedural:true,roads,zones,spawn,solids,bossVariant,expeditionSeconds:600,routeLength,estimatedTravelSeconds:routeLength/45,
        defaultEnemyPool:[`koboldKnife`,`koboldSpear`,`koboldSlinger`,`forestWolf`,`forestSpider`,`wildBoar`]};
}
