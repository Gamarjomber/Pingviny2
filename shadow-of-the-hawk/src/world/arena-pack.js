// Арени «Тёмного лесу» (пак efb_dark_forest_prod, дані — src/data/arena-pack.js).
// Арт намальовано для героя ~120 px; у світі герой ~26 одиниць, а камера має зум 3 —
// тому 1 піксель арту = 1/3 одиниці світу = 1 піксель екрана (чисто, без перемасштабування).
var ARENA_ART_SCALE = 1 / 3;
// Порядок — для циклу в Endless і детермінованого вибору за сидом.
var ARENA_PACK_ORDER = [`monastery`, `ruins`, `wolfpit`, `gnolls`, `kobolds`, `village`, `graveyard`, `oldtree`, `well`, `caravan`, `thicket`, `river`, `bossfront`];
// Тема арени: назва, вороги, бос (стоїть на позначці boss, інакше в центрі).
var ARENA_THEMES = {
    monastery: {name: `Monastery`, pool: [`huskGuard`, `huskGuard`, `graveHusk`], boss: `graveKnight`},
    ruins:     {name: `Ruins`, pool: [`koboldKnife`, `koboldSpear`, `koboldSlinger`, `ratman`, `hoodedHexer`], boss: `gnollCleaver`},
    wolfpit:   {name: `Wolf Pit`, pool: [`forestWolf`, `forestWolf`, `wildBoar`], boss: `direWolf`},
    gnolls:    {name: `Gnoll Camp`, pool: [`gnollRaider`, `gnollRaider`, `gnollSkirmisher`], boss: `gnollCleaver`},
    kobolds:   {name: `Kobold Mine`, pool: [`koboldKnife`, `koboldSpear`, `koboldSlinger`, `hoodedHexer`], boss: `gnollCleaver`},
    village:   {name: `Village`, pool: [`koboldKnife`, `koboldSpear`, `ratman`], boss: `gnollCleaver`},
    graveyard: {name: `Graveyard`, pool: [`huskGuard`, `graveHusk`, `graveHusk`], boss: `graveKnight`},
    oldtree:   {name: `Ancient Tree`, pool: [`forestWolf`, `forestSpider`, `wildBoar`], boss: `guardianBeast`},
    well:      {name: `Old Well`, pool: [`forestSpider`, `huskGuard`, `lizard`], boss: `forestSerpent`},
    caravan:   {name: `Caravan Road`, pool: [`gnollRaider`, `koboldSpear`, `koboldSlinger`], boss: `gnollCleaver`},
    thicket:   {name: `Thicket`, pool: [`forestSpider`, `forestWolf`, `lizard`], boss: `forestSerpent`},
    river:     {name: `River Crossing`, pool: [`lizard`, `lizard`, `forestWolf`], boss: `forestSerpent`},
    bossfront: {name: `Broken Wall`, pool: [`gnollRaider`, `gnollSkirmisher`, `huskGuard`], boss: `guardianBeast`}
};
// Глибина Y-сортування: та сама шкала, що SquadView.heroDepth (9.2..10.8 за висотою світу).
function arenaSortDepth(arena, worldY) { return 9.2 + 1.6 * clamp(worldY / Math.max(1, arena.height), 0, 1); }
/** Назва арени для сиду (детерміновано). */
function packArenaForSeed(seed) { return ARENA_PACK_ORDER[(seed >>> 0) % ARENA_PACK_ORDER.length]; }

function freeZonePoint(width,height,solids,x,y,radius){
    for(let d=0;d<Math.max(width,height);d+=8){
        for(let i=0,n=Math.max(1,Math.round(d/4));i<n;i++){
            const angle=i/n*Math.PI*2;
            const px=Math.round(x+Math.cos(angle)*d),py=Math.round(y+Math.sin(angle)*d);
            if(px>radius&&py>radius&&px<width-radius&&py<height-radius&&!solidContact(solids,px,py,radius))return {x:px,y:py};
        }
    }
    return {x:Math.round(width/2),y:Math.round(height/2)};
}

/**
 * Builds a standalone campaign arena from the same modules used by Dark Forest.
 * @param {string} name ключ ARENA_PACK
 * @param {{forestSpawns?: boolean}} [options] forestSpawns — вороги за темою (Endless); інакше як у кампанії
 * @returns {any}
 */
function createPackArena(name, seed = 1, options = {}) {
    const data = ARENA_PACK[name], theme = ARENA_THEMES[name], k = ARENA_ART_SCALE;
    const width = Math.round(data.size[0] * k), height = Math.round(data.size[1] * k), rng = new SeededRandom(seed >>> 0 || 1);
    const s = v => Math.round(v * k * 100) / 100;
    const modules = instantiateZone(name, seed, 0, 0);
    /** @type {Array<any>} */
    const solids = [
        {kind: `rect`, x: -64, y: -64, w: width + 128, h: 64}, {kind: `rect`, x: -64, y: height, w: width + 128, h: 64},
        {kind: `rect`, x: -64, y: 0, w: 64, h: height}, {kind: `rect`, x: width, y: 0, w: 64, h: height},
        ...modules.flatMap(object => object.solid ? [object.solid] : [])
    ];
    const marks = data.marks.map(([kind, x, y]) => ({kind, x: s(x), y: s(y)}));
    const cx = width / 2, cy = height / 2, entries = marks.filter(m => m.kind === `entry`);
    // Старт — випадковий вхід (або огнева точка, якщо входів нема), зсунутий на вільну землю.
    const starts = entries.length ? entries : marks.filter(m => m.kind === `firing_point`);
    const entry = starts.length ? starts[Math.floor(rng.next() * starts.length)] : {x: cx, y: cy};
    const start = freeZonePoint(width,height,solids,entry.x + (cx - entry.x) * .08, entry.y + (cy - entry.y) * .08,26);
    const spawn = {x: start.x, y: start.y, heading: Math.atan2(cy - start.y, cx - start.x)};
    const bossMark = marks.find(m => m.kind === `boss`) ?? {x: cx, y: cy};
    /** @type {Array<any>} */
    const zones = [
        {id: `${name}Start`, name: theme.name, x: spawn.x, y: spawn.y, r: 90, color: 0x66b36d, kind: `friendly`, pool: []},
        {id: name, name: theme.name, x: cx, y: cy, r: Math.hypot(width, height), color: 0xbf604f, kind: `hostile`, pool: theme.pool},
        {id: `${name}Boss`, name: theme.name, x: bossMark.x, y: bossMark.y, r: 120, color: 0x5f89c4, kind: `boss`, pool: theme.pool, boss: theme.boss}
    ];
    // Вихід кампанії — найдальша від старту позначка (вхід, огнева точка, бос, подія) на вільній землі.
    const far = [...marks].sort((a, b) => Math.hypot(b.x - spawn.x, b.y - spawn.y) - Math.hypot(a.x - spawn.x, a.y - spawn.y))[0] ?? {x: width - spawn.x, y: height - spawn.y};
    const exit = {...freeZonePoint(width,height,solids,far.x + (cx - far.x) * .12, far.y + (cy - far.y) * .12,30), r: 50};
    return {
        width, height, seed: seed >>> 0, pack: name, packTheme: theme, solids, spawn, marks, exit, modules, roads: [],
        zones: options.forestSpawns ? zones : [], decor: options.forestSpawns ? `forest` : `pack`,
        floorTint: 0x18331f, defaultEnemyPool: theme.pool
    };
}

/**
 * Instantiates local art coordinates in world units. Sprites and collision use
 * the same pivot; no collision masks or composed images are loaded.
 */
function instantiateZone(name, seed, ox, oy) {
    const data=ZONE_BLUEPRINTS[name], k=ARENA_ART_SCALE;
    const reserved=[
        ...data.marks.map(([,x,y])=>[x*k+ox,y*k+oy,data.clearance.mark*k]),
        ...data.ports.map(([,x,y])=>[x*k+ox,y*k+oy,data.clearance.port*k])
    ];
    /** @type {Array<any>} */
    const objects=[];
    const create=(id, artX, artY, flip, local, scale=k, size=null, strip=false, turns=0)=>{
        const x=ox+artX*k, y=oy+artY*k;
        const asset=ZONE_MODULE_ASSETS[id];
        let footprint=null;
        if(local){
            const [dx,dy,w,h]=local.map(value=>value*scale);
            footprint=[[dx,dy,w,h],[-dy-h,dx,h,w],[-dx-w,-dy-h,w,h],[dy,-dx-w,h,w]][turns];
        }
        const solid=footprint?{kind:'rect',type:'arena',zone:name,x:x+footprint[0],y:y+footprint[1],w:footprint[2],h:footprint[3]}:null;
        const layer=strip?(solid&&id!=='tile_r_water'?'object':'tile'):asset.layer;
        return {id,x,y,flip,scale,turns,size,layer,solid,footprint,onMove:null};
    };
    for(const [id,x,y,w,h,foot] of data.strips){
        const local=foot?(id==='tile_r_water'?[-w/2,-h,w,h]:[-w/2,-foot,w,foot]):null;
        objects.push(create(id,x,y,false,local,k,[w,h],true));
    }
    for(const [id,x,y,flip,local,baseScale=1,turns=0] of data.objects){
        const asset=ZONE_MODULE_ASSETS[id], variant=data.variation[asset.variation];
        // An edit to one blueprint entry leaves every other prop's variation intact.
        const objectSeed=(seed^Math.imul(x,0x45d9f3b)^Math.imul(y,0x19a42bb1))>>>0;
        const rng=new SeededRandom(objectSeed||1);
        if(variant&&rng.next()>variant[0])continue;
        const jitter=variant?variant[1]:0;
        const scale=k*baseScale*(variant?rng.range(1-variant[2],1+variant[2]):1);
        const m=create(id,x+rng.range(-jitter,jitter),y+rng.range(-jitter,jitter),!!flip,local,scale,null,false,turns);
        if(m.solid&&reserved.some(([x,y,r])=>solidContact([m.solid],x,y,r))){
            if(variant)continue;
            const authored=create(id,x,y,!!flip,local,k*baseScale,null,false,turns);
            if(!reserved.some(([x,y,r])=>solidContact([authored.solid],x,y,r)))objects.push(authored);
            continue;
        }
        objects.push(m);
    }
    return objects;
}
/** Repositions a single mounted module and its existing collider. */
function moveZoneObject(object,x,y){
    object.x=x;object.y=y;
    if(object.solid){
        object.solid.x=x+object.footprint[0];
        object.solid.y=y+object.footprint[1];
    }
    object.onMove?.();
}
const ZONE_STRIP_TRIM={
    tile_r_face:['tile_r_cap','tile_r_plinth'],
    tile_r_pal_face:[null,'tile_r_pal_base'],
    tile_r_cliff:['tile_r_clifftop',null]
};
function preloadZoneModules(scene,names){
    const assets=new Set();
    for(const name of names){
        const data=ZONE_BLUEPRINTS[name];
        if(!data)continue;
        for(const [id] of data.objects)assets.add(id);
        for(const [id] of data.strips){
            assets.add(id);
            for(const tile of ZONE_STRIP_TRIM[id]??[])if(tile)assets.add(tile);
        }
    }
    for(const id of assets){
        const key='zone_'+id;
        if(!scene.textures.exists(key))scene.load.image(key,ZONE_MODULE_ASSETS[id].src);
        const fx=ARENA_FIRE_FX[id];
        if(fx&&!scene.textures.exists('arenafx_'+id))scene.load.spritesheet('arenafx_'+id,fx.sheet,{frameWidth:fx.w,frameHeight:fx.h});
    }
}
function preloadPackArena(scene,name){preloadZoneModules(scene,[name]);}
function preloadPackZones(scene,world){preloadZoneModules(scene,world.zones.map(z=>z.pack));}

// A reusable terrain patch is composed from a single material tile. The
// feathered outline avoids a rectangular seam against the shared forest soil.
function zoneEarthTexture(scene,key,width,height){
    const patch=key+'_'+width+'x'+height;
    if(scene.textures.exists(patch))return patch;
    const texture=scene.textures.createCanvas(patch,width,height), ctx=texture.getContext();
    ctx.fillStyle=ctx.createPattern(scene.textures.get(key).getSourceImage(),'repeat');
    ctx.fillRect(0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height);
    const across=Array.from({length:width},(_,x)=>{
        const u=(x+.5)*2/width-1;
        return u*u-.065*Math.sin(x*.044)-.035*Math.sin(x*.117);
    });
    for(let y=0;y<height;y++){
        const v=(y+.5)*2/height-1;
        const down=v*v-.075*Math.sin(y*.061)-.025*Math.cos(y*.14);
        for(let x=0;x<width;x++){
            const opacity=clamp((.98-across[x]-down)/.29,0,1)*.70;
            pixels.data[4*(y*width+x)+3]=Math.round(opacity*255);
        }
    }
    ctx.putImageData(pixels,0,0);
    texture.refresh();
    return patch;
}

// Project the existing module's alpha onto the ground. Work in source pixels so
// rotated or mirrored props still cast away from the same world-space light.
function zoneCastShadow(scene,object,asset){
    const base=Math.round((object.solid.y+object.solid.h*.66-object.y)/object.scale);
    const key=['zoneShade',object.id,object.turns,Number(object.flip),base].join('_');
    const [w,h]=asset.size,[px,py]=asset.pivot;
    const project=new DOMMatrix([1,0,-.52,-.30,.52*base,1.30*base])
        .rotate(object.turns*90).translate(-px,-py);
    if(object.flip)project.translateSelf(w,0).scaleSelf(-1,1);
    const corners=[[0,0],[w,0],[0,h],[w,h]].map(([x,y])=>project.transformPoint({x,y}));
    const left=Math.floor(Math.min(...corners.map(p=>p.x))),top=Math.floor(Math.min(...corners.map(p=>p.y)));
    if(!scene.textures.exists(key)){
        const width=Math.ceil(Math.max(...corners.map(p=>p.x)))-left+1;
        const height=Math.ceil(Math.max(...corners.map(p=>p.y)))-top+1;
        const texture=scene.textures.createCanvas(key,width,height),ctx=texture.getContext();
        ctx.imageSmoothingEnabled=false;
        ctx.setTransform(project.a,project.b,project.c,project.d,project.e-left,project.f-top);
        ctx.drawImage(scene.textures.get('zone_'+object.id).getSourceImage(),0,0,w,h);
        ctx.resetTransform();ctx.globalCompositeOperation='source-in';
        ctx.fillStyle='#0c1015';ctx.fillRect(0,0,width,height);
        texture.refresh();texture.setFilter(PhaserEngine.Textures.FilterMode.NEAREST);
    }
    const sprite=scene.add.image(0,0,key).setOrigin(0);
    return {sprite,left,top};
}
function mountZoneShadow(scene,object,asset,backdrop){
    // Backdrop soil sits at -0.969. Both shadows belong above it and below the props.
    const depth=backdrop?-.95:3;
    const cast=zoneCastShadow(scene,object,asset);
    cast.sprite.setScale(object.scale).setDepth(depth);
    const contact=scene.add.graphics().setDepth(depth+.0001);
    const shadows=(scene.worldLabShadows??=new Set());
    for(const node of [cast.sprite,contact]){
        shadows.add(node);node.setAlpha(Math.min(1,.58*(scene.worldLabGrade?.contact??1)));
    }
    return ()=>{
        cast.sprite.setPosition(object.x+cast.left*object.scale,object.y+cast.top*object.scale);
        const {x,y,w,h}=object.solid;
        contact.clear().fillStyle(0x101217,.58);
        if(/wagon|cart/.test(object.id)){
            for(const fraction of [.24,.76]){
                const horizontal=object.turns%2===0;
                const cx=x+w*(horizontal?fraction:.5),cy=y+h*(horizontal?.9:fraction);
                contact.fillEllipse(cx,cy,Math.max(3,Math.min(w,h)*.42),Math.max(1.5,Math.min(w,h)*.15));
            }
        }else{
            contact.fillEllipse(x+w*.5,y+h*.86,w*.82,Math.max(1.5,Math.min(h*.28,6)));
        }
    };
}

function drawZoneModules(scene,arena,modules,backdrop=false){
    for(const object of modules){
        const {id,size,layer,scale,flip,solid}=object,asset=ZONE_MODULE_ASSETS[id], key='zone_'+id;
        const prop=layer==='object'||layer==='decor';
        const [px,py]=asset.pivot,[w,h]=asset.size;
        const earth=size&&/^tile_r_(dirt|grass)/.test(id);
        const art=earth?scene.add.image(object.x,object.y,zoneEarthTexture(scene,key,size[0],size[1])).setOrigin(.5,1):
            size?scene.add.tileSprite(object.x,object.y,size[0],size[1],key).setOrigin(.5,1):
            scene.add.image(object.x,object.y,key).setOrigin(px/w,py/h);
        art.setScale(scale).setFlipX(flip).setAngle(object.turns*90).setData('zoneObject',object);
        shadeWorldGround(scene,art,layer==='tile'?0xd9e1e8:0xf0f0ef);
        if(backdrop)art.setTint(0xa6a090);
        const [capId,baseId]=solid&&size?ZONE_STRIP_TRIM[id]??[]:[];
        const makeTrim=(tile,height)=>tile?shadeWorldGround(scene,
            scene.add.tileSprite(object.x,object.y,size[0],height,'zone_'+tile).setOrigin(.5,1).setScale(scale),0xe2e7ec):null;
        const cap=makeTrim(capId,15),base=makeTrim(baseId,Math.min(18,size?.[1]*.28));
        const moveShadow=solid&&prop&&!size?mountZoneShadow(scene,object,asset,backdrop):null;
        const [lightY,radius,[r,g,b]]=asset.light??[0,0,[0,0,0]];
        const [lx,ly]=[[0,lightY],[-lightY,0],[0,-lightY],[lightY,0]][object.turns];
        const moveLight=radius?addWorldLight(scene,object.x+lx*scale,object.y+ly*scale,radius*scale,r<<16|g<<8|b):null;
        const fx=ARENA_FIRE_FX[id], anim='arenafx_'+id;
        let flame=null;
        if(fx&&scene.textures.exists(anim)){
            if(!scene.anims.exists(anim+'_loop'))scene.anims.create({key:anim+'_loop',frames:scene.anims.generateFrameNumbers(anim,{start:0,end:fx.frames-1}),frameRate:fx.fps,repeat:-1});
            flame=scene.add.sprite(object.x,object.y,anim).setOrigin(0).setScale(scale);
            flame.play({key:anim+'_loop',startFrame:Math.abs(Math.floor(object.x+object.y))%fx.frames});
        }
        object.onMove=()=>{
            const worldDepth=prop?arenaSortDepth(arena,object.y):layer==='tile'?.52:.54;
            const depth=backdrop?-1+worldDepth*.06:worldDepth;
            art.setPosition(object.x,object.y).setDepth(depth);
            moveLight?.(object.x+lx*scale,object.y+ly*scale);
            cap?.setPosition(object.x,object.y-(size[1]-15)*scale).setDepth(depth+1e-6);
            base?.setPosition(object.x,object.y).setDepth(depth+2e-6);
            moveShadow?.();
            if(flame)flame.setPosition(object.x+fx.offset[0]*scale,object.y+fx.offset[1]*scale).setDepth(depth+1e-6);
        };
        object.onMove();
    }
}
function drawModularCityBackdrop(scene,seed){
    const modules=instantiateZone('village',seed,0,0);
    const factor=UI_WIDTH/(ZONE_BLUEPRINTS.village.size[0]*ARENA_ART_SCALE);
    const offset=(UI_HEIGHT-ZONE_BLUEPRINTS.village.size[1]*ARENA_ART_SCALE*factor)*.5;
    scene.add.tileSprite(0,0,UI_WIDTH,UI_HEIGHT,'zone_tile_r_dirt1').setOrigin(0).setTint(0x65655e).setDepth(-2);
    for(const object of modules){
        object.scale*=factor;
        if(object.footprint){
            object.footprint=object.footprint.map(v=>v*factor);
            object.solid.w*=factor;object.solid.h*=factor;
        }
        moveZoneObject(object,object.x*factor,object.y*factor+offset);
    }
    drawZoneModules(scene,{height:UI_HEIGHT},modules,true);
}
function drawPackArena(scene,arena){
    drawExpeditionForest(scene,arena,[]);
    drawZoneModules(scene,arena,arena.modules);
}
function packArenaPorts(name){
    return ZONE_BLUEPRINTS[name].ports.map(([side,x,y])=>({side,x:x*ARENA_ART_SCALE,y:y*ARENA_ART_SCALE,len:90}));
}
function drawPackZone(scene,world,z){drawZoneModules(scene,world,z.modules);}
// RC37.95: Endless більше не перемикає арени — одна велика локація (процедурний ліс). Арени пака — для кампанії.
var ENDLESS_ARENA_CYCLE = [`forest`];
/**
 * Локація кампанії на арені пака: зони маршруту стоять на огневих точках / позначках подій, вихід — найдальший вхід.
 * Вороги кампанії не змінюються (decor `pack`, звичайний спавнер).
 * @param {string} name @param {string[]} zoneIds @param {number} seed
 * @returns {any}
 */
function createPackLocationArena(name, zoneIds, seed) {
    const arena = createPackArena(name, seed), rng = new SeededRandom((seed ^ 0x5bd1e995) >>> 0);
    const spots = arena.marks.filter(m => m.kind === `firing_point` || m.kind === `event` || m.kind === `boss`)
        .filter(m => Math.hypot(m.x - arena.spawn.x, m.y - arena.spawn.y) > 160);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    arena.zones = zoneIds.map((id, i) => {
        const def = zoneDefinitions.find(z => z.id === id), spot = spots[i % Math.max(1, spots.length)];
        if(!def||!spot)return null;
        const point=solidContact(arena.solids,spot.x,spot.y,22)?
            freeZonePoint(arena.width,arena.height,arena.solids,spot.x,spot.y,22):spot;
        return {id,x:point.x,y:point.y,r:Math.min(def.radius,90)};
    }).filter(Boolean);
    return arena;
}
