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
    const obstacles=[];
    const extent=s=>s.kind===`circle`?s.r:Math.hypot(s.w,s.h)/2;
    const roadClear=(x,y,r)=>roads.every(road=>road.points.slice(1).every((b,i)=>forestSegmentDistance(x,y,road.points[i],b)>road.halfWidth+r+12));
    const zoneClear=(x,y,r)=>zones.every(z=>Math.hypot(z.x-x,z.y-y)>z.r+r+48);
    const fitsCircle=(x,y,r,gap)=>x>r+8&&y>r+8&&x<width-r-8&&y<height-r-8&&roadClear(x,y,r)&&zoneClear(x,y,r)&&obstacles.every(o=>Math.hypot(o.x-x,o.y-y)>extent(o)+r+gap);
    // Rect obstacles keep the full half-diagonal as road/zone clearance (so a rotated
    // long side can never clip a corridor), but use the short side for object spacing.
    const fitsRect=(x,y,w,h,gap)=>{const cx=x+w/2,cy=y+h/2,rd=Math.hypot(w,h)/2,rn=Math.min(w,h)/2+gap;return x>8&&y>8&&x+w<width-8&&y+h<height-8&&roadClear(cx,cy,rd)&&zoneClear(cx,cy,rd)&&obstacles.every(o=>Math.hypot(o.x-cx,o.y-cy)>extent(o)+rn);};
    const density=makeForestDensity((seed^0x51d3a1)>>>0);
    // Dark ponds claim open ground before the trees grow in around them; deep water blocks movement.
    {let ponds=0;const target=rng.next()<.5?1:2;
    for(let i=0;i<target*20&&ponds<target;i++){const r=Math.round(rng.range(45,85)),x=Math.round(rng.range(260,width-260)),y=Math.round(rng.range(260,height-260));
        if(fitsCircle(x,y,r,18)){obstacles.push({kind:`circle`,type:`pond`,x,y,r});ponds++;}}}
    // Trees and undergrowth cluster organically; clearings, ponds and roads stay open.
    for(let y=70;y<height-50;y+=100)for(let x=70;x<width-50;x+=100){
        const px=Math.round(x+rng.range(-46,46)),py=Math.round(y+rng.range(-46,46));
        if(rng.next()>0.06+0.62*((density(px,py)+1)/2))continue;
        const bush=rng.next()<0.16,r=Math.round(bush?rng.range(18,30):rng.range(34,58));
        if(fitsCircle(px,py,r,8))obstacles.push({kind:`circle`,type:bush?`bush`:`tree`,x:px,y:py,r});
    }
    // Rocks break the monotony and add hard cover.
    {let rocks=0;const target=Math.round(rng.range(48,74));
    for(let i=0;i<target*4&&rocks<target;i++){const r=Math.round(rng.range(15,30)),x=Math.round(rng.range(70,width-70)),y=Math.round(rng.range(70,height-70));
        if(fitsCircle(x,y,r,10)){obstacles.push({kind:`circle`,type:`rock`,x,y,r});rocks++;}}}
    // Fallen logs form natural barriers and cover.
    {let logs=0;const target=Math.round(rng.range(15,22));
    for(let i=0;i<target*4&&logs<target;i++){const horiz=rng.next()<.5,long=Math.round(rng.range(90,150)),short=Math.round(rng.range(24,34));
        const w=horiz?long:short,h=horiz?short:long,x=Math.round(rng.range(40,width-w-40)),y=Math.round(rng.range(40,height-h-40));
        if(fitsRect(x,y,w,h,12)){obstacles.push({kind:`rect`,type:`log`,x,y,w,h});logs++;}}}
    // Broken stone ruin walls dot the forest floor.
    {let ruins=0;const target=Math.round(rng.range(8,13));
    for(let i=0;i<target*4&&ruins<target;i++){const horiz=rng.next()<.5,long=Math.round(rng.range(70,150)),short=Math.round(rng.range(20,30));
        const w=horiz?long:short,h=horiz?short:long,x=Math.round(rng.range(50,width-w-50)),y=Math.round(rng.range(50,height-h-50));
        if(fitsRect(x,y,w,h,12)){obstacles.push({kind:`rect`,type:`ruin`,x,y,w,h});ruins++;}}}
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
    const solids=[...borders,...obstacles];
    return {...base,width,height,seed:seed>>>0,procedural:true,roads,zones,spawn,solids,bossVariant,expeditionSeconds:600,routeLength,estimatedTravelSeconds:routeLength/45,
        defaultEnemyPool:[`koboldKnife`,`koboldSpear`,`koboldSlinger`,`forestWolf`,`forestSpider`,`wildBoar`]};
}
