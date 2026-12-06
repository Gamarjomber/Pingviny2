// Ельф (Elf Wish): кадр sprites/elf_wish_idle у світі — у масштабі героїв (кліпи pl_: 128 px × 56/3/360 × 1.4 × 3 ≈ 28); позаду — звичайне лісове дерево (terrain_tree_d1), лише більше:
// ширина ELF_WISH_TREE_WIDTH (найбільші дерева лісу ~97), пропорції й опорна точка (.5, .94) — як у castle.js.
var ELF_WISH_ART_SIZE = 28;
var ELF_WISH_TREE_KEY = 'terrain_tree_d1';
var ELF_WISH_TREE_WIDTH = 150;
// RC37.90 — малювання луту у світі: скрині (закриті/відкриті, кадри відкриття з EFB), скриня у скрині,
// запечатані скрині з охороною, золото, предмети на землі, аура еліти, коваль і торговець, руїни храму.
// Лише читає стан LootSystem — нічого не змінює.
// Скрині з EFB RC37.88 (закрита/відкрита).
var LOOT_TEXTURES = {
    chest_wood_closed:"__SHADOW_ASSET_loot/chest/wood_closed.png__",
    chest_wood_open:"__SHADOW_ASSET_loot/chest/wood_open.png__",
    chest_elite_closed:"__SHADOW_ASSET_loot/chest/elite_closed.png__",
    chest_elite_open:"__SHADOW_ASSET_loot/chest/elite_open.png__",
    chest_large_closed:"__SHADOW_ASSET_loot/chest/large_closed.png__",
    chest_large_open:"__SHADOW_ASSET_loot/chest/large_open.png__",
    chest_boss_closed:"__SHADOW_ASSET_loot/chest/boss_closed.png__",
    chest_boss_open:"__SHADOW_ASSET_loot/chest/boss_open.png__"
};
// Кадри відкриття скрині й кульки EXP (Minecraft-стиль, tools/gen-xp-orbs.cjs) — повні шляхи, щоб збірка знайшла кожен асет.
Object.assign(LOOT_TEXTURES, {
    chest_open_0:"__SHADOW_ASSET_loot/chest/chest_open_0.png__", chest_open_1:"__SHADOW_ASSET_loot/chest/chest_open_1.png__", chest_open_2:"__SHADOW_ASSET_loot/chest/chest_open_2.png__",
    chest_open_3:"__SHADOW_ASSET_loot/chest/chest_open_3.png__", chest_open_4:"__SHADOW_ASSET_loot/chest/chest_open_4.png__", chest_open_5:"__SHADOW_ASSET_loot/chest/chest_open_5.png__",
    chest_open_6:"__SHADOW_ASSET_loot/chest/chest_open_6.png__", chest_open_7:"__SHADOW_ASSET_loot/chest/chest_open_7.png__", chest_open_8:"__SHADOW_ASSET_loot/chest/chest_open_8.png__",
    chest_open_9:"__SHADOW_ASSET_loot/chest/chest_open_9.png__",
    xp1_0:"__SHADOW_ASSET_loot/xp1_0.png__", xp1_1:"__SHADOW_ASSET_loot/xp1_1.png__", xp1_2:"__SHADOW_ASSET_loot/xp1_2.png__", xp1_3:"__SHADOW_ASSET_loot/xp1_3.png__",
    xp1_4:"__SHADOW_ASSET_loot/xp1_4.png__", xp1_5:"__SHADOW_ASSET_loot/xp1_5.png__", xp1_6:"__SHADOW_ASSET_loot/xp1_6.png__", xp1_7:"__SHADOW_ASSET_loot/xp1_7.png__",
    xp2_0:"__SHADOW_ASSET_loot/xp2_0.png__", xp2_1:"__SHADOW_ASSET_loot/xp2_1.png__", xp2_2:"__SHADOW_ASSET_loot/xp2_2.png__", xp2_3:"__SHADOW_ASSET_loot/xp2_3.png__",
    xp2_4:"__SHADOW_ASSET_loot/xp2_4.png__", xp2_5:"__SHADOW_ASSET_loot/xp2_5.png__", xp2_6:"__SHADOW_ASSET_loot/xp2_6.png__", xp2_7:"__SHADOW_ASSET_loot/xp2_7.png__",
    xp5_0:"__SHADOW_ASSET_loot/xp5_0.png__", xp5_1:"__SHADOW_ASSET_loot/xp5_1.png__", xp5_2:"__SHADOW_ASSET_loot/xp5_2.png__", xp5_3:"__SHADOW_ASSET_loot/xp5_3.png__",
    xp5_4:"__SHADOW_ASSET_loot/xp5_4.png__", xp5_5:"__SHADOW_ASSET_loot/xp5_5.png__", xp5_6:"__SHADOW_ASSET_loot/xp5_6.png__", xp5_7:"__SHADOW_ASSET_loot/xp5_7.png__",
    xp10_0:"__SHADOW_ASSET_loot/xp10_0.png__", xp10_1:"__SHADOW_ASSET_loot/xp10_1.png__", xp10_2:"__SHADOW_ASSET_loot/xp10_2.png__", xp10_3:"__SHADOW_ASSET_loot/xp10_3.png__",
    xp10_4:"__SHADOW_ASSET_loot/xp10_4.png__", xp10_5:"__SHADOW_ASSET_loot/xp10_5.png__", xp10_6:"__SHADOW_ASSET_loot/xp10_6.png__", xp10_7:"__SHADOW_ASSET_loot/xp10_7.png__",
    xp50_0:"__SHADOW_ASSET_loot/xp50_0.png__", xp50_1:"__SHADOW_ASSET_loot/xp50_1.png__", xp50_2:"__SHADOW_ASSET_loot/xp50_2.png__", xp50_3:"__SHADOW_ASSET_loot/xp50_3.png__",
    xp50_4:"__SHADOW_ASSET_loot/xp50_4.png__", xp50_5:"__SHADOW_ASSET_loot/xp50_5.png__", xp50_6:"__SHADOW_ASSET_loot/xp50_6.png__", xp50_7:"__SHADOW_ASSET_loot/xp50_7.png__"
});
function preloadLootArt(scene) {
    for (const [key, uri] of Object.entries(LOOT_TEXTURES)) if (!scene.textures.exists('loot_' + key)) scene.load.image('loot_' + key, uri);
}
/** Текстура кульки EXP: найбільший номінал, що не перевищує значення; кадр — переливання. */
function xpOrbTexture(value, clock, phase = 0) {
    const tier = value >= 50 ? 50 : value >= 10 ? 10 : value >= 5 ? 5 : value >= 2 ? 2 : 1;
    return {key: `loot_xp${tier}_${Math.floor((clock * 7 + phase * 8)) % 8}`, tier};
}
var XP_ORB_DISPLAY = Object.freeze({1:18, 2:19, 5:20, 10:21, 50:23});
// Простий пул зображень (без VFX-розкладки).
var LootSpritePool = class {
    constructor(scene, depth) { this.scene = scene; this.depth = depth; this.images = []; this.used = 0; }
    begin() { this.used = 0; }
    end() { for (let i = this.used; i < this.images.length; i++) this.images[i].setVisible(false); }
    put(texture, x, y, w, h, alpha = 1, depth = null, originY = .5, angle = 0) {
        if (!this.scene.textures.exists(texture)) return false;
        const img = this.images[this.used] ?? (this.images[this.used] = this.scene.add.image(x, y, texture));
        this.used++;
        if (img.texture.key !== texture) img.setTexture(texture);
        img.setPosition(x, y).setOrigin(.5, originY).setDisplaySize(w, h).setAlpha(alpha).setRotation(angle).setVisible(true).setDepth(depth ?? this.depth);
        return true;
    }
};
var LootView = class {
    constructor(scene, sim) {
        this.scene = scene; this.sim = sim; this.loot = sim.loot;
        this.ground = scene.add.graphics().setDepth(7.6);
        this.g = scene.add.graphics().setDepth(8.3);
        this.top = scene.add.graphics().setDepth(11.2);
        this.sprites = new LootSpritePool(scene, 8.2);
        this.labels = new Map();
        this.npcImages = new Map();
        this.ruinsDrawn = false;
    }
    inView(x, y, m = 40) { const v = this.scene.cameras.main.worldView; return x > v.x - m && x < v.right + m && y > v.y - m && y < v.bottom + m; }
    label(id, text, x, y, color = '#f2e6c8', size = 11) {
        let t = this.labels.get(id);
        if (!t) { t = this.scene.add.text(x, y, text, {fontFamily: GAME_LANGUAGE === 'ja' ? 'Noto Sans CJK JP, Yu Gothic, sans-serif' : 'Georgia, serif', fontSize: size + 'px', color, stroke: '#120d0a', strokeThickness: 3}).setOrigin(.5, 1).setDepth(11.3).setResolution(2); this.labels.set(id, t); }
        if (t.text !== text) t.setText(text);
        t.setPosition(x, y).setVisible(true).__seen = true;
        return t;
    }
    draw() {
        const L = this.loot; if (!L?.enabled) return;
        const g = this.g, gr = this.ground, top = this.top, clock = this.scene.time.now / 1000;
        g.clear(); gr.clear(); top.clear(); this.sprites.begin();
        for (const t of this.labels.values()) t.__seen = false;
        if (L.ruins) this.drawRuins(L.ruins, clock);
        this.drawNpcs(clock);
        this.drawChests(clock);
        this.drawShrines(clock);
        // Золото: монетки з відблиском, що підстрибують.
        for (const c of L.coins) {
            if (!this.inView(c.x, c.y)) continue;
            const y = c.y - 2 - Math.abs(Math.sin(clock * 5 + c.phase * 6)) * 2, r = c.value >= 5 ? 3.4 : c.value >= 2 ? 2.8 : 2.3;
            gr.fillStyle(0x000000, .25).fillEllipse(c.x, c.y + 2, r * 2.2, r * .9);
            g.fillStyle(0x8a5a12, 1).fillCircle(c.x, y, r + .7).fillStyle(0xf2c14e, 1).fillCircle(c.x, y, r).fillStyle(0xfff1a8, 1).fillRect(c.x - r * .5, y - r * .5, 1.2, 1.2);
        }
        // Предмети на землі: рамка кольору тиру зі значком слоту; прокляті пульсують червоно-чорним.
        for (const d of L.drops) {
            if (!this.inView(d.x, d.y)) continue;
            const col = LOOT_TIER_HEX[d.item.tier], bob = Math.sin(clock * 3 + d.x) * 1.5, y = d.y - 6 + bob, s = 6;
            const pulse = .5 + .5 * Math.sin(clock * 6);
            gr.fillStyle(col, .18 + .12 * pulse).fillCircle(d.x, d.y + 1, 11);
            if (d.item.tier === 'legendary') { g.lineStyle(1, 0xfff1a8, .5 * pulse).lineBetween(d.x, y - 14, d.x, y - 22); }
            g.fillStyle(d.item.tier === 'cursed' ? 0x120406 : 0x17131c, .95).fillRect(d.x - s, y - s, s * 2, s * 2);
            g.lineStyle(1.4, col, 1).strokeRect(d.x - s, y - s, s * 2, s * 2);
            if (d.item.tier === 'cursed') g.lineStyle(1, 0x000000, .8).strokeRect(d.x - s - 1.5, y - s - 1.5, s * 2 + 3, s * 2 + 3);
            this.label('drop' + d.item.uid, lootItemIcon(d.item), d.x, y + 6, LOOT_TIER_COLOR[d.item.tier], 10);
        }
        // Еліта: жодних позначок — лише ледь помітне тепле сяйво довкола (крім розміру й сили).
        for (const e of this.sim.enemies.list) {
            if (e.dead || !e.elite || !this.inView(e.x, e.y)) continue;
            const def = ENEMY_DEFS[e.defId], vis = forestEnemyVisuals?.[e.defId], hgt = (vis?.height ?? 18) * (e.visualScale ?? 1), p = .5 + .5 * Math.sin(clock * 2.2 + e.id);
            gr.fillStyle(0xffc070, .05 + .03 * p).fillEllipse(e.x, e.y - hgt * .35, def.radius * 3.2, hgt * 1.1);
            gr.fillStyle(0xffc070, .04 + .02 * p).fillEllipse(e.x, e.y - hgt * .35, def.radius * 4.4, hgt * 1.5);
        }
        this.sprites.end();
        for (const t of this.labels.values()) if (!t.__seen && t.visible) t.setVisible(false);
    }
    drawChests(clock) {
        const L = this.loot, now = this.sim.time;
        for (const c of L.chests) {
            if (!this.inView(c.x, c.y, 60)) continue;
            const art = LOOT_CHEST_ART[c.kind], size = c.kind === 'boss' || c.kind === 'ruins' ? 30 : c.kind === 'large' || c.kind === 'sealed' ? 27 : c.kind === 'elite' ? 24 : 21;
            let x = c.x, y = c.y;
            // Вистрибування зі скрині/дверей храму: дуга за popUntil секунд.
            const age = now - c.born;
            if (c.from && age < (c.popUntil ?? 0)) { const k = age / c.popUntil; x = c.from.x + (c.x - c.from.x) * k; y = c.from.y + (c.y - c.from.y) * k - Math.sin(Math.PI * k) * 26; }
            this.ground.fillStyle(0x000000, .35).fillEllipse(c.x, c.y + size * .3, size * .9, size * .3);
            if (!c.opened) {
                const glow = .5 + .5 * Math.sin(clock * 3 + c.id);
                const col = c.kind === 'boss' || c.kind === 'ruins' ? 0xf2c14e : c.kind === 'sealed' ? 0xc08cf0 : c.kind === 'elite' ? 0x5aa8ff : 0xe8d9a8;
                this.ground.fillStyle(col, .06 + .07 * glow).fillCircle(c.x, c.y - size * .15, size * .55);
            }
            const tex = `loot_chest_${art}_${c.opened ? 'open' : 'closed'}`;
            if (!this.sprites.put(tex, x, y, size, size, c.opened ? .9 : 1, 8 + y / 1e5 + .0001, .7)) this.g.fillStyle(0x7a4a22, 1).fillRect(x - size / 3, y - size / 3, size * .66, size * .5);
            if (c.opened && now - c.openedAt < .45) { const f = Math.min(9, Math.floor((now - c.openedAt) / .045)); this.sprites.put(`loot_chest_open_${f}`, c.x, c.y - 6, 44, 43, 1, 11.1); }
            if (c.sealed) {
                // Ланцюги навхрест і фіолетова печать; кількість охоронців.
                const g = this.g, p = .6 + .4 * Math.sin(clock * 4);
                g.lineStyle(2, 0x6b6470, 1).lineBetween(x - size * .45, y - size * .55, x + size * .45, y - size * .05).lineBetween(x + size * .45, y - size * .55, x - size * .45, y - size * .05);
                g.fillStyle(0xc08cf0, p).fillCircle(x, y - size * .3, 3.5).lineStyle(1, 0xffffff, .6).strokeCircle(x, y - size * .3, 3.5);
                this.label('guard' + c.id, LT('chest.sealed'), x, y - size * .8, '#d9b8ff', 10);
                for (const p of c.plates ?? []) { this.drawPlate(p, clock, 0xc08cf0, false); this.ground.lineStyle(1, 0xc08cf0, .18).lineBetween(p.x, p.y, c.x, c.y); }
            }
        }
    }
    drawNpcs(clock) {
        for (const n of this.loot.npcs) {
            if (!this.inView(n.x, n.y, 80)) continue;
            const g = this.g, gr = this.ground;
            if (n.kind === 'witch' || n.kind === 'elf') { this.drawBoonNpc(n, clock); continue; }
            gr.fillStyle(0x000000, .35).fillEllipse(n.x, n.y + 6, 34, 9);
            if (n.kind === 'blacksmith') {
                // Ковадло й горн із жаром.
                const fx = n.x + 16, glow = .6 + .4 * Math.sin(clock * 7);
                gr.fillStyle(0xff7a2a, .18 * glow).fillCircle(fx, n.y - 2, 16);
                g.fillStyle(0x3a3338, 1).fillRect(fx - 7, n.y - 10, 14, 12).fillStyle(0xff8a2a, glow).fillRect(fx - 5, n.y - 8, 10, 4).fillStyle(0xffd27a, glow).fillRect(fx - 3, n.y - 7, 6, 2);
                g.fillStyle(0x55555c, 1).fillRect(n.x - 22, n.y - 2, 14, 4).fillRect(n.x - 19, n.y + 2, 8, 4).fillStyle(0x8a8a92, 1).fillRect(n.x - 22, n.y - 2, 14, 1);
            } else {
                // Намет торговця: смугастий дах і прилавок.
                g.fillStyle(0x5b3a22, 1).fillRect(n.x - 24, n.y - 24, 2, 26).fillRect(n.x + 22, n.y - 24, 2, 26);
                for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? 0xe8d9a8 : 0xb8402e, 1).fillTriangle(n.x - 26 + i * 9, n.y - 24, n.x - 17 + i * 9, n.y - 24, n.x - 21.5 + i * 9, n.y - 30);
                g.fillStyle(0x7a5232, 1).fillRect(n.x - 24, n.y - 6, 48, 6).fillStyle(0xf2c14e, 1).fillCircle(n.x - 14, n.y - 8, 2).fillStyle(0x6fd26a, 1).fillRect(n.x + 8, n.y - 11, 4, 5);
            }
            const cls = n.kind === 'blacksmith' ? 'warrior' : 'bard', key = `pl_idle_${cls}`, count = countSpriteFrames(this.scene, key);
            if (count) this.sprites.put(spriteTextureKey(key, Math.floor(clock * 8) % count), n.x, n.y + 4, 44, 44, 1, 8 + n.y / 1e5, .86);
            const near = this.loot.nearNpc === n;
            this.label('npc' + n.kind, (near ? '[E] ' : '') + (n.kind === 'blacksmith' ? '⚒ ' : '⚖ ') + LT(n.kind), n.x, n.y - 30, near ? '#ffe6a6' : '#cdbd98', near ? 13 : 12);
            if (near) this.ground.lineStyle(1.5, 0xffe6a6, .5 + .3 * Math.sin(clock * 6)).strokeEllipse(n.x, n.y + 6, 44, 14);
        }
    }
    // NPC івент-зон: відьомський казан (Хатина відьом) і ельф-менестрель (Бажання ельфа). Після вибору — лише тихе сяйво.
    drawBoonNpc(n, clock) {
        const g = this.g, gr = this.ground, near = this.loot.nearNpc === n, witch = n.kind === 'witch';
        gr.fillStyle(0x000000, .35).fillEllipse(n.x, n.y + 6, witch ? 30 : 22, 8);
        if (witch) {
            // Казан на вогні: фіолетове сяйво, бульбашки зілля.
            const glow = .55 + .45 * Math.sin(clock * 3.1), col = n.used ? 0x4a3a58 : 0x9b5fd0;
            gr.fillStyle(col, (n.used ? .08 : .16) * glow + .05).fillCircle(n.x, n.y - 2, 26);
            g.fillStyle(0xff8a2a, .8 * glow).fillTriangle(n.x - 8, n.y + 5, n.x + 8, n.y + 5, n.x, n.y - 1);
            g.fillStyle(0x1d1a22, 1).fillEllipse(n.x, n.y - 2, 24, 15).fillStyle(0x2c2833, 1).fillRect(n.x - 12, n.y - 8, 24, 3);
            g.fillStyle(n.used ? 0x3a4a3a : 0x7bd36a, 1).fillEllipse(n.x, n.y - 8, 18, 4);
            if (!n.used) for (let i = 0; i < 4; i++) { const t = (clock * .9 + i * .25) % 1; g.fillStyle(0xb8f59a, 1 - t).fillCircle(n.x - 6 + i * 4, n.y - 9 - t * 14, 1.6 - t); }
        } else {
            // Ельф: власна idle-анімація (sprites/elf_wish_idle), поки її нема — менестрель-скальд; м'яке золотаве сяйво.
            const glow = .6 + .4 * Math.sin(clock * 2.2);
            gr.fillStyle(0x9fe3a0, (n.used ? .05 : .12) * glow).fillCircle(n.x, n.y - 10, 22);
            const own = countSpriteFrames(this.scene, 'elf_wish_idle'), key = own ? 'elf_wish_idle' : 'pl_idle_bard', count = own || countSpriteFrames(this.scene, key);
            // Дерево — окремий спрайт позаду (трохи вище по Y, нижча глибина); ельфійка сидить біля стовбура в масштабі героїв (низ кадру ~0.97).
            if (this.scene.textures.exists(ELF_WISH_TREE_KEY)) {
                const src = this.scene.textures.get(ELF_WISH_TREE_KEY).getSourceImage(), th = ELF_WISH_TREE_WIDTH * src.height / src.width;
                gr.fillStyle(0x050608, .5).fillEllipse(n.x - ELF_WISH_TREE_WIDTH * .09 + 3, n.y - 4, ELF_WISH_TREE_WIDTH * .7, ELF_WISH_TREE_WIDTH * .24);
                this.sprites.put(ELF_WISH_TREE_KEY, n.x - ELF_WISH_TREE_WIDTH * .09, n.y - 4, ELF_WISH_TREE_WIDTH, th, 1, 8 + (n.y - 6) / 1e5, .94);
            }
            if (own) this.sprites.put(spriteTextureKey(key, Math.floor(clock * 6) % count), n.x, n.y + 4, ELF_WISH_ART_SIZE, ELF_WISH_ART_SIZE, 1, 8 + n.y / 1e5, .97);
            else if (count) this.sprites.put(spriteTextureKey(key, Math.floor(clock * 7) % count), n.x, n.y + 4, 44, 44, 1, 8 + n.y / 1e5, .86);
            if (!n.used) for (let i = 0; i < 3; i++) { const t = (clock * .5 + i / 3) % 1; g.fillStyle(0xf6e7a0, .8 * (1 - t)).fillCircle(n.x + 10 + Math.sin(t * 6 + i) * 4, n.y - 18 - t * 16, 1.2); }
        }
        const name = LT(witch ? 'boonWitch' : 'boonElf');
        this.label('npc' + n.kind, n.used ? name : (near ? '[E] ' : '') + (witch ? '☾ ' : '✿ ') + name, n.x, n.y - (witch ? 22 : countSpriteFrames(this.scene, 'elf_wish_idle') ? ELF_WISH_ART_SIZE + 6 : 32), near ? '#ffe6a6' : n.used ? '#8f8a7a' : witch ? '#d9b8ff' : '#c9f0b0', near ? 13 : 12);
        if (near) gr.lineStyle(1.5, 0xffe6a6, .5 + .3 * Math.sin(clock * 6)).strokeEllipse(n.x, n.y + 6, 44, 14);
    }
    drawRuins(r, clock) {
        // Статичні частини один раз: розвалений фасад храму (стіни з колізією), колони, уламки, вівтар.
        if (!this.ruinsDrawn) {
            this.ruinsDrawn = true;
            const s = this.scene, has = k => s.textures.exists('terrain_' + k), img = (k, x, y, sc, depth = 5, ox = .5, oy = .92) => has(k) ? s.add.image(x, y, 'terrain_' + k).setOrigin(ox, oy).setScale(sc).setDepth(depth) : null;
            const base = s.add.graphics().setDepth(.6);
            base.fillStyle(0x2c2a2e, .75).fillRect(r.x - 96, r.y - 74, 192, 96);
            for (let i = 0; i < 40; i++) { const x = r.x - 92 + (i * 37) % 184, y = r.y - 70 + (i * 23) % 88; base.fillStyle(i % 3 ? 0x3b383e : 0x47434a, .8).fillRect(x, y, 14, 9); }
            for (const w of r.walls) {
                if (w.h <= 14 && has('wall_arch')) s.add.tileSprite(w.x, w.y + w.h - 26, w.w, 26, 'terrain_wall_arch').setOrigin(0).setTileScale(.42).setDepth(3);
                else { const g = s.add.graphics().setDepth(3); g.fillStyle(0x4a464f, 1).fillRect(w.x, w.y, w.w, w.h).fillStyle(0x5e5964, 1).fillRect(w.x, w.y, w.w, 3); }
            }
            img('pillar', r.x - 30, r.y - 52, .42); img('pillar_broken', r.x + 30, r.y - 52, .5); img('rubble', r.x - 8, r.y - 40, .45, 3.2); img('rubble', r.x + 14, r.y - 46, .38, 3.2);
            img('altar', r.x, r.y - 62, .5, 3.1); img('angel0', r.x - 82, r.y - 76, .26, 3.1); img('obelisk', r.x + 82, r.y - 76, .34, 3.1);
            s.add.text(r.x, r.y - 96, LT('ruinsName'), {fontFamily: 'Georgia, serif', fontSize: '15px', color: '#d4c9ac', stroke: '#171a13', strokeThickness: 3}).setOrigin(.5).setDepth(6).setResolution(2);
            this.ruinsHint = s.add.text(r.x, r.y + 40, LT('ruinsHint'), {fontFamily: 'Georgia, serif', fontSize: '11px', color: '#bfb393', stroke: '#171a13', strokeThickness: 3}).setOrigin(.5).setDepth(6).setResolution(2);
        }
        if (r.solved && this.ruinsHint?.visible) this.ruinsHint.setVisible(false);
        // Плити: кам'яне коло; навколо заповнюється світне кільце за часом стояння.
        for (const p of r.plates) this.drawPlate(p, clock, r.solved ? 0xf2c14e : 0x7fe0ff, r.solved);
    }
    // Кам'яне коло; навколо заповнюється світне кільце за часом стояння (храм, запечатані скрині, вівтарі).
    drawPlate(p, clock, col, done, R = LOOT_RUINS.platformR) {
        const gr = this.ground;
        {
            gr.fillStyle(0x56525c, 1).fillCircle(p.x, p.y, R).fillStyle(0x6c6772, 1).fillCircle(p.x, p.y, R - 3);
            gr.lineStyle(1, 0x2a272e, 1).strokeCircle(p.x, p.y, R).strokeCircle(p.x, p.y, R - 6);
            const glow = p.on ? .6 + .4 * Math.sin(clock * 8) : .5;
            gr.lineStyle(3, col, .16).strokeCircle(p.x, p.y, R + 3);
            if (p.fill > 0) {
                gr.lineStyle(3, col, .85 * glow + .15).beginPath(); gr.arc(p.x, p.y, R + 3, -Math.PI / 2, -Math.PI / 2 + p.fill * Math.PI * 2, false); gr.strokePath();
                gr.fillStyle(col, .12 + .25 * p.fill).fillCircle(p.x, p.y, R - 3);
            }
            if (p.fill >= 1) gr.lineStyle(1.5, 0xffffff, .5 + .4 * Math.sin(clock * 10)).strokeCircle(p.x, p.y, R + 6);
        }
    }
    // Грозові вівтарі (коло з руною-блискавкою) і блискавки з неба після удару.
    drawShrines(clock) {
        const L = this.loot, gr = this.ground, top = this.top;
        for (const s of L.shrines ?? []) {
            if (!s.active || !this.inView(s.x, s.y, 60)) continue;
            this.drawPlate(s, clock, 0x9fd8ff, false, LOOT_SHRINE.radius);
            gr.lineStyle(2, 0xdff4ff, .7).beginPath(); gr.moveTo(s.x + 2, s.y - 8); gr.lineTo(s.x - 3, s.y + 1); gr.lineTo(s.x + 3, s.y + 1); gr.lineTo(s.x - 2, s.y + 9); gr.strokePath();
            this.label('shrine' + Math.round(s.x) + '_' + Math.round(s.y), LT('shrineName'), s.x, s.y - 24, '#bfe6ff', 10);
        }
        for (const b of L.bolts ?? []) {
            if (!this.inView(b.x, b.y, 200)) continue;
            const k = b.life / b.max, h = b.big ? 220 : 160, w = b.big ? 3 : 2;
            let x = b.x, y = b.y - h;
            top.lineStyle(w + 3, 0x7fc8ff, .25 * k).lineStyle(w, 0xf0faff, .95 * k).beginPath(); top.moveTo(x, y);
            for (let i = 1; i <= 6; i++) { x = b.x + (i < 6 ? Math.sin(b.seed * 7.3 + i * 2.1) * 7 : 0); y = b.y - h + h * i / 6; top.lineTo(x, y); }
            top.strokePath();
            gr.fillStyle(0xbfe6ff, .35 * k).fillEllipse(b.x, b.y, 18, 7);
        }
    }
    destroy() { for (const t of this.labels.values()) t.destroy(); this.g.destroy(); this.ground.destroy(); this.top.destroy(); }
};
