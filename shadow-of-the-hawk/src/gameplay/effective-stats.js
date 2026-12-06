// Поточні стати кота з усіма бафами (картки, пасивки, ноти скальда, здібність лідера, модифікатори загону)
// і перелік джерел, що їх змінюють. Лише читає стан — нічого не міняє. Показує досьє кота (ui/hero-dossier.js).
function statLang(en, uk, ru) { return perkText({en, uk, ru}); }
function effectiveStats(q, u) {
    const cls = u === q.leader ? (u.classId || 'knight') : u.classId;
    const base = classStats(cls), f = formationStats(q, u), self = q.leaderArts?.selfMult(u) ?? {range:1, damage:1};
    const damageMult = f.damage * self.damage * q.modifiers.get('damage');
    const incoming = defenceFactor(u) * (q.perks?.incomingMult?.(u) ?? 1);
    const range = (HERO_CLASSES[cls]?.attack?.range ?? base.range) * f.range * self.range;
    const cur = {
        hp: u.maxHp,
        attack: unitStats(u).attack,
        attackSpeed: base.attackSpeed * f.rate,
        critChance: critChanceOf(u, q) * 100,
        critDamage: critMultOf(u) * q.modifiers.get('critMult') * 100,
        defence: (1 - incoming) * 100,
        // Damage % — сумарне підсилення шкоди від усіх джерел (стат класу теж сюди входить).
        damage: (damageMult / unitAttackRatio(u) - 1) * 100,   // Атака кота окремо — у рядку attack
        range,
        healing: base.healing * f.healing
    };
    return {cls, base:{...base, hp:u === q.leader && !u.classId ? u.maxHp : base.hp}, cur, sources:statSources(q, u, cls)};
}
// Активні бафи й дебафи кота: назва + що дає зараз.
function statSources(q, u, cls) {
    const out = [], c = q.passives?.clock ?? 0, add = (name, text) => out.push({name, text});
    const left = t => `${Math.max(0, t).toFixed(1)} ${statLang('s', 'с', 'с')}`;
    // Картки-бафи.
    for (const [id, rank] of Object.entries(u.perk?.ranks ?? {})) {
        const d = PERK_BY_ID[id]; if (!d || rank <= 0) continue;
        add(`${perkText(d.name)}${d.max > 1 ? ' · ' + rank + '/' + d.max : ''}`, perkDescribe(d, rank));
    }
    // Ноти скальда.
    if ((u.noteRateUntil ?? 0) > c) add(statLang('Yellow note', 'Жовта нота', 'Жёлтая нота'), `+${Math.round((CLASS_PASSIVES.bard.rate - 1) * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')} · ${left(u.noteRateUntil - c)}`);
    if ((u.noteDamageUntil ?? 0) > c) add(statLang('Red note', 'Червона нота', 'Красная нота'), `+${Math.round((CLASS_PASSIVES.bard.damage - 1) * 100)}% ${statLang('damage', 'шкоди', 'урона')} · ${left(u.noteDamageUntil - c)}`);
    if (u.note?.kind === 'blue' && u.note.until > c) add(statLang('Blue note', 'Синя нота', 'Синяя нота'), statLang('all cooldowns −20%', 'усі перезарядки −20%', 'все перезарядки −20%'));
    // Пасивки.
    const P = CLASS_PASSIVES;
    if (cls === 'swordsman' && q.passives?.lone(u)) add(statLang('Alone (passive)', 'На самоті (пасивка)', 'В одиночестве (пассивка)'), `+${Math.round((P.swordsman.damage - 1) * 100)}% ${statLang('damage', 'шкоди', 'урона')}, +${Math.round((P.swordsman.rate - 1) * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')}, +${P.swordsman.heal} ${statLang('HP per AA hit (once per', 'ХП за влучання АА (раз на', 'HP за попадание АА (раз в')} ${P.swordsman.healEvery} ${statLang('s)', 'с)', 'с)')}`);
    if (cls === 'warrior' && (u.warriorStacks ?? 0) > 0) add(statLang('Rage stacks', 'Стаки люті', 'Стаки ярости'), `${u.warriorStacks}/${warriorRageMax(u)}: +${Math.round(u.warriorStacks * P.warrior.perStack * 100)}% ${statLang('wave chance', 'шансу хвилі', 'шанса волны')} · ${statLang('fade in', 'згорять через', 'сгорят через')} ${left(P.warrior.decay - (c - (u.warriorHurtAt ?? c)))}`);
    if (cls === 'mage') add(statLang('Mage stacks', 'Стаки мага', 'Стаки мага'), (u.mageBurst ?? 0) > 0 ? `${statLang('burst', 'серія', 'серия')}: ${u.mageBurst} AA ×${P.mage.burstRate}` : `${u.mageStacks ?? 0}/${P.mage.stacks}`);
    if (cls === 'rogue') add(statLang('Reaction', 'Реакція', 'Реакция'), u.rogueReact ? statLang('ready', 'готова', 'готова') : `${statLang('in', 'через', 'через')} ${left(u.rogueTimer ?? P.rogue.every)}`);
    if (cls === 'knight' && (u.palReady ?? 0) > c) add(statLang('Paladin shield', 'Щит паладина', 'Щит паладина'), `${statLang('cooldown', 'перезарядка', 'перезарядка')} ${left(u.palReady - c)}`);
    // Здібність лідера.
    const arts = q.leaderArts, a = arts?.cur;
    if (a) {
        const bits = [];
        const rate = arts.rateMult(u); if (rate !== 1) bits.push(`×${rate} ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')}`);
        const crit = arts.critBonus(u); if (crit) bits.push(`+${Math.round(crit * 100)}% ${statLang('crit', 'криту', 'крита')}`);
        const sm = arts.selfMult(u); if (sm.damage !== 1) bits.push(`×${sm.damage} ${statLang('damage', 'шкоди', 'урона')}, ×${sm.range} ${statLang('range', 'дальності', 'дальности')}`);
        if (bits.length) add(`F · ${tr('rc30.f.' + a.cls)}`, bits.join(', '));
    }
    // Модифікатори загону (баф шкоди від F паладина, кампанійні бафи тощо).
    const modName = {damage:statLang('damage', 'шкода', 'урон'), critMult:statLang('crit damage', 'шкода криту', 'урон крита'), speed:statLang('speed', 'швидкість', 'скорость'), turn:statLang('turning', 'поворот', 'поворот'), rate:statLang('attack speed', 'швидкість атаки', 'скорость атаки')};
    for (const [source, mods] of q.modifiers.bySource) {
        const bits = [];
        for (const [mod, value] of mods) { if (u !== q.leader && (mod === 'speed' || mod === 'turn')) continue; if (value !== 1) bits.push(`${modName[mod] ?? mod} ×${Math.round(value * 100) / 100}`); }
        if (!bits.length) continue;
        // Здібність лідера (F) — під її назвою; кампанійні бафи — під своєю.
        const name = source === 'warrior' || source === 'leaderArt' ? `F · ${tr('rc30.f.' + (q.leader.classId || 'knight'))}` : campaignBuffs?.find?.(b => `buff:${b.id}` === source)?.name ?? source;
        const same = out.find(x => x.name === name); if (same) same.text += ', ' + bits.join(', '); else add(name, bits.join(', '));
    }
    // Стани бафів мага.
    const mf = u.mf;
    if (mf?.sal) add(perkText(PERK_BY_ID['mage.salamander'].name), `${Math.round(mf.sal.amount)} ${statLang('shield', 'щиту', 'щита')} · ${left(mf.sal.left)}`);
    if (mf?.phoenix) add(perkText(PERK_BY_ID['mage.phoenix'].name), `${Math.round(mf.phoenix.shield)} ${statLang('shield', 'щиту', 'щита')} · ${left(mf.phoenix.left)}`);
    if ((u.fireCharm ?? 0) > 0) add(perkText(PERK_BY_ID['mage.charm'].name), `+${Math.round(u.fireCharm)} ${statLang('to the next hit', 'до наступного удару', 'к следующему удару')}`);
    if ((u.wrathLeft ?? 0) > 0) add(perkText(PERK_BY_ID['knight.wrath'].name), `+${Math.round(KNIGHT_PERKS.wrath.damage * 100)}% ${statLang('damage', 'шкоди', 'урона')}, +${Math.round((u.wrathRate ?? 0) * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')} · ${left(u.wrathLeft)}`);
    if ((u.protectLeft ?? 0) > 0) add(perkText(PERK_BY_ID['knight.protect'].name), `+${Math.round((u.protectRate ?? 0) * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')} · ${left(u.protectLeft)}${u.protectBlock ? ' · ' + statLang('next hit blocked', 'наступна шкода заблокована', 'следующий урон заблокирован') : ''}`);
    // Воїн: Шаленство, Берсерк, Під знаменом, Невмирущий, Буря клинків.
    const wf = u.wf;
    if (wf?.frenzy > 0 && perkStyle(u) === 'frenzy') add(perkText(PERK_BY_ID['warrior.style.frenzy'].name), `${wf.frenzy} × +${perkN(u, 'warrior.style.frenzy')}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')}`);
    if (warriorBerserk(u) > 0) add(perkText(PERK_BY_ID['warrior.berserk'].name), `+${Math.round(warriorBerserk(u) * 100)}% ${statLang('damage and attack speed', 'шкоди і швидкості атаки', 'урона и скорости атаки')}`);
    if ((u.bannerLeft ?? 0) > 0) add(perkText(PERK_BY_ID['warrior.banner'].name), `+${Math.round((u.bannerDamage ?? 0) * 100)}% ${statLang('damage', 'шкоди', 'урона')} · ${left(u.bannerLeft)}`);
    if ((u.undyingLeft ?? 0) > 0) add(perkText(PERK_BY_ID['warrior.undying'].name), `${statLang('HP cannot drop below 1', 'ХП не падає нижче 1', 'ОЗ не падает ниже 1')} · ${left(u.undyingLeft)}`);
    if (wf?.storm > 0) add(perkText(PERK_BY_ID['warrior.bladestorm'].name), left(wf.storm));
    const sf = u.sf;
    if (sf?.focus > 0) add(perkText(PERK_BY_ID['swordsman.focus'].name), `${sf.focus} × +${perkN(u, 'swordsman.focus')}% ${statLang('to the next attack', 'до наступної атаки', 'к следующей атаке')}`);
    if (sf && sf.sudden > 0 && (sf.suddenUntil ?? 0) > c) add(perkText(PERK_BY_ID['swordsman.sudden'].name), `+${sf.sudden * perkN(u, 'swordsman.sudden')}% ${statLang('crit damage', 'шкоди криту', 'урона крита')} · ${left(sf.suddenUntil - c)}`);
    if ((u.lastStandLeft ?? 0) > 0) add(perkText(PERK_BY_ID['swordsman.laststand'].name), `+${Math.round((u.lastStandBonus ?? 0) * 100)}% ${statLang('damage, immortal', 'шкоди, безсмертя', 'урона, бессмертие')} · ${left(u.lastStandLeft)}`);
    if ((u.windLeft ?? 0) > 0) add(perkText(PERK_BY_ID['swordsman.wind'].name), `+${Math.round((u.windRate ?? 0) * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')} · ${left(u.windLeft)}`);
    if ((u.gf?.volley ?? 0) > 0) add(perkText(PERK_BY_ID['gunner.volley'].name), `+${Math.round(GUNNER_PERKS.volley.rate * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')} · ${u.gf.volley} ${statLang('shots', 'постр.', 'выстр.')}`);
    if (u.gf?.stealth) add(perkText(PERK_BY_ID['gunner.sniper'].name), `${statLang('stealth', 'стелс', 'стелс')}: +${perkN(u, 'gunner.sniper')}% ${statLang('crit chance', 'шансу криту', 'шанса крита')}, +${GUNNER_PERKS.sniper.range} ${statLang('range', 'дальності', 'дальности')}, +${Math.round(GUNNER_PERKS.sniper.rate * 100)}% ${statLang('attack speed', 'швидкості атаки', 'скорости атаки')}`);
    const shield = (u.shield ?? 0) + (u.fieldShield ?? 0);
    if (shield > 0) add(statLang('Shield', 'Щит', 'Щит'), String(Math.round(shield)));
    return out;
}
