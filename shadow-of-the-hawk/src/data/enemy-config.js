var CAMERA_CONFIG = {
    followLerp: 7, cursorLook: .18, cursorLookMax: 60, zoomLerp: 3, zoomSteps: [{ fromUnits: 0, zoom: 3 }]
};
var ENEMY_DEFS = {
    rat: {id:`rat`, sprite:`mouse`, name:tr("197"), maxHp:14,speed:30,radius:6,contactDamage:6,hitInterval:.6,selfKnockback:70,headBias:.67,spawnWeight:1,unlockTime:0},
    wolf: {id:`wolf`, sprite:`eagle`, name:tr("198"), maxHp:32,speed:38,radius:7,contactDamage:14,hitInterval:.8,selfKnockback:60,headBias:.34,spawnWeight:.22,unlockTime:20,lunge:{triggerRange:105,windup:.48,speedMult:3.4,duration:.9,recover:.85,windupRetreat:.08}},
    koboldKnife: {id:`koboldKnife`,sprite:`kobold_knife`,name:`Kobold Knife`,maxHp:14,speed:34,radius:5.5,contactDamage:6,hitInterval:.7,selfKnockback:65,headBias:.4,spawnWeight:1.2,unlockTime:0,lunge:{triggerRange:18,windup:.22,speedMult:1.55,duration:.24,recover:.48,windupRetreat:0}},
    koboldSpear: {id:`koboldSpear`,sprite:`kobold_spear`,name:`Kobold Spear`,maxHp:20,speed:29,radius:6,contactDamage:9,hitInterval:1.05,selfKnockback:55,headBias:.5,spawnWeight:.9,unlockTime:0,lunge:{triggerRange:30,windup:.4,speedMult:2.1,duration:.36,recover:.65,windupRetreat:0}},
    koboldSlinger: {id:`koboldSlinger`,sprite:`kobold_slinger`,name:`Kobold Stone Thrower`,maxHp:12,speed:26,radius:5.5,contactDamage:5,hitInterval:1.6,selfKnockback:50,headBias:.55,spawnWeight:.65,unlockTime:0,lunge:{triggerRange:85,windup:.5,speedMult:1,duration:.3,recover:.7,windupRetreat:0},ranged:{speed:120}},
    // Капюшонний чаклун: тримається біля країв екрана, не йде від центру до краю; каст -> поле під ногами цілі -> урон із затримкою.
    hoodedHexer: {id:`hoodedHexer`,sprite:`hooded_hexer`,name:`Hooded Hexer`,maxHp:14,speed:30,radius:4.5,contactDamage:0,hitInterval:1,selfKnockback:40,headBias:.5,spawnWeight:.5,unlockTime:0,
        edgeCaster:{damage:9,fieldRadius:24,cooldown:3.2,castTime:.85,damageDelay:1.0,edgeBand:.13,maxAlive:4,castRange:420}},
    forestWolf: {
        id: `forestWolf`, sprite: `forest_wolf`, name: `Forest Wolf`, maxHp: 28, speed: 40, radius: 7, contactDamage: 12, hitInterval: .8, selfKnockback: 60, headBias: .34,
        lunge: { triggerRange: 110, windup: .42, speedMult: 3.2, duration: .8, recover: .8, windupRetreat: .08 },
        spawnWeight: .55, unlockTime: 18
    },
    direWolf: {
        id: `direWolf`, sprite: `dire_wolf`, name: `Dire Wolf`, maxHp: 46, speed: 43, radius: 13, contactDamage: 17, hitInterval: .9, selfKnockback: 58, headBias: .28,
        lunge: { triggerRange: 128, windup: .48, speedMult: 3.7, duration: .82, recover: .95, windupRetreat: .12 },
        spawnWeight: .12, unlockTime: 55
    },
    forestSpider: {
        id: `forestSpider`, sprite: `forest_spider`, name: `Forest Spider`, maxHp: 16, speed: 35, radius: 6, contactDamage: 7, hitInterval: .65, selfKnockback: 66, headBias: .5,
        lunge: { triggerRange: 78, windup: .34, speedMult: 2.7, duration: .58, recover: .62, windupRetreat: .06 },
        spawnWeight: .38, unlockTime: 0
    },
    // Арени «Тёмного лесу»: ящір (річка, хащі, колодязь) і щуролюд (руїни, село). Статичні спрайти пака.
    lizard: {id:`lizard`,sprite:`lizard`,name:`Lizard`,maxHp:24,speed:33,radius:6,contactDamage:9,hitInterval:.8,selfKnockback:62,headBias:.45,spawnWeight:.5,unlockTime:0,lunge:{triggerRange:40,windup:.36,speedMult:2.2,duration:.34,recover:.6,windupRetreat:0}},
    ratman: {id:`ratman`,sprite:`ratman`,name:`Ratman`,maxHp:18,speed:36,radius:5.5,contactDamage:7,hitInterval:.65,selfKnockback:66,headBias:.5,spawnWeight:.8,unlockTime:0,lunge:{triggerRange:22,windup:.24,speedMult:1.6,duration:.26,recover:.5,windupRetreat:0}},
    gnollRaider: {id:`gnollRaider`,sprite:`gnoll_raider`,name:`Gnoll Raider`,maxHp:45,speed:28,radius:8,contactDamage:13,hitInterval:.85,selfKnockback:78,headBias:.4,spawnWeight:.22,unlockTime:0,lunge:{triggerRange:28,windup:.42,speedMult:1.6,duration:.35,recover:.7,windupRetreat:0}},
    gnollSkirmisher: {id:`gnollSkirmisher`,sprite:`gnoll_skirmisher`,name:`Gnoll Skirmisher`,maxHp:32,speed:30,radius:7,contactDamage:10,hitInterval:1.3,selfKnockback:65,headBias:.45,spawnWeight:.18,unlockTime:0,lunge:{triggerRange:95,windup:.5,speedMult:1,duration:.25,recover:.7,windupRetreat:0},ranged:{speed:145}},
    wildBoar: {
        id: `wildBoar`, sprite: `wild_boar`, name: `Wild Boar`, maxHp: 38, speed: 34, radius: 8, contactDamage: 13, hitInterval: .82, selfKnockback: 72, headBias: .36,
        lunge: { triggerRange: 118, windup: .46, speedMult: 3.6, duration: .7, recover: .9, windupRetreat: .15 },
        spawnWeight: .12, unlockTime: 42
    },
    huskGuard: {
        id: `huskGuard`, sprite: `husk_guard`, name: `The Shrouded`, maxHp: 42, speed: 22, radius: 6.5, contactDamage: 12, hitInterval: .85, selfKnockback: 92, headBias: .38, spawnWeight: .1, unlockTime: 55
    },
    graveHusk: {
        id: `graveHusk`, sprite: `grave_husk`, name: `Hollow Armor`, maxHp: 44, speed: 20, radius: 7, contactDamage: 13, hitInterval: .9, selfKnockback: 94, headBias: .36, spawnWeight: .08, unlockTime: 65
    },
    gnollCleaver: {
        id: `gnollCleaver`, sprite: `gnoll_cleaver`, name: `Gnoll Chieftain`, maxHp: 62, speed: 26, radius: 13, contactDamage: 18, hitInterval: 1.0, selfKnockback: 78, headBias: .32, spawnWeight: .06, unlockTime: 70
    },
    graveKnight: {
        id: `graveKnight`, sprite: `grave_knight`, name: `Grave Knight`, maxHp: 86, speed: 22, radius: 14, contactDamage: 22, hitInterval: 1.1, selfKnockback: 105, headBias: .28, spawnWeight: .03, unlockTime: 95
    },
    forestSerpent: {
        id: `forestSerpent`, sprite: `forest_serpent`, name: `Forest Serpent`, maxHp: 140, speed: 26, radius: 23, contactDamage: 24, hitInterval: 1.15, selfKnockback: 118, headBias: .24,
        lunge: { triggerRange: 150, windup: .62, speedMult: 4.2, duration: .95, recover: 1.1, windupRetreat: .1 },
        spawnWeight: .015, unlockTime: 120
    },
    guardianBeast: {
        id: `guardianBeast`, sprite: `guardian_beast`, name: `Guardian Beast`, maxHp: 220, speed: 18, radius: 28, contactDamage: 28, hitInterval: 1.25, selfKnockback: 140, headBias: .2,
        lunge: { triggerRange: 132, windup: .7, speedMult: 3.1, duration: .8, recover: 1.25, windupRetreat: .04 },
        spawnWeight: .01, unlockTime: 150
    }
};
var forestEnemyVisuals = {
  "koboldKnife": {
    "scale": 0.36,
    "ox": 0.507812,
    "oy": 0.859375,
    "height": 18
  },
  "koboldSpear": {
    "scale": 0.4,
    "ox": 0.492188,
    "oy": 0.85625,
    "height": 18
  },
  "hoodedHexer": {
    "scale": 0.4,
    "ox": 0.5,
    "oy": 0.86,
    "height": 13
  },
  "koboldSlinger": {
    "scale": 0.4,
    "ox": 0.453125,
    "oy": 0.85625,
    "height": 18
  },
  "forestWolf": {
    "scale": 0.5,
    "ox": 0.507812,
    "oy": 0.862187,
    "height": 17
  },
  "direWolf": {
    "scale": 0.321101,
    "ox": 0.476562,
    "oy": 0.804141,
    "height": 35
  },
  "forestSpider": {
    "scale": 0.375,
    "ox": 0.5,
    "oy": 0.885,
    "height": 12
  },
  "gnollRaider": {
    "scale": 0.516129,
    "ox": 0.515625,
    "oy": 0.845,
    "height": 32
  },
  "gnollSkirmisher": {
    "scale": 0.491803,
    "ox": 0.5,
    "oy": 0.8475,
    "height": 30
  },
  "lizard": {"scale": 0.36, "ox": 0.5, "oy": 0.96, "height": 16},
  "ratman": {"scale": 0.36, "ox": 0.5, "oy": 0.96, "height": 18},
  "wildBoar": {
    "scale": 0.477273,
    "ox": 0.5,
    "oy": 0.841875,
    "height": 21
  },
  "huskGuard": {
    "scale": 0.396825,
    "ox": 0.445312,
    "oy": 0.8425,
    "height": 25
  },
  "graveHusk": {
    "scale": 0.448276,
    "ox": 0.453125,
    "oy": 0.855,
    "height": 26
  },
  "gnollCleaver": {
    "scale": 0.255319,
    "ox": 0.476562,
    "oy": 0.838125,
    "height": 48
  },
  "graveKnight": {
    "scale": 0.255435,
    "ox": 0.513021,
    "oy": 0.846667,
    "height": 47
  },
  "forestSerpent": {
    "scale": 0.205047,
    "ox": 0.502083,
    "oy": 0.772156,
    "height": 65
  },
  "guardianBeast": {
    "scale": 0.228571,
    "ox": 0.504167,
    "oy": 0.770469,
    "height": 72
  }
};
// Forest encounter tiers. Values are per four-cat starting party; bosses scale once at encounter start.
Object.assign(ENEMY_DEFS.forestWolf,{maxHp:42,contactDamage:14});
Object.assign(ENEMY_DEFS.forestSpider,{maxHp:24,contactDamage:9});
Object.assign(ENEMY_DEFS.gnollRaider,{maxHp:78,contactDamage:17,knockResist:.55});
Object.assign(ENEMY_DEFS.gnollSkirmisher,{maxHp:52,contactDamage:14});
Object.assign(ENEMY_DEFS.wildBoar,{maxHp:105,contactDamage:23,knockResist:.45});
Object.assign(ENEMY_DEFS.huskGuard,{maxHp:58,contactDamage:14});
Object.assign(ENEMY_DEFS.graveHusk,{maxHp:125,contactDamage:22,knockResist:.4,lunge:{triggerRange:30,windup:.55,speedMult:1.4,duration:.35,recover:.8,windupRetreat:0}});
Object.assign(ENEMY_DEFS.direWolf,{maxHp:650,contactDamage:31,radius:16,hitInterval:1.05,spawnWeight:0,knockResist:.14,bossTier:1,lunge:{triggerRange:140,windup:.53,speedMult:3.9,duration:.90,recover:.75,windupRetreat:.08}});
Object.assign(ENEMY_DEFS.graveKnight,{maxHp:800,contactDamage:34,radius:16,hitInterval:1.5,spawnWeight:0,knockResist:.1,bossTier:1,frontArmor:.55,sweep:{range:47,arc:1.15},lunge:{triggerRange:49,windup:.7,speedMult:1.6,duration:.45,recover:.8,windupRetreat:0}});
Object.assign(ENEMY_DEFS.gnollCleaver,{maxHp:900,contactDamage:36,radius:16,hitInterval:1.3,spawnWeight:0,knockResist:.12,bossTier:1,sweep:{range:50,arc:1.35},lunge:{triggerRange:55,windup:.62,speedMult:2,duration:.45,recover:.65,windupRetreat:.04}});
Object.assign(ENEMY_DEFS.forestSerpent,{maxHp:2400,contactDamage:44,radius:35,hitInterval:1.25,spawnWeight:0,knockResist:.06,bossTier:2,sweep:{range:85,arc:Math.PI},lunge:{triggerRange:160,windup:.72,speedMult:4.5,duration:.95,recover:1.0,windupRetreat:.05}});
Object.assign(ENEMY_DEFS.guardianBeast,{maxHp:2600,contactDamage:46,radius:36,hitInterval:1.3,spawnWeight:0,knockResist:.06,bossTier:2,sweep:{range:88,arc:Math.PI},lunge:{triggerRange:155,windup:.78,speedMult:4,duration:.95,recover:1.0,windupRetreat:.04}});
for(const [id,height] of Object.entries({direWolf:41,graveKnight:51,gnollCleaver:54,forestSerpent:96,guardianBeast:100})){
    const v=forestEnemyVisuals[id];v.scale*=height/v.height;v.height=height;
}
var alphaProfile = `balanced`;
var spawnConfig = {
    baseRate: 2.5, rateGrowthPerSec: .05, maxEnemies: 250, ringMargin: 40
};
var enemyBehavior = {
    separationPush: 8, separationDistMult: 1.76, knockbackDecay: 9, retargetMin: .4, retargetSpread: .3
};
var enemySettingFields = [
    { k: `maxHp`, label: debugText("199"), min: 1, max: 12000, step: 1 },
    { k: `speed`, label: debugText("200"), min: 10, max: 300, step: 1 },
    { k: `radius`, label: debugText("201"), min: 3, max: 60, step: .5 },
    { k: `contactDamage`, label: debugText("202"), min: 0, max: 80, step: 1 },
    { k: `hitInterval`, label: debugText("203"), min: .1, max: 3, step: .05 },
    { k: `selfKnockback`, label: debugText("204"), min: 0, max: 300, step: 5 },
    { k: `spawnWeight`, label: debugText("206"), min: 0, max: 3, step: .01 },
    { k: `unlockTime`, label: debugText("207"), min: 0, max: 300, step: 1 }
];
var enemyAttackFields = [
    { k: `triggerRange`, label: debugText("208"), min: 10, max: 220, step: 1 },
    { k: `windup`, label: debugText("209"), min: .1, max: 2, step: .05 },
    { k: `speedMult`, label: debugText("210"), min: 1, max: 8, step: .1 },
    { k: `duration`, label: debugText("211"), min: .05, max: 1.5, step: .01 },
    { k: `recover`, label: debugText("212"), min: 0, max: 2, step: .05 },
    { k: `windupRetreat`, label: debugText("213"), min: 0, max: 1, step: .01 }
];
var enemyControls = [];
for (let e of Object.values(ENEMY_DEFS)) {
    for (let t of enemySettingFields)
        enemyControls.push({
            key: `${e.id}.${t.k === `radius` ? `radiusV2` : t.k}`, group: `Enemy · ${e.name}`, label: t.label, min: t.min, max: t.max, step: t.step, get: () => e[t.k], set: n => { e[t.k] = n; }
        });
    let t = e.lunge;
    if (t)
        for (let n of enemyAttackFields)
            enemyControls.push({
                key: `${e.id}.lunge.${n.k}`, group: `Lunge · ${e.name}`, label: n.label, min: n.min, max: n.max, step: n.step, get: () => t[n.k], set: e => { t[n.k] = e; }
            });
}
// Налаштування чаклунів-кастерів (edgeCaster): урон, радіус поля, КД, каст, затримка урону, ширина смуги біля краю, ліміт, дальність.
var enemyCasterFields = [
    { k: `damage`, label: `Урон поля`, min: 0, max: 80, step: 1 },
    { k: `fieldRadius`, label: `Радіус поля`, min: 6, max: 90, step: 1 },
    { k: `cooldown`, label: `Перезарядка (с)`, min: .3, max: 12, step: .05 },
    { k: `castTime`, label: `Тривалість касту (с)`, min: .1, max: 3, step: .05 },
    { k: `damageDelay`, label: `Затримка урону (с)`, min: .1, max: 4, step: .05 },
    { k: `edgeBand`, label: `Смуга біля краю (частка екрана)`, min: .02, max: .4, step: .01 },
    { k: `maxAlive`, label: `Макс. одночасно`, min: 0, max: 30, step: 1 },
    { k: `castRange`, label: `Макс. дальність касту`, min: 60, max: 900, step: 10 }
];
for (let e of Object.values(ENEMY_DEFS)) {
    const c = e.edgeCaster;
    if (c) for (let n of enemyCasterFields)
        enemyControls.push({ key: `${e.id}.caster.${n.k}`, group: `Caster · ${e.name}`, label: n.label, min: n.min, max: n.max, step: n.step, get: () => c[n.k], set: v => { c[n.k] = v; } });
}
for (let e of [
    { k: `baseRate`, label: debugText("216"), min: 0, max: 20, step: .1 },
    { k: `rateGrowthPerSec`, label: debugText("217"), min: 0, max: .5, step: .005 },
    { k: `maxEnemies`, label: debugText("218"), min: 10, max: 600, step: 10 },
    { k: `ringMargin`, label: debugText("219"), min: 0, max: 200, step: 5 }
]) enemyControls.push({
    key: `spawn.${e.k}`, group: debugText("220"), label: e.label, min: e.min, max: e.max, step: e.step, get: () => spawnConfig[e.k], set: t => { spawnConfig[e.k] = t; }
});
for (let e of [
    { k: `separationPush`, label: debugText("221"), min: 0, max: 40, step: 1 },
    { k: `separationDistMult`, label: debugText("222"), min: 1, max: 3, step: .05 },
    { k: `knockbackDecay`, label: debugText("223"), min: 1, max: 30, step: .5 },
    { k: `retargetMin`, label: debugText("224"), min: .1, max: 3, step: .05 },
    { k: `retargetSpread`, label: debugText("225"), min: 0, max: 2, step: .05 }
]) enemyControls.push({
    key: `behavior.${e.k}`, group: debugText("226"), label: e.label, min: e.min, max: e.max, step: e.step, get: () => enemyBehavior[e.k], set: t => { enemyBehavior[e.k] = t; }
});
var enemyDefaults = new Map(enemyControls.map(e => [e.key, e.get()]));
var ENEMY_SAVE_KEY = `shadow.alpha.rc3754.balance.enemy.` + alphaProfile;
function loadEnemySettings() {
    try {
        let e = localStorage.getItem(ENEMY_SAVE_KEY);
        if (!e) return;
        let t = JSON.parse(e);
        for (let e of enemyControls)
            Number.isFinite(t[e.key]) && e.set(Math.min(e.max, Math.max(e.min, t[e.key])));
    }
    catch {}
}
function saveEnemySettings() {
    try { localStorage.setItem(ENEMY_SAVE_KEY, JSON.stringify(Object.fromEntries(enemyControls.map(e => [e.key, e.get()])))); }
    catch {}
}
function resetEnemySettings() {
    for (let e of enemyControls) e.set(enemyDefaults.get(e.key));
    saveEnemySettings();
}
