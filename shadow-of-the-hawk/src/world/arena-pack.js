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

/**
 * Будує світ із арени пака: колізія з маски, вхід = старт, тематичні вороги, бос.
 * @param {string} name ключ ARENA_PACK
 * @param {{forestSpawns?: boolean}} [options] forestSpawns — вороги за темою (Endless); інакше як у кампанії
 * @returns {any}
 */
function createPackArena(name, seed = 1, options = {}) {
    const data = ARENA_PACK[name], theme = ARENA_THEMES[name], k = ARENA_ART_SCALE;
    const width = Math.round(data.size[0] * k), height = Math.round(data.size[1] * k), rng = new SeededRandom(seed >>> 0 || 1);
    const s = v => Math.round(v * k * 100) / 100;
    /** @type {Array<any>} */
    const solids = [
        {kind: `rect`, x: -64, y: -64, w: width + 128, h: 64}, {kind: `rect`, x: -64, y: height, w: width + 128, h: 64},
        {kind: `rect`, x: -64, y: 0, w: 64, h: height}, {kind: `rect`, x: width, y: 0, w: 64, h: height},
        ...data.solids.map(([x, y, w, h]) => ({kind: `rect`, type: `wall`, x: s(x), y: s(y), w: s(w), h: s(h)}))
    ];
    const marks = data.marks.map(([kind, x, y]) => ({kind, x: s(x), y: s(y)}));
    const cx = width / 2, cy = height / 2, entries = marks.filter(m => m.kind === `entry`);
    // Найближча до точки вільна земля (спіраль кроком 8 одиниць).
    const freeNear = (x, y, radius = 26) => {
        for (let d = 0; d < Math.max(width, height); d += 8)
            for (let i = 0, n = Math.max(1, Math.round(d / 4)); i < n; i++) {
                const px = x + Math.cos(i / n * Math.PI * 2) * d, py = y + Math.sin(i / n * Math.PI * 2) * d;
                if (px > radius && py > radius && px < width - radius && py < height - radius && !solidContact(solids, px, py, radius)) return {x: Math.round(px), y: Math.round(py)};
            }
        return {x: Math.round(cx), y: Math.round(cy)};
    };
    // Старт — випадковий вхід (або огнева точка, якщо входів нема), зсунутий на вільну землю.
    const starts = entries.length ? entries : marks.filter(m => m.kind === `firing_point`);
    const entry = starts.length ? starts[Math.floor(rng.next() * starts.length)] : {x: cx, y: cy};
    const start = freeNear(entry.x + (cx - entry.x) * .08, entry.y + (cy - entry.y) * .08);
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
    const exit = {...freeNear(far.x + (cx - far.x) * .12, far.y + (cy - far.y) * .12, 30), r: 50};
    return {
        width, height, seed: seed >>> 0, pack: name, packTheme: theme, solids, spawn, marks, exit,
        zones: options.forestSpawns ? zones : [], decor: options.forestSpawns ? `forest` : `pack`,
        floorTint: 0x18331f, defaultEnemyPool: theme.pool
    };
}

/** Тексти арени (земля, оклюдери, крони, вогонь) — у preload сцени. */
function preloadPackArena(scene, name) {
    const data = ARENA_PACK[name];
    if (!data) return;
    const key = suffix => `arena_${name}_${suffix}`;
    if (!scene.textures.exists(key(`ground`))) scene.load.image(key(`ground`), data.ground);
    if (!scene.textures.exists(key(`fg`))) scene.load.image(key(`fg`), data.foreground);
    data.occluders.forEach(([uri], i) => { if (!scene.textures.exists(key(`o${i}`))) scene.load.image(key(`o${i}`), uri); });
    for (const [prop, fx] of Object.entries(ARENA_FIRE_FX))
        if (!scene.textures.exists(`arenafx_${prop}`)) scene.load.spritesheet(`arenafx_${prop}`, fx.sheet, {frameWidth: fx.w, frameHeight: fx.h});
}

/** Малює арену: земля → оклюдери з Y-сортуванням → анімований вогонь → крони поверх усього → віньєтка. */
function drawPackArena(scene, arena) {
    const name = arena.pack, data = ARENA_PACK[name], k = ARENA_ART_SCALE, key = suffix => `arena_${name}_${suffix}`;
    scene.add.image(0, 0, key(`ground`)).setOrigin(0, 0).setScale(k).setDepth(0);
    data.occluders.forEach(([, x, y, sortY], i) => {
        scene.add.image(x * k, y * k, key(`o${i}`)).setOrigin(0, 0).setScale(k).setDepth(arenaSortDepth(arena, sortY * k) - 1e-6);
    });
    // Вогонь: кадри поверх запеченого об'єкта; точка опори — найближчий prop з такою назвою.
    for (const [kind, fxX, fxY, prop] of data.fx) {
        const fx = kind === `fire` && prop ? ARENA_FIRE_FX[prop] : null;
        if (!fx || !scene.textures.exists(`arenafx_${prop}`)) continue;
        const pivot = data.props.filter(p => p[0] === prop).sort((a, b) => Math.hypot(a[1] - fxX, a[2] - fxY) - Math.hypot(b[1] - fxX, b[2] - fxY))[0];
        if (!pivot || Math.hypot(pivot[1] - fxX, pivot[2] - fxY) > 260) continue;
        const animKey = `arenafx_${prop}_loop`;
        if (!scene.anims.exists(animKey)) scene.anims.create({key: animKey, frames: scene.anims.generateFrameNumbers(`arenafx_${prop}`, {start: 0, end: fx.frames - 1}), frameRate: fx.fps, repeat: -1});
        const sprite = scene.add.sprite((pivot[1] + fx.offset[0]) * k, (pivot[2] + fx.offset[1]) * k, `arenafx_${prop}`).setOrigin(0, 0).setScale(k);
        sprite.setDepth(arenaSortDepth(arena, pivot[2] * k) + 1e-6);
        sprite.play({key: animKey, startFrame: Math.floor(Math.random() * fx.frames)});
    }
    // Мерехтіння світла ±10 % поверх запеченого (адитивне сяйво кольору вогню арени).
    if (!scene.textures.exists(`arena_glow`)) {
        const t = scene.textures.createCanvas(`arena_glow`, 128, 128), c = t.getContext(), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, `rgba(255,255,255,1)`); g.addColorStop(1, `rgba(255,255,255,0)`);
        c.fillStyle = g; c.fillRect(0, 0, 128, 128); t.refresh();
    }
    for (const [x, y, radius, color] of data.lights) {
        const glow = scene.add.image(x * k, y * k, `arena_glow`).setDepth(10.85).setBlendMode(PhaserEngine.BlendModes.ADD)
            .setTint((color[0] << 16) | (color[1] << 8) | color[2]).setAlpha(.07).setDisplaySize(radius * k * 2, radius * k * 2);
        scene.tweens.add({targets: glow, scale: glow.scale * 1.1, alpha: .1, duration: 380 + Math.random() * 260, yoyo: true, repeat: -1, ease: `Sine.easeInOut`});
    }
    // Крони над краями арени: поверх персонажів, легкий паралакс ×1.1 (вирівняно по центру арени).
    const view = {w: scene.cameras.main.width / 3, h: scene.cameras.main.height / 3};
    scene.add.image(-.1 * (arena.width / 2 - view.w / 2), -.1 * (arena.height / 2 - view.h / 2), key(`fg`)).setOrigin(0, 0).setScale(k)
        .setScrollFactor(1.1).setDepth(10.9);
    // Віньєтка: затемнення до ×0.45 від 55 % радіуса.
    const vkey = `arena_vignette`, cam = scene.cameras.main;
    if (!scene.textures.exists(vkey)) {
        const t = scene.textures.createCanvas(vkey, 256, 256), c = t.getContext(), g = c.createRadialGradient(128, 128, 0, 128, 128, 181);
        g.addColorStop(0, `rgba(0,0,0,0)`); g.addColorStop(.55, `rgba(0,0,0,0)`); g.addColorStop(1, `rgba(0,0,0,0.55)`);
        c.fillStyle = g; c.fillRect(0, 0, 256, 256); t.refresh();
    }
    scene.add.image(cam.width / 2, cam.height / 2, vkey).setScrollFactor(0).setDepth(189).setDisplaySize(cam.width, cam.height);
}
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
        return def && spot ? {id, x: spot.x, y: spot.y, r: Math.min(def.radius, 90)} : null;
    }).filter(Boolean);
    return arena;
}

// ─────────────── RC37.96: арени — івент-зони великої локації ───────────────
// Кілька арен пака стоять одночасно на одній великій мапі «Темного лісу» у випадкових місцях (forest-generator.js).
// Проходи арени — відрізки краю, де в смузі band пікселів арту від краю нема колізії; дороги лісу заходять через них.
var ARENA_ZONE = Object.freeze({band:100, minOpen:150, feather:70});
/** @type {Map<string, Array<{side:string,x:number,y:number,len:number}>>} */
var ARENA_PORT_CACHE = new Map();
/**
 * Проходи арени в одиницях світу відносно її лівого верхнього кута: середини відкритих відрізків кожної сторони.
 * @param {string} name
 */
function packArenaPorts(name) {
    if (ARENA_PORT_CACHE.has(name)) return ARENA_PORT_CACHE.get(name);
    const d = ARENA_PACK[name], [W, H] = d.size, k = ARENA_ART_SCALE, C = ARENA_ZONE;
    const solidAt = (x, y) => d.solids.some(([sx, sy, sw, sh]) => x >= sx && x < sx + sw && y >= sy && y < sy + sh);
    const free = (x, y, dx, dy) => { for (let s = 0; s < C.band; s += 8) if (solidAt(x + dx * s, y + dy * s)) return false; return true; };
    /** @type {Array<{side:string,x:number,y:number,len:number}>} */
    const ports = [];
    const scan = (side, len, at) => {
        let start = null;
        const close = end => { if (start !== null && end - start >= C.minOpen) { const t = (start + end) / 2, [x, y] = at(t); ports.push({side, x: Math.round(x * k), y: Math.round(y * k), len: Math.round((end - start) * k)}); } start = null; };
        for (let t = 4; t < len; t += 8) { const [x, y, dx, dy] = at(t); if (free(x, y, dx, dy)) { if (start === null) start = t; } else close(t); }
        close(len);
    };
    scan('n', W, t => [t, 4, 0, 1]); scan('s', W, t => [t, H - 4, 0, -1]);
    scan('w', H, t => [4, t, 1, 0]); scan('e', H, t => [W - 4, t, -1, 0]);
    ARENA_PORT_CACHE.set(name, ports);
    return ports;
}
/** Тексти всіх арен-зон локації — у preload сцени. */
function preloadPackZones(scene, world) { for (const z of world?.zones ?? []) if (z.pack) preloadPackArena(scene, z.pack); }
/**
 * Малює арену-зону всередині великої локації: земля з м'якими краями (перехід у ліс), оклюдери з Y-сортуванням
 * за висотою всієї мапи, вогонь, мерехтіння світла, крони поверх персонажів (без паралаксу — арен кілька).
 * @param {any} scene @param {any} world арена всієї локації @param {any} z зона з z.pack і z.rect
 */
function drawPackZone(scene, world, z) {
    const name = z.pack, data = ARENA_PACK[name], k = ARENA_ART_SCALE, key = suffix => `arena_${name}_${suffix}`, ox = z.rect.x, oy = z.rect.y;
    if (!data || !scene.textures.exists(key('ground'))) return;
    scene.add.image(ox, oy, key('ground')).setOrigin(0, 0).setScale(k).setDepth(.55);
    // Краї арени м'яко тонуть у землі лісу (колір GLADE_LOOK.ground).
    const F = ARENA_ZONE.feather, c = 0x121318, w = z.rect.w, h = z.rect.h, fade = scene.add.graphics().setDepth(.56);
    fade.fillGradientStyle(c, c, c, c, 1, 1, 0, 0).fillRect(ox, oy, w, F);
    fade.fillGradientStyle(c, c, c, c, 0, 0, 1, 1).fillRect(ox, oy + h - F, w, F);
    fade.fillGradientStyle(c, c, c, c, 1, 0, 1, 0).fillRect(ox, oy, F, h);
    fade.fillGradientStyle(c, c, c, c, 0, 1, 0, 1).fillRect(ox + w - F, oy, F, h);
    data.occluders.forEach(([, x, y, sortY], i) => {
        if (scene.textures.exists(key(`o${i}`))) scene.add.image(ox + x * k, oy + y * k, key(`o${i}`)).setOrigin(0, 0).setScale(k).setDepth(arenaSortDepth(world, oy + sortY * k) - 1e-6);
    });
    for (const [kind, fxX, fxY, prop] of data.fx) {
        const fx = kind === `fire` && prop ? ARENA_FIRE_FX[prop] : null;
        if (!fx || !scene.textures.exists(`arenafx_${prop}`)) continue;
        const pivot = data.props.filter(p => p[0] === prop).sort((a, b) => Math.hypot(a[1] - fxX, a[2] - fxY) - Math.hypot(b[1] - fxX, b[2] - fxY))[0];
        if (!pivot || Math.hypot(pivot[1] - fxX, pivot[2] - fxY) > 260) continue;
        const animKey = `arenafx_${prop}_loop`;
        if (!scene.anims.exists(animKey)) scene.anims.create({key: animKey, frames: scene.anims.generateFrameNumbers(`arenafx_${prop}`, {start: 0, end: fx.frames - 1}), frameRate: fx.fps, repeat: -1});
        const sprite = scene.add.sprite(ox + (pivot[1] + fx.offset[0]) * k, oy + (pivot[2] + fx.offset[1]) * k, `arenafx_${prop}`).setOrigin(0, 0).setScale(k);
        sprite.setDepth(arenaSortDepth(world, oy + pivot[2] * k) + 1e-6);
        sprite.play({key: animKey, startFrame: Math.floor(Math.random() * fx.frames)});
    }
    if (!scene.textures.exists(`arena_glow`)) {
        const t = scene.textures.createCanvas(`arena_glow`, 128, 128), cx = t.getContext(), g = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, `rgba(255,255,255,1)`); g.addColorStop(1, `rgba(255,255,255,0)`);
        cx.fillStyle = g; cx.fillRect(0, 0, 128, 128); t.refresh();
    }
    for (const [x, y, radius, color] of data.lights) {
        const glow = scene.add.image(ox + x * k, oy + y * k, `arena_glow`).setDepth(10.85).setBlendMode(PhaserEngine.BlendModes.ADD)
            .setTint((color[0] << 16) | (color[1] << 8) | color[2]).setAlpha(.07).setDisplaySize(radius * k * 2, radius * k * 2);
        scene.tweens.add({targets: glow, scale: glow.scale * 1.1, alpha: .1, duration: 380 + Math.random() * 260, yoyo: true, repeat: -1, ease: `Sine.easeInOut`});
    }
    if (scene.textures.exists(key('fg'))) scene.add.image(ox, oy, key('fg')).setOrigin(0, 0).setScale(k).setDepth(10.9);
}
/** Після забігу — звільнити великі текстури арен (на наступний забіг арени інші). */
function releasePackZones(scene, world) {
    for (const z of world?.zones ?? []) {
        if (!z.pack) continue;
        const data = ARENA_PACK[z.pack];
        for (const key of [`ground`, `fg`, ...data.occluders.map((_, i) => `o${i}`)]) if (scene.textures.exists(`arena_${z.pack}_${key}`)) scene.textures.remove(`arena_${z.pack}_${key}`);
    }
}
