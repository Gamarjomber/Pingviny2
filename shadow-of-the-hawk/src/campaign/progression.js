var CAMPAIGN_CONFIG = {
    routeLength: 4, zoneSlots: 4, rosterMax: 12, locationScale: Math.sqrt(10), startGold: 40, startRoster: [`knight`, `swordsman`, `archer`], startLoot: { bandage: 1 }, tutorial: { deathVariant: 1, duration: 40 }, leaderDeathTo: `kingHall`, deathClearsSave: true, bossExit: `optional`, healItem: `bandage`, buffChoices: 3, cgSecondsPerPanel: 3.5, introSeconds: { first: 3, repeat: 1 }
};
var recruitCosts = {
    knight: 20, swordsman: 15, rogue: 16, archer: 18, mage: 25, priest: 22
};
var SeededRandom = class {
    s;
    constructor(e) {
        this.s = e >>> 0;
    }
    next() {
        this.s = this.s + 1831565813 >>> 0;
        let e = this.s;
        return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
    }
    range(e, t) {
        return e + (t - e) * this.next();
    }
    sign() {
        return this.next() < .5 ? -1 : 1;
    }
};
var campaignBuffs = [
    {
        id: `fury`, name: tr("1"), desc: tr("2"), mods: { damage: 1.1 }
    },
    {
        id: `swift`, name: tr("3"), desc: tr("4"), mods: { speed: 1.08 }
    },
    {
        id: `nimble`, name: tr("5"), desc: tr("6"), mods: { turn: 1.12 }
    },
    {
        id: `crit`, name: tr("7"), desc: tr("8"), mods: { critMult: 1.2 }
    },
    {
        id: `loot`, name: tr("9"), desc: tr("10"), mods: {}, gold: 25
    },
    {
        id: `brawn`, name: tr("11"), desc: tr("12"), mods: { damage: 1.05, speed: 1.04 }
    }
];
var zoneDefinitions = [
    {
        id: `graveyard`, name: tr("13"), desc: tr("14"), cost: 1, risk: 2, reward: tr("15"), status: tr("16"), color: 6974074, radius: 150
    },
    {
        id: `settlement`, name: tr("17"), desc: tr("18"), cost: 1, risk: 0, reward: tr("19"), status: tr("16"), color: 13214826, radius: 140
    },
    {
        id: `swamp`, name: tr("20"), desc: tr("21"), cost: 1, risk: 2, reward: tr("22"), status: tr("16"), color: 4872746, radius: 170
    },
    {
        id: `dungeon`, name: tr("23"), desc: tr("24"), cost: 1, risk: 2, reward: tr("25"), status: tr("26"), color: 4868698, radius: 120
    },
    {
        id: `shrine`, name: tr("27"), desc: tr("28"), cost: 1, risk: 0, reward: tr("29"), status: tr("26"), color: 14274720, radius: 110
    },
    {
        id: `elite`, name: tr("30"), desc: tr("31"), cost: 2, risk: 3, reward: tr("32"), status: tr("26"), color: 10504778, radius: 130
    },
    {
        id: `bandits`, name: tr("33"), desc: tr("34"), cost: 1, risk: 1, reward: tr("35"), status: tr("26"), color: 9067068, radius: 130
    },
    {
        id: `bloodmoon`, name: tr("36"), desc: tr("37"), cost: 2, risk: 3, reward: tr("38"), status: tr("26"), color: 10496570, radius: 200
    }
];
var routeDefinitions = [
    {
        id: `forest`, name: tr("39"), color: 3103290, floorTint: 1780255, enemies: [tr("40"), tr("41")], boss: tr("42"), width: 2400, height: 1200
    },
    {
        id: `swampland`, name: tr("43"), color: 4872746, floorTint: 2304536, enemies: [tr("40"), tr("44")], boss: tr("45"), width: 2600, height: 1300
    },
    {
        id: `ruins`, name: tr("46"), color: 7234424, floorTint: 2235691, enemies: [tr("47"), tr("40")], boss: tr("48"), width: 2400, height: 1400
    },
    {
        id: `cliffs`, name: tr("49"), color: 5925498, floorTint: 2040876, enemies: [tr("50"), tr("41")], boss: tr("51"), width: 2800, height: 1200
    },
    {
        id: `crypt`, name: tr("52"), color: 4864611, floorTint: 1709094, enemies: [tr("47"), tr("53")], boss: tr("54"), width: 2400, height: 1200
    },
    {
        id: `farm`, name: tr("55"), color: 9067068, floorTint: 2759700, enemies: [tr("40"), tr("56")], boss: tr("57"), width: 2500, height: 1300
    },
    {
        id: `cave`, name: tr("58"), color: 3816010, floorTint: 1381660, enemies: [tr("59"), tr("40")], boss: tr("60"), width: 2200, height: 1400
    },
    {
        id: `tower`, name: tr("61"), color: 8014474, floorTint: 2233648, enemies: [tr("62"), tr("63")], boss: tr("64"), width: 2400, height: 1200
    }
];
var campaignItems = {
    id: `tutorial`, name: tr("65"), color: 3103290, floorTint: 1780255, enemies: [tr("40")], boss: tr("51"), width: 1400, height: 800
};
function generateRoute(e, t = CAMPAIGN_CONFIG.routeLength) {
    let n = new SeededRandom(e), r = routeDefinitions.map(e => e.id), i = [];
    for (; i.length < t && r.length;)
        i.push(r.splice(Math.floor(n.next() * r.length), 1)[0]);
    return i;
}
function createRun(e, t) {
    const run = {
        seed: e, leaderId: t, roster: CAMPAIGN_CONFIG.startRoster.map(e => ({ classId: e, hpFrac: 1 })), gold: CAMPAIGN_CONFIG.startGold, loot: { ...CAMPAIGN_CONFIG.startLoot }, locationIndex: 0, route: generateRoute(e), zones: Array.from({ length: CAMPAIGN_CONFIG.routeLength }, () => []), buffs: [], hired: [], bonusSlots: 0, phase: `prep1`
    };
    ensureCampaignReactionNames(run);
    return run;
}
var zoneCapacity = e => CAMPAIGN_CONFIG.zoneSlots + e.bonusSlots;
var zoneCost = e => zoneDefinitions.find(t => t.id === e)?.cost ?? 1;
var zoneUsed = e => (e.zones[e.locationIndex] ?? []).reduce((e, t) => e + zoneCost(t), 0);
function toggleZone(e, t) {
    let n = e.zones[e.locationIndex] ??= [], r = n.indexOf(t);
    return r >= 0 ? (n.splice(r, 1), true) : zoneUsed(e) + zoneCost(t) > zoneCapacity(e) ? false : (n.push(t), true);
}
function canRecruit(e, t) {
    let n = recruitCosts[t];
    return n === void 0 ? { ok: false, reason: tr("66") } : e.roster.length >= CAMPAIGN_CONFIG.rosterMax ? { ok: false, reason: tr("67") } : e.gold < n ? { ok: false, reason: tr("68") } : { ok: true };
}
function recruitHero(e, t) {
    let n = canRecruit(e, t);
    return n.ok && (e.gold -= recruitCosts[t], e.roster.push(newCampaignReactionCat(e, t)), e.hired.includes(t) || e.hired.push(t)), n;
}
var lootCount = (e, t) => e.loot[t] ?? 0;
function changeLoot(e, t, n = 1) {
    e.loot[t] = Math.max(0, lootCount(e, t) + n);
    if(n>0)e.reactionLoot=true;
    e.loot[t] === 0 && delete e.loot[t];
}
var hasInjuredHeroes = e => e.roster.some(e => e.hpFrac < 1);
function canUseHealingItem(e) {
    return hasInjuredHeroes(e) ? lootCount(e, CAMPAIGN_CONFIG.healItem) < 1 ? { ok: false, reason: tr("69") } : { ok: true } : { ok: false, reason: tr("70") };
}
function useHealingItem(e) {
    let t = canUseHealingItem(e);
    if (!t.ok)
        return t;
    changeLoot(e, CAMPAIGN_CONFIG.healItem, -1);
    for (let t of e.roster) {if(1-t.hpFrac>=.3)t.reactionHealed=true;t.hpFrac=1;}
    return t;
}
function buyHealing(e) {
    if (!hasInjuredHeroes(e))
        return { ok: false, reason: tr("70") };
    if (e.gold < 10)
        return { ok: false, reason: tr("68") };
    e.gold -= 10;
    for (let t of e.roster) {if(1-t.hpFrac>=.3)t.reactionHealed=true;t.hpFrac=1;}
    return { ok: true };
}
function buyScouting(e) {
    return e.bonusSlots >= 1 ? { ok: false, reason: tr("71") } : e.gold < 15 ? { ok: false, reason: tr("68") } : (e.gold -= 15, e.bonusSlots += 1, { ok: true });
}
function sellItem(e, t, n) {
    return lootCount(e, t) < 1 ? { ok: false, reason: tr("72") } : (changeLoot(e, t, -1), e.gold += n, { ok: true });
}
function buyItem(e, t, n) {
    return e.gold < n ? { ok: false, reason: tr("68") } : (e.gold -= n, changeLoot(e, t, 1), { ok: true });
}
function chooseBuffs(e, t = CAMPAIGN_CONFIG.buffChoices) {
    let n = new SeededRandom(e.seed * 31 + e.locationIndex * 7 + 1), r = campaignBuffs.map(e => e.id), i = [];
    for (; i.length < t && r.length;)
        i.push(r.splice(Math.floor(n.next() * r.length), 1)[0]);
    return i;
}
function applyBuff(e, t) {
    let n = campaignBuffs.find(e => e.id === t);
    n && (e.buffs.push(t), e.reactionBuff=true, n.gold && (e.gold += n.gold));
}
function finishLocation(e, t, n) {
    return e.roster = t, e.gold += n, e.locationIndex += 1, e.phase = `prep2`, e.locationIndex >= e.route.length ? `finished` : `next`;
}
function nextSceneForAction(e, t, n) {
    switch (e) {
        case `Boot`: return t === `booted` ? `MainMenu` : null;
        case `MainMenu`: return {
            newGame: `NewGame`, continue: `Prep2`, endless: `EndlessWing`, settings: `Settings`, credits: `Credits`
        }[t] ?? null;
        case `Settings`:
        case `Credits`: return t === `back` ? `MainMenu` : null;
        case `NewGame`: return t === `cgDone` ? `Location` : t === `back` ? `MainMenu` : null;
        case `KingHall`: return t === `leaderPicked` ? `PrepSquad` : t === `back` ? `MainMenu` : null;
        case `PrepSquad`: return t === `toCity` ? `PrepCity` : t === `depart` ? `Journey` : t === `back` ? n.phase === `prep2` ? `Prep2` : `PrepCity` : null;
        case `PrepCity`: return t === `toSquad` ? `PrepSquad` : t === `depart` ? `Journey` : null;
        case `Journey`: return t === `journeyDone` ? `Prep2` : null;
        case `Prep2`: return t === `toSquad` ? `PrepSquad` : t === `startLocation` ? `Location` : null;
        case `Location`: return t === `tutorialDied` ? `KingHall` : t === `locationExit` ? `LocationComplete` : t === `leaderDied` ? n.leaderDeathTo === `kingHall` ? `KingHall` : `MainMenu` : null;
        case `LocationComplete`: return t === `buffPicked` ? n.locationIndex >= n.routeLength ? `Ending` : `Prep2` : null;
        case `Ending`: return t === `endingDone` ? `MainMenu` : null;
        case `Endless`: return null;
        case `SnakeDemo`: return null;
    }
}
