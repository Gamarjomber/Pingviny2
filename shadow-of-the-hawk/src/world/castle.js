var CASTLE_BASE_WIDTH = 2760;
var CASTLE_BASE_HEIGHT = 1440;
var castleSolids = [
    {
        kind: `rect`, x: 0, y: 0, w: 2760, h: 120
    },
    {
        kind: `rect`, x: 1380, y: 120, w: 1380, h: 40
    },
    {
        kind: `rect`, x: 680, y: 120, w: 220, h: 260
    },
    {
        kind: `rect`, x: 1380, y: 160, w: 260, h: 220
    },
    {
        kind: `rect`, x: 0, y: 120, w: 160, h: 280
    },
    {
        kind: `rect`, x: 680, y: 380, w: 420, h: 20
    },
    {
        kind: `rect`, x: 2180, y: 160, w: 580, h: 300
    },
    {
        kind: `rect`, x: 1220, y: 380, w: 420, h: 80
    },
    {
        kind: `rect`, x: 460, y: 400, w: 640, h: 80
    },
    {
        kind: `rect`, x: 1220, y: 460, w: 180, h: 20
    },
    {
        kind: `rect`, x: 2180, y: 460, w: 220, h: 20
    },
    {
        kind: `rect`, x: 0, y: 400, w: 340, h: 100
    },
    {
        kind: `rect`, x: 460, y: 480, w: 380, h: 20
    },
    {
        kind: `rect`, x: 1660, y: 560, w: 200, h: 20
    },
    {
        kind: `rect`, x: 1980, y: 560, w: 180, h: 20
    },
    {
        kind: `rect`, x: 580, y: 500, w: 260, h: 160
    },
    {
        kind: `rect`, x: 1420, y: 580, w: 440, h: 180
    },
    {
        kind: `rect`, x: 1980, y: 580, w: 420, h: 180
    },
    {
        kind: `rect`, x: 1420, y: 760, w: 220, h: 40
    },
    {
        kind: `rect`, x: 0, y: 500, w: 100, h: 420
    },
    {
        kind: `rect`, x: 580, y: 760, w: 260, h: 160
    },
    {
        kind: `rect`, x: 2180, y: 760, w: 220, h: 160
    },
    {
        kind: `rect`, x: 1420, y: 900, w: 220, h: 20
    },
    {
        kind: `rect`, x: 2700, y: 460, w: 60, h: 580
    },
    {
        kind: `rect`, x: 0, y: 920, w: 1020, h: 160
    },
    {
        kind: `rect`, x: 1140, y: 920, w: 500, h: 160
    },
    {
        kind: `rect`, x: 1220, y: 1080, w: 420, h: 100
    },
    {
        kind: `rect`, x: 2180, y: 1040, w: 580, h: 160
    },
    {
        kind: `rect`, x: 1660, y: 1200, w: 1100, h: 80
    },
    {
        kind: `rect`, x: 0, y: 1080, w: 740, h: 280
    },
    {
        kind: `rect`, x: 1220, y: 1280, w: 1540, h: 80
    },
    {
        kind: `rect`, x: 0, y: 1360, w: 2760, h: 80
    },
    {
        kind: `circle`, x: 220, y: 640, r: 24
    },
    {
        kind: `circle`, x: 460, y: 830, r: 24
    },
    {
        kind: `circle`, x: 1010, y: 610, r: 29
    },
    {
        kind: `circle`, x: 1250, y: 800, r: 29
    },
    {
        kind: `circle`, x: 1760, y: 330, r: 28
    },
    {
        kind: `circle`, x: 2030, y: 460, r: 28
    },
    {
        kind: `circle`, x: 1760, y: 920, r: 26
    },
    {
        kind: `circle`, x: 2050, y: 1110, r: 28
    },
    {
        kind: `circle`, x: 1050, y: 1220, r: 22
    },
    {
        kind: `circle`, x: 2570, y: 750, r: 31
    }
];
var CASTLE_WIDTH = Math.round(2400 * Math.sqrt(10));
var CASTLE_HEIGHT = Math.round(1200 * Math.sqrt(10));
function createCastleArena() {
    let e = CASTLE_WIDTH / CASTLE_BASE_WIDTH, t = CASTLE_HEIGHT / CASTLE_BASE_HEIGHT, n = (e + t) / 2, r = castleSolids.map(r => r.kind === `rect` ? {
        kind: `rect`, x: Math.round(r.x * e), y: Math.round(r.y * t), w: Math.round(r.w * e), h: Math.round(r.h * t)
    } : {
        kind: `circle`, x: Math.round(r.x * e), y: Math.round(r.y * t), r: Math.round(r.r * n)
    }), i = { x: Math.round(290 * e), y: Math.round(720 * t), heading: 0 }, a = new SeededRandom(77);
    for (let e = 165; e < CASTLE_HEIGHT; e += 330)
        for (let t = 165; t < CASTLE_WIDTH; t += 330) {
            let n = Math.round(t + a.range(-70, 70)), o = Math.round(e + a.range(-70, 70));
            Math.hypot(n - i.x, o - i.y) < 420 || a.next() < .45 || solidContact(r, n, o, 206) || r.push({
                kind: `circle`, x: n, y: o, r: Math.round(a.range(26, 38))
            });
        }
    return {
        width: CASTLE_WIDTH, height: CASTLE_HEIGHT, solids: r, spawn: i, decor: `castle`, decorScale: { x: e, y: t }
    };
}
function createForestWaveArena() {
    const width = 5200, height = 3200;
    /** @type {Array<any>} */
    const solids = [
        { kind: `rect`, x: -64, y: -64, w: width + 128, h: 64 },
        { kind: `rect`, x: -64, y: height, w: width + 128, h: 64 },
        { kind: `rect`, x: -64, y: 0, w: 64, h: height },
        { kind: `rect`, x: width, y: 0, w: 64, h: height }
    ];
    const spawn = { x: 560, y: 1710, heading: 0 };
    const zones = [
        {id:`village`,name:`Village`,x:640,y:1680,r:210,color:0x66b36d,kind:`friendly`,pool:[`koboldKnife`,`koboldSpear`,`koboldSlinger`]},
        {id:`cemetery`,name:`Cemetery`,x:1700,y:920,r:220,color:0xc25e66,kind:`hostile`,pool:[`huskGuard`,`huskGuard`,`graveHusk`],boss:`graveKnight`},
        {id:`wolfPit`,name:`Wolf Pit`,x:1660,y:2350,r:235,color:0xbf604f,kind:`hostile`,pool:[`forestWolf`,`forestWolf`,`wildBoar`],boss:`direWolf`},
        {id:`banditCamp`,name:`Bandit Camp`,x:2860,y:1690,r:235,color:0xbf744e,kind:`hostile`,pool:[`gnollRaider`,`gnollRaider`,`gnollSkirmisher`],boss:`gnollCleaver`},
        {id:`witchesHut`,name:`Witches Hut`,x:3060,y:720,r:205,color:0xcdb35f,kind:`neutral`,pool:[`forestSpider`,`forestWolf`]},
        {id:`elfWish`,name:`Elf Wish`,x:3180,y:2540,r:185,color:0xd3c772,kind:`neutral`,pool:[`forestWolf`,`wildBoar`]},
        {id:`abandonedPost`,name:`Abandoned Post`,x:4240,y:1060,r:205,color:0x65ba85,kind:`friendly`,pool:[`koboldKnife`,`koboldSpear`,`koboldSlinger`]},
        {id:`ancientTree`,name:`Ancient Tree`,x:4400,y:2370,r:255,color:0x5f89c4,kind:`boss`,pool:[`forestWolf`,`wildBoar`,`forestSpider`],boss:`forestSerpent`}
    ];
    const rng = new SeededRandom(131);
    const reserved = [{ x: spawn.x, y: spawn.y, r: 280 }, ...zones.map(z => ({ x: z.x, y: z.y, r: z.r + 40 }))];
    const free = (x, y, r) => !reserved.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r + 18);
    for (let y = 220; y < height - 120; y += 240) {
        for (let x = 260; x < width - 140; x += 240) {
            if (rng.next() < .36) continue;
            const px = Math.round(x + rng.range(-70, 70)), py = Math.round(y + rng.range(-70, 70)), rr = Math.round(rng.range(22, 38));
            if (!free(px, py, rr)) continue;
            solids.push({ kind: `circle`, x: px, y: py, r: rr });
            reserved.push({ x: px, y: py, r: rr });
        }
    }
    const ruins = [
        [1480, 830, 150, 24], [1610, 1010, 24, 150], [1780, 860, 120, 24],
        [2750, 1580, 160, 22], [2920, 1770, 22, 120], [4320, 990, 170, 22], [4370, 1120, 22, 140],
        [730, 1600, 140, 20], [520, 1800, 20, 130]
    ];
    for (const [x, y, w, h] of ruins) solids.push({ kind: `rect`, x, y, w, h });
    return {
        width, height, solids, spawn, decor: `forest`, floorTint: 0x18331f, zones,
        defaultEnemyPool: [`koboldKnife`,`koboldKnife`,`koboldSpear`,`koboldSlinger`,`hoodedHexer`,`forestWolf`,`forestSpider`,`wildBoar`,`gnollRaider`]
    };
}

/** @type {Array<[number, number, string]>} */
var castleLabels = [
    [335, 550, tr("299")], [400, 175, tr("300")], [1120, 520, tr("301")], [1120, 160, tr("302")], [1910, 210, tr("303")], [1890, 800, tr("304")], [1030, 1140, tr("305")], [2550, 520, tr("306")], [720, 640, tr("307")], [1525, 440, tr("308")], [2290, 440, tr("309")]
];
var castleDecor = [[900, 670, 470, 55], [2430, 705, 240, 50], [1780, 300, 250, 42]];
var castleDetails = [
    [370, 520], [560, 700], [850, 720], [1120, 480], [1180, 370], [1410, 620], [1650, 520], [1930, 540], [1930, 760], [2150, 980], [2350, 560], [2450, 1020], [1090, 1080], [350, 390]
];
function drawCastleDecor(e, t) {
    let n = t.decorScale?.x ?? 1, r = t.decorScale?.y ?? 1, i = (n + r) / 2, a = e.add.graphics().setDepth(1);
    for (let [e, t, i, o] of castleDecor) {
        let s = e * n, c = t * r, l = i * n, u = o * r;
        a.fillStyle(3941941, .72).fillRect(s, c, l, u);
        a.lineStyle(3, 9003591, .7).strokeRect(s, c, l, u);
        for (let e = s + 22; e < s + l - 16; e += 48)
            a.fillStyle(9332037, .44).fillRect(e, c + 6, 5, 5), a.fillRect(e, c + u - 11, 5, 5);
    }
    a.lineStyle(1, 3353397, .46);
    for (let e = 0; e < t.height; e += 40)
        a.lineBetween(0, e, t.width, e);
    for (let e = 0; e < t.height; e += 80)
        for (let n = e / 80 % 2 == 0 ? 0 : 40; n < t.width; n += 80)
            a.lineBetween(n, e, n, e + 80);
    for (let [e, t] of castleDetails) {
        let o = e * n, s = t * r;
        a.fillStyle(8935219, .55).fillCircle(o, s, 13 * i);
        a.fillStyle(15968848, .9).fillCircle(o, s, 5 * i);
        a.fillStyle(16769189, 1).fillCircle(o, s - 2 * i, 2 * i);
    }
    for (let [t, a, o] of castleLabels)
        e.add.text(t * n, a * r, o, {
            fontFamily: `monospace`, fontSize: `${Math.round(10 * i)}px`, color: `#dfbb82`, stroke: `#211823`, strokeThickness: 3
        }).setOrigin(.5).setDepth(3).setResolution(4);
}
var FLOOR_TEXTURE_KEY = `floor`;
function createFloorTexture(e) {
    if (e.textures.exists(`floor`))
        return;
    let t = e.textures.createCanvas(FLOOR_TEXTURE_KEY, 32, 32), n = t.getContext(), r = new SeededRandom(7);
    n.fillStyle = `#1d1526`;
    n.fillRect(0, 0, 32, 32);
    for (let e = 0; e < 26; e++) {
        let e = Math.floor(r.range(0, 32)), t = Math.floor(r.range(0, 32));
        n.fillStyle = r.next() < .5 ? `#251c30` : `#171021`;
        n.fillRect(e, t, r.next() < .3 ? 3 : 1, 1);
    }
    for (let e = 0; e < 4; e++)
        n.fillStyle = `#2b3a2a`, n.fillRect(Math.floor(r.range(1, 30)), Math.floor(r.range(1, 29)), 1, 2);
    t.refresh();
}
function drawForestDecor(scene, arena) {
    scene.add.rectangle(0, 0, arena.width, arena.height, arena.floorTint ?? 0x18331f, .42).setOrigin(0, 0).setDepth(.6);
    const g = scene.add.graphics().setDepth(1.2);
    const rng = new SeededRandom(arena.seed ?? 19);
    if(arena.procedural){
        // Ground shapes match traversable corridors; no debug rings in expedition.
        for(const road of arena.roads){
            for(const [width,color] of [[road.halfWidth*2,0x303b28],[road.halfWidth*1.22,0x514936]]){
                g.lineStyle(width,color,1);
                for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i];g.lineBetween(a.x,a.y,b.x,b.y);}
                for(const p of road.points)g.fillStyle(color,1).fillCircle(p.x,p.y,width/2);
            }
        }
        for(const z of arena.zones){
            const outline=Array.from({length:32},(_,i)=>{const a=i*Math.PI/16,r=z.r+rng.range(14,44);return {x:z.x+Math.cos(a)*r,y:z.y+Math.sin(a)*r};});
            g.fillStyle(z.kind===`friendly`?0x414b31:z.kind===`boss`?0x343e30:0x3d4430,1).fillPoints(outline,true);
        }
        // Sparse, muted ground clusters break the flat prototype surfaces.
        for(let i=0;i<2600;i++){
            const x=Math.round(rng.range(0,arena.width)),y=Math.round(rng.range(0,arena.height));
            const inClearing=arena.zones.some(z=>Math.hypot(z.x-x,z.y-y)<z.r+30);
            const onRoad=arena.roads.some(road=>road.points.slice(1).some((b,k)=>forestSegmentDistance(x,y,road.points[k],b)<road.halfWidth*.60));
            const color=inClearing?0x68704a:onRoad?0x887252:0x405438;
            g.fillStyle(color,rng.range(.10,.24)).fillRect(x,y,Math.round(rng.range(2,12)),Math.round(rng.range(1,5)));
        }
    }
    for (let i = 0; i < 320; i++) {
        const x = Math.round(rng.range(0, arena.width)), y = Math.round(rng.range(0, arena.height)), r = rng.range(8, 22);
        g.fillStyle(rng.next() < .55 ? 0x203a24 : 0x294a2d, .2).fillCircle(x, y, r);
    }
    for (const z of arena.zones ?? []) {
        if(!arena.procedural){g.fillStyle(z.color, .12).fillCircle(z.x, z.y, z.r);
        g.lineStyle(4, z.color, .65).strokeCircle(z.x, z.y, z.r);}
        scene.add.text(z.x, z.y - z.r - 18, z.name, {
            fontFamily: `monospace`, fontSize: `16px`, color: `#f1ead7`, stroke: `#151015`, strokeThickness: 3
        }).setOrigin(.5).setDepth(3).setResolution(4);
    }
    if(!arena.procedural)scene.add.text(arena.width / 2, 54, `DARK FOREST TEST ROUTE`, {
        fontFamily: `monospace`, fontSize: `18px`, color: `#d9e5cd`, stroke: `#111`, strokeThickness: 3
    }).setOrigin(.5, 0).setDepth(3).setResolution(4).setAlpha(.9);
}
// RC37.68 — twilight atmosphere: cool colour grade, screen vignette and ground mist,
// all presentation-only and deterministic from the run seed.
function drawForestAtmosphere(scene, arena){
    if(new URLSearchParams(location.search).get('world-grade')==='off')return;
    const cam=scene.cameras.main, W=Math.max(2,cam.width||1366), H=Math.max(2,cam.height||768);
    const grade=scene.add.graphics().setDepth(188).setScrollFactor(0);
    grade.fillStyle(0x172b43,.09).fillRect(0,0,W,H);
    const vkey=`forest_vignette`;
    if(!scene.textures.exists(vkey)){
        const t=scene.textures.createCanvas(vkey,256,256),c=t.getContext();
        const g=c.createRadialGradient(128,128,30,128,128,190);
        g.addColorStop(0,`rgba(4,7,12,0)`);g.addColorStop(.72,`rgba(4,7,12,0)`);g.addColorStop(1,`rgba(3,5,9,0.66)`);
        c.fillStyle=g;c.fillRect(0,0,256,256);t.refresh();
    }
    scene.add.image(W/2,H/2,vkey).setScrollFactor(0).setDepth(189).setDisplaySize(W,H);
    const fog=scene.add.graphics().setDepth(1.4);
    const frng=new SeededRandom((arena.seed^0x0d5c2e)>>>0);
    for(let i=0;i<46;i++){
        const x=frng.range(0,arena.width),y=frng.range(0,arena.height),r=frng.range(80,230);
        fog.fillStyle(frng.next()<.5?0x1c2f22:0x24362a,frng.range(.05,.12)).fillEllipse(x,y,r*2,r*.62);
    }
}
// RC37.68 — each POI is a real location: the main structure is drawn exactly on its
// collider (z.building), with matching props and a ground accent. Props stay non-blocking.
function drawZoneStructure(scene, z, rng){
    const cx=z.x, cy=z.y, r=z.r, b=z.building;
    const g=scene.add.graphics().setDepth(3);
    const glow=scene.add.graphics().setDepth(4);
    const P=(key,x,y,scale=1,depth=3)=>{const im=scene.add.image(x,y,`forest_${key}`).setOrigin(.5,.75).setDepth(depth);im.setScale(scale);return im;};
    if(b){
        if(b.kind===`rect`){
            const style={village:{wall:0x5a4326,roof:0x6b5a2f},cemetery:{wall:0x3f3d46,roof:0x3a3a42},banditCamp:{wall:0x7a4632,roof:0x6b4a2f,tent:true},witchesHut:{wall:0x3f3a34,roof:0x4a3550},elfWish:{wall:0x4a6a52,roof:0x3a5644},abandonedPost:{wall:0x4a4a42,roof:0x5f5d55}}[z.id]??{wall:0x5a4326,roof:0x6b5a2f};
            const x=b.x,y=b.y,w=b.w,h=b.h;
            g.fillStyle(0x0c100b,.42).fillRect(x+4,y+6,w,h);
            g.fillStyle(style.wall,1).fillRect(x,y,w,h);
            g.fillStyle(0xffffff,.09).fillRect(x,y,w,4);
            g.fillStyle(0x000000,.25).fillRect(x,y+h-4,w,4);
            if(style.tent){
                g.fillStyle(style.roof,1).fillTriangle(x,y+h,x+w,y+h,x+w/2,y-14);
                g.fillStyle(0x3a2a16,1).fillRect(x+w/2-4,y+h-18,8,18);
            }else{
                g.fillStyle(style.roof,1).fillTriangle(x-6,y+2,x+w+6,y+2,x+w/2,y-18);
                g.fillStyle(0x241a10,1).fillRect(x+w/2-5,y+h-16,10,16);
            }
        }else{
            g.fillStyle(0x0a0d08,1).fillCircle(b.x,b.y,b.r);
            g.lineStyle(3,0x33281c,.9).strokeCircle(b.x,b.y,b.r);
        }
    }
    switch(z.id){
        case `village`:
            P(`well`,cx+20,cy+26,1.1); P(`barrel`,cx-26,cy-30); P(`crate`,cx+20,cy-34); P(`sign`,cx-16,cy+30);
            break;
        case `cemetery`:
            for(let i=0;i<6;i++){const a=i*Math.PI/3+rng.range(-.18,.18),rr=r*.58;P(i%2?`cross`:`grave`,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,.9);}
            P(`sarcophagus`,cx+34,cy+10,1.15);
            break;
        case `wolfPit`:
            for(let i=0;i<8;i++){const a=i*Math.PI/4;P(i%2?`rubble`:`stone`,cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.45,.9);}
            break;
        case `banditCamp`:
            {const fire=(x,y)=>{glow.fillStyle(0xffa03a,.16).fillCircle(x,y,26);glow.fillStyle(0xff7a22,.30).fillCircle(x,y,15);g.fillStyle(0x5a2a10,1).fillTriangle(x-4,y+3,x+4,y+3,x,y-10);g.fillStyle(0xffd45a,1).fillTriangle(x-2,y+2,x+2,y+2,x,y-6);};
            fire(cx+14,cy+24); P(`crate`,cx-24,cy+28); P(`barrel`,cx+26,cy-30); P(`chest`,cx+14,cy+34);}
            break;
        case `witchesHut`:
            glow.fillStyle(0x7a3f8f,.18).fillCircle(cx+18,cy+20,24);
            P(`pot`,cx+18,cy+20,1.1); P(`pot`,cx+28,cy+28,.9); P(`barrel`,cx-28,cy+28);
            break;
        case `elfWish`:
            glow.fillStyle(0x4fd0c0,.20).fillCircle(cx,cy-8,r*.5);
            P(`statue`,cx-28,cy+16,1.05); P(`pot`,cx+30,cy+18);
            break;
        case `abandonedPost`:
            P(`arch`,cx+30,cy-8,.95); P(`crate`,cx+10,cy+32); P(`barrel`,cx-28,cy-26); P(`chest`,cx+26,cy+24);
            break;
        case `ancientTree`:
            glow.fillStyle(0x4faeff,.16).fillCircle(cx,cy,r*.62);
            glow.fillStyle(0x7fd0ff,.10).fillCircle(cx,cy,r*.42);
            P(`tree0`,cx,cy,2.6,4);
            for(let i=0;i<6;i++){const a=i*Math.PI/3;P(i%2?`rubble`:`stone`,cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.6,.85);}
            break;
    }
}
// RC37.73 — галявина: майже чорна земля з ледь помітною текстурою і клаптиками, що натякають на поверхню
// (трава, бруд, камінці, квіти, калюжі-болото). Усе дрібне запікається в землю шматками 512×512 — без об'єктів у кадрі.
// Над землею: рідкі дерева (колізія — лише стовбур), стіни «забудованих» зон, споруди зон. Арт — world/terrain-art.js.
var GLADE_LOOK = ({
    ground:`#121318`, grain:[`#15161c`,`#0f1014`,`#17181e`,`#13151a`], grainShare:.10,
    road:`rgba(64,52,40,0.13)`,
    zoneFloor:{village:`rgba(70,54,38,0.22)`, banditCamp:`rgba(74,52,36,0.22)`, cemetery:`rgba(58,58,68,0.18)`, abandonedPost:`rgba(60,60,54,0.18)`,
        wolfPit:`rgba(58,46,36,0.20)`, witchesHut:`rgba(52,40,62,0.18)`, elfWish:`rgba(40,64,56,0.18)`, ancientTree:`rgba(36,54,64,0.18)`},
    // Скільки клаптиків на 100×100 одиниць поля; scale — пікселі арту → одиниці поля.
    per100:{patch:.16, tuft:1.2, flake:.45, flower:.12, puddle:.02, prop:.06}, scale:.5,
    treeSets:[{set:`d`,n:6,w:3},{set:`g`,n:6,w:2},{set:`o`,n:6,w:1},{set:`a`,n:3,w:.35}],
    palisade:{stake:0x5c4430, light:0x7d5f40, dark:0x35261a, tip:0x8f6f4a}
});
function drawExpeditionForest(scene,arena){
    const L=GLADE_LOOK,rng=new SeededRandom((arena.seed^0x1717d0)>>>0),size=512,img=key=>scene.textures.get(`terrain_${key}`).getSourceImage();
    const has=key=>scene.textures.exists(`terrain_${key}`),pick=(prefix,n)=>`${prefix}${Math.floor(rng.next()*n)}`;
    const count=prefix=>Object.keys(TERRAIN_ART).filter(k=>new RegExp(`^${prefix}\\d+$`).test(k)).length;
    const N={patch:count(`patch`),tuft:count(`tuft`),flake:count(`flake`),flower:count(`flower`),rock:count(`rock`),bush:count(`bush_d`),stump:count(`stump`)};
    // Ледь помітне зерно землі — візерунок 64×64.
    const grainKey=`glade_grain`;
    if(!scene.textures.exists(grainKey)){const t=scene.textures.createCanvas(grainKey,64,64),c=t.getContext(),gr=new SeededRandom(97);
        c.fillStyle=L.ground;c.fillRect(0,0,64,64);
        for(let i=0;i<64*64*L.grainShare;i++){c.fillStyle=L.grain[Math.floor(gr.next()*L.grain.length)];c.fillRect(Math.floor(gr.range(0,64)),Math.floor(gr.range(0,64)),gr.next()<.25?2:1,1);}
        t.refresh();}
    // Клаптики: «мокрі» місця щільності — бруд і калюжі, «сухі» — трава й квіти.
    /** @type {Array<any>} */
    const decals=[];
    const wet=makeForestDensity((arena.seed^0x7a11e)>>>0),area=arena.width*arena.height/1e4;
    const inBuilding=(x,y)=>arena.zones.some(z=>(z.building?.kind===`rect`&&x>z.building.x-6&&x<z.building.x+z.building.w+6&&y>z.building.y-6&&y<z.building.y+z.building.h+6)
        ||(z.rect&&x>z.rect.x+20&&x<z.rect.x+z.rect.w-20&&y>z.rect.y+20&&y<z.rect.y+z.rect.h-20));
    const add=(kind,key,x,y,sc=L.scale)=>{if(!inBuilding(x,y))decals.push({kind,key,x,y,sc});};
    for(let i=0;i<area*L.per100.patch;i++){const x=rng.range(0,arena.width),y=rng.range(0,arena.height);if(wet(x,y)<.12)add(`img`,pick(`patch`,N.patch),x,y,L.scale*rng.range(.7,1.2));}
    for(let i=0;i<area*L.per100.tuft;i++){const x=rng.range(0,arena.width),y=rng.range(0,arena.height);if(rng.next()<.75+wet(x,y))add(`img`,pick(`tuft`,N.tuft),x,y);}
    for(let i=0;i<area*L.per100.flake;i++){const x=rng.range(0,arena.width),y=rng.range(0,arena.height),n=1+Math.floor(rng.next()*3);
        for(let k=0;k<n;k++)add(`img`,pick(`flake`,N.flake),x+rng.range(-14,14),y+rng.range(-10,10));}
    for(let i=0;i<area*L.per100.flower;i++){const x=rng.range(0,arena.width),y=rng.range(0,arena.height);if(wet(x,y)<0)add(`img`,pick(`flower`,N.flower),x,y);}
    for(let i=0;i<area*L.per100.puddle;i++){const x=rng.range(0,arena.width),y=rng.range(0,arena.height);if(wet(x,y)>.08)decals.push({kind:`puddle`,x,y,rx:rng.range(14,34),ry:rng.range(7,15)});}
    for(let i=0;i<area*L.per100.prop;i++){const x=rng.range(0,arena.width),y=rng.range(0,arena.height),r=rng.next();
        add(`img`,r<.45?pick(`bush_d`,N.bush):r<.7?pick(`rock`,N.rock):r<.85?pick(`stump`,N.stump):pick(`bush_g`,N.bush),x,y,L.scale*rng.range(.8,1.1));}
    const walled=new Set(arena.solids.filter(s=>s.type===`wall`).map(s=>s.zone));
    for(const z of arena.zones){
        if(z.pack)continue;
        // У кладовищі й руїнах — більше кам'яних плиток (як на пікчі-референсі).
        const extra=z.id===`cemetery`||z.id===`abandonedPost`?40:12;
        for(let i=0;i<extra;i++){const a=rng.range(0,TAU),d=Math.sqrt(rng.next())*z.r*.75;add(`img`,pick(`flake`,N.flake),z.x+Math.cos(a)*d,z.y+Math.sin(a)*d);}
    }
    for(let y=0;y<arena.height;y+=size)for(let x=0;x<arena.width;x+=size){
        const w=Math.min(size,arena.width-x),h=Math.min(size,arena.height-y),key=`forest_ground_${x}_${y}`;
        if(scene.textures.exists(key))scene.textures.remove(key);
        const tex=scene.textures.createCanvas(key,w,h),ctx=tex.getContext();
        ctx.imageSmoothingEnabled=false;ctx.translate(-x,-y);
        ctx.fillStyle=ctx.createPattern(scene.textures.get(grainKey).getSourceImage(),`repeat`);ctx.fillRect(x,y,w,h);
        // Стежки: ледь темніший витоптаний ґрунт, щоб читався шлях між зонами.
        ctx.lineJoin=`round`;ctx.lineCap=`round`;ctx.strokeStyle=L.road;
        for(const road of arena.roads){ctx.beginPath();road.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineWidth=road.halfWidth*.7;ctx.stroke();}
        for(const z of arena.zones){
            if(z.pack)continue;
            ctx.fillStyle=L.zoneFloor[z.id]??`rgba(60,60,60,0.16)`;
            if(walled.has(z.id)){const S=Math.round(z.r*FOREST_GLADE.walls.half);ctx.fillRect(z.x-S,z.y-S,S*2,S*2);}
            else{ctx.beginPath();for(let i=0;i<40;i++){const a=i*Math.PI/20,r=z.r*.85+10*Math.sin(i*1.8+z.x)+8*Math.sin(i*.63+z.y);i?ctx.lineTo(z.x+Math.cos(a)*r,z.y+Math.sin(a)*r):ctx.moveTo(z.x+Math.cos(a)*r,z.y+Math.sin(a)*r);}ctx.closePath();ctx.fill();}
        }
        for(const d of decals){
            if(d.kind===`puddle`){
                if(d.x+d.rx<x||d.x-d.rx>x+w||d.y+d.ry<y||d.y-d.ry>y+h)continue;
                ctx.fillStyle=`#1a2422`;ctx.beginPath();ctx.ellipse(d.x,d.y,d.rx+2,d.ry+2,0,0,TAU);ctx.fill();
                ctx.fillStyle=`#0b1214`;ctx.beginPath();ctx.ellipse(d.x,d.y,d.rx,d.ry,0,0,TAU);ctx.fill();
                ctx.fillStyle=`rgba(90,120,130,0.10)`;ctx.beginPath();ctx.ellipse(d.x-d.rx*.25,d.y-d.ry*.3,d.rx*.45,d.ry*.3,0,0,TAU);ctx.fill();
                continue;
            }
            if(!has(d.key))continue;
            const s=img(d.key),dw=Math.round(s.width*d.sc),dh=Math.round(s.height*d.sc);
            if(d.x+dw<x||d.x-dw>x+w||d.y+dh<y||d.y-dh>y+h)continue;
            ctx.drawImage(s,Math.round(d.x-dw/2),Math.round(d.y-dh*.8),dw,dh);
        }
        ctx.resetTransform();tex.refresh();scene.add.image(x,y,key).setOrigin(0).setDepth(.5);
        scene.events.once(`shutdown`,()=>{if(scene.textures.exists(key))scene.textures.remove(key);});
    }
    // Дерева: колізія — лише стовбур (s.r), крона (s.vr) — малюнок над землею.
    const shadow=scene.add.graphics().setDepth(2),weights=L.treeSets.reduce((n,t)=>n+t.w,0);
    for(const s of arena.solids){
        if(s.type!==`tree`)continue;
        let r=rng.next()*weights,set=L.treeSets[0];for(const t of L.treeSets){if(r<t.w){set=t;break;}r-=t.w;}
        const key=s.vr<29&&rng.next()<.35?pick(`pine`,4):`tree_${set.set}${Math.floor(rng.next()*set.n)}`;
        shadow.fillStyle(0x050608,.5).fillEllipse(s.x+3,s.y+2,s.vr*1.6,s.vr*.55);
        if(!has(key)){shadow.fillStyle(0x1d2a22,1).fillCircle(s.x,s.y-s.vr,s.vr);continue;}
        const im=scene.add.image(s.x,s.y,`terrain_${key}`).setOrigin(.5,.94).setDepth(5);
        im.setScale(s.vr*2.3/im.width);if(rng.next()<.5)im.setFlipX(true);
    }
    drawGladeWalls(scene,arena);
    for(const z of arena.zones){
        // RC37.96: арена пака — своя земля, оклюдери, вогонь і крони (world/arena-pack.js); інакше — процедурна споруда.
        if(z.pack)drawPackZone(scene,arena,z);else drawZoneStructure(scene,z,rng);
        const ty=z.rect?z.rect.y+28:z.y-z.r-18;
        scene.add.text(z.x,ty,z.name,{fontFamily:`monospace`,fontSize:`16px`,color:z.event?`#e8d58a`:`#d4c9ac`,stroke:`#171a13`,strokeThickness:3}).setOrigin(.5).setDepth(11).setResolution(2);
        if(z.event&&z.place)scene.add.text(z.x,ty+15,z.place,{fontFamily:`monospace`,fontSize:`11px`,color:`#a89f86`,stroke:`#171a13`,strokeThickness:3}).setOrigin(.5).setDepth(11).setResolution(2);
    }
    drawForestAtmosphere(scene,arena);
}
// Стіни зон: камінь (аркова стіна з паку; бокові — кам'яний парапет), руїна (те саме, місцями нижче й з уламками), частокіл.
function drawGladeWalls(scene,arena){
    const P=GLADE_LOOK.palisade,g=scene.add.graphics().setDepth(3);
    for(const s of arena.solids){
        if(s.type!==`wall`)continue;
        const horiz=s.side===`n`||s.side===`s`;
        g.fillStyle(0x050608,.45).fillRect(s.x+3,s.y+4,s.w,s.h);
        if(s.style===`wood`){
            if(horiz)for(let x=s.x;x<s.x+s.w;x+=5){const top=s.y+s.h-24-((x*7)%3);
                g.fillStyle(P.stake,1).fillRect(x,top,5,s.y+s.h-top);g.fillStyle(P.light,1).fillRect(x,top,1,s.y+s.h-top);g.fillStyle(P.dark,1).fillRect(x+4,top,1,s.y+s.h-top);
                g.fillStyle(P.tip,1).fillTriangle(x,top,x+5,top,x+2.5,top-4);}
            else for(let y=s.y;y<s.y+s.h;y+=5){const top=y-16;
                g.fillStyle(P.dark,1).fillRect(s.x+1,top,s.w-2,21);g.fillStyle(P.stake,1).fillRect(s.x+2,top,s.w-4,20);g.fillStyle(P.light,1).fillRect(s.x+2,top,s.w-4,1);
                g.fillStyle(P.tip,1).fillTriangle(s.x+2,top,s.x+s.w-2,top,s.x+s.w/2,top-4);}
            continue;
        }
        const low=s.style===`ruin`?.6:1;
        if(horiz&&scene.textures.exists(`terrain_wall_arch`)){
            const hgt=Math.round(32*low);
            scene.add.tileSprite(s.x,s.y+s.h-hgt,s.w,hgt,`terrain_wall_arch`).setOrigin(0).setTileScale(.5).setDepth(3);
        }else if(scene.textures.exists(`terrain_wall_cap`)){
            scene.add.tileSprite(s.x+s.w/2,s.y+s.h/2,s.h,s.w,`terrain_wall_cap`).setTileScale(.5,.5*s.w/16).setAngle(90).setDepth(3).setAlpha(low<1?.85:1);
        }else g.fillStyle(0x3a3840,1).fillRect(s.x,s.y,s.w,s.h);
        // Стовпчики на кінцях і уламки біля проломів руїни.
        for(const [px,py] of horiz?[[s.x,s.y+s.h],[s.x+s.w,s.y+s.h]]:[[s.x+s.w/2,s.y+4],[s.x+s.w/2,s.y+s.h+4]])
            if(scene.textures.exists(`terrain_pillar_broken`))scene.add.image(px,py,`terrain_pillar_broken`).setOrigin(.5,.9).setScale(.42*low).setDepth(3.1);
    }
}

function drawArena(scene, arena) {
    if(arena.pack){drawPackArena(scene,arena);return;}
    if(arena.procedural){drawExpeditionForest(scene,arena);return;}
    createFloorTexture(scene);
    scene.add.tileSprite(0, 0, arena.width, arena.height, FLOOR_TEXTURE_KEY).setOrigin(0, 0).setDepth(0);
    if (arena.decor === `forest`) drawForestDecor(scene, arena);
    let g = scene.add.graphics().setDepth(5);
    for (let s of arena.solids)
        if (arena.decor === `forest`) {
            if (s.kind === `rect`) {
                g.fillStyle(0x2f261c, 1).fillRect(s.x, s.y, s.w, s.h);
                if (s.x >= 0 && s.y >= 0 && s.x + s.w <= arena.width && s.y + s.h <= arena.height) {
                    g.fillStyle(0x544131, 1).fillRect(s.x, s.y, s.w, s.h);
                    g.fillStyle(0x7e6a50, 1).fillRect(s.x, s.y, s.w, 3);
                    g.fillStyle(0x33271c, 1).fillRect(s.x, s.y + s.h - 3, s.w, 3);
                }
            } else {
                if(arena.procedural){
                    const r=s.r,x=s.x,y=s.y;
                    g.fillStyle(0x121d17,1).fillCircle(x,y,r);
                    g.fillStyle(0x263727,1).fillCircle(x-r*.13,y-r*.16,r*.79);
                    g.fillStyle(0x304632,1).fillCircle(x-r*.29,y-r*.31,r*.52);
                    g.fillStyle(0x344b32,1).fillCircle(x+r*.23,y-r*.22,r*.43);
                    g.fillStyle(0x3c5038,1).fillCircle(x-r*.19,y-r*.45,r*.30);
                }else{
                    g.fillStyle(0x223123, 1).fillCircle(s.x, s.y, s.r);
                    g.fillStyle(0x385338, 1).fillCircle(s.x - 2, s.y - 3, Math.max(3, s.r - 4));
                    g.fillStyle(0x6d8e63, .95).fillCircle(s.x - 6, s.y - 8, Math.max(3, s.r * .3));
                }
            }
        } else {
            s.kind === `rect` ? (g.fillStyle(722704, 1).fillRect(s.x, s.y, s.w, s.h), s.x >= 0 && s.y >= 0 && s.x + s.w <= arena.width && s.y + s.h <= arena.height && (g.fillStyle(7234424, 1).fillRect(s.x, s.y, s.w, s.h), g.fillStyle(9142166, 1).fillRect(s.x, s.y, s.w, 3), g.fillStyle(5063768, 1).fillRect(s.x, s.y + s.h - 3, s.w, 3))) : (g.fillStyle(5063768, 1).fillCircle(s.x, s.y, s.r), g.fillStyle(7234424, 1).fillCircle(s.x - 2, s.y - 3, s.r - 4), g.fillStyle(9142166, 1).fillCircle(s.x - 5, s.y - 7, Math.max(3, s.r * .35)));
        }
    g.lineStyle(2, arena.decor === `forest` ? 0x2c5234 : 3813194, 1).strokeRect(0, 0, arena.width, arena.height);
    arena.decor === `castle` && drawCastleDecor(scene, arena);
}
