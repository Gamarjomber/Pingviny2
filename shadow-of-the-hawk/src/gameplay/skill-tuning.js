// Тюнінг скілів і бафів з дев-панелі (вкладка «Скіли й бафи», ui/skill-tuning-panel.js).
// Реєстр не дублює числа: він обходить наявні таблиці (LEADER_ARTS, CLASS_PASSIVES, KNIGHT_PERKS, MAGE_FIRE,
// PERK_DEFS, LEADER_ABILITIES, CLASS_SKILLS…), запам'ятовує дефолти на старті й під час гри пише перевизначення
// прямо в ті самі об'єкти. Гра читає таблиці щоразу, тож зміна діє одразу, без перезапуску.
// Дефолти в коді не змінюються; перевизначення зберігаються окремо в localStorage (SKILL_TUNING_STORAGE).
// Файл стоїть у source-order.json після simulation.js — усі таблиці вже оголошені.
var SKILL_TUNING_STORAGE = `hawk.skillTuning.v1`;
/** Підгрупи всередині класу: ключ → підпис для панелі. */
var SKILL_TUNING_SUBS = Object.freeze({aa:debugText('Автоатака / стиль АА'), f:debugText('F — способность лидера'), passive:debugText('Пассивка'), perk:debugText('Перки и бафы'), skill:debugText('Классовые скиллы (старые, выкл. в LEGACY_COMBAT)')});
/** Підписи числових ключів таблиць (рос., діагностика). Невідомий ключ показується як є. */
/** Підказки над підгрупою: де лежать числа, яких тут немає. */
var SKILL_TUNING_NOTES = Object.freeze({'knight/f':debugText('Щит паладина (F): длительность, кулдаун, замедление, бонусы отряда — во вкладке «Бій» (warriorAbility*, warriorSlow*, warriorTeam*).'), 'warrior/aa':debugText('Урон, дальность и скорость АА всех классов — во вкладке «Стати класів».')});
var SKILL_TUNING_KEY_LABELS = Object.freeze({
    time:'Длительность, с', duration:'Длительность, с', cd:'Кулдаун, с', cooldown:'Кулдаун, с', targetCd:'Кулдаун на цель, с',
    range:'Дальность / множ. дальности', radius:'Радиус', r:'Радиус', r0:'Начальный радиус', rStep:'Рост радиуса за тик',
    damage:'Урон (множ. / доля)', count:'Количество', hp:'Доля ХП', spread:'Разброс', crit:'Бонус крита', critPerUnit:'Крит за кота',
    critMult:'Множ. крита', teamSpeed:'Скорость отряда, множ.', teamRate:'Скорость атаки отряда, множ.', slamLength:'Длина удара, множ.',
    slamWidth:'Ширина удара', shakeMs:'Тряска, мс', shakePower:'Сила тряски', speed:'Скорость', total:'Всего (доля атаки)', ticks:'Тиков',
    tickEvery:'Интервал тика, с', tick:'Интервал тика, с', burstDelay:'Задержка взрыва, с', burst:'Взрыв (множ.)', charge:'Подготовка, с',
    size:'Размер', flare:'Сигнальная стрела, с', base:'База', perRate:'+1 за долю скорости атаки', window:'Окно, с', flight:'Полёт, с',
    nearR:'Радиус «рядом»', nearW:'Вес рядом', bossW:'Вес босса', jitter:'Разброс', stuck:'Торчит в земле, с', fade:'Затухание, с',
    slow:'Замедление (множ.)', waves:'Волн', waveTime:'Время волны, с', next:'Следующая волна (доля пути)', width:'Ширина',
    slowTime:'Замедление, с', vuln:'Уязвимость (множ.)', vulnTime:'Уязвимость, с', chance:'Шанс', stacks:'Стаков', burstMin:'Серия: мин.',
    burstMax:'Серия: макс.', burstRate:'Серия: ускорение', maxStacks:'Макс. стаков', decay:'Сгорание стаков, с', perStack:'За стак',
    length:'Длина', halfWidth:'Полуширина', bigScale:'Масштаб в F', every:'Раз в N (с / ударов)', appear:'Появление, с', hold:'Задержка, с',
    behind:'Отступ за спину', perLevel:'За уровень', perLevels:'+1 за N уровней', pouch:'Шанс мешочка', goldMin:'Золото мин.',
    goldMax:'Золото макс.', pickup:'Радиус подбора', pouchLife:'Жизнь мешочка, с', lifesteal:'Вампиризм', rate:'Скорость атаки, множ.',
    pct:'Доля макс. ХП', strongPct:'Усиленное: доля ХП', strongSlow:'Усиленное: замедление', telegraph:'Телеграф, с', trigger:'Дистанция включения',
    halfAngle:'Полуугол конуса, рад', energy:'Заряды', regen:'Восполнение, с/заряд', start:'Старт с доли шкалы', spawn:'Появление, с',
    spawnPerRate:'Ускорение появления', spawnMin:'Мин. появление, с', turn:'Поворот', life:'Жизнь, с', shield:'Щит (доля ХП)',
    pulse:'Пульс (множ.)', pulseRadius:'Радиус пульса', burstRadius:'Радиус взрыва', deployHp:'ХП после (доля)', cut:'Сокращение КД, с',
    dwell:'Кружит на враге, с', orbit:'Орбита', orbitSpeed:'Скорость орбиты', wander:'Блуждание', minSpeed:'Мин. скорость', slowdown:'Торможение/с',
    fall:'Падение, с', kick:'Отбрасывание', jump:'Прыжок (дальность)', jumps:'Прыжков', castRange:'Дальность поиска цели автокастов',
    debuffTime:'Дебаф, с', distance:'Дистанция', bossScale:'Множ. для босса', crash:'Запас столкновения', dashRadius:'Радиус в рывке',
    fRadius:'Радиус в F', fArc:'Дуга в F, рад', speedShare:'Порог скорости (доля)', grow:'Рост, с', below:'Порог ХП (доля)',
    tauntRadius:'Провокация: радиус', tauntTime:'Провокация: длительность', tauntEvery:'Провокация: интервал', tauntRepeat:'Провокация: повтор, с',
    fieldTick:'Тик святого поля', holdCast:'Каст в фигуре', chainCast:'Каст в цепочке', minUnits:'Мин. котов', touchPad:'Запас касания',
    spacingMult:'Множ. интервала', shieldFraction:'Щит (доля)', damageMult:'Урон (множ.)', dashGrace:'Окно рывка, с',
    projectileSpeed:'Скорость снаряда', maxTargets:'Макс. целей', pierce:'Пробивание', healAttack:'Лечение от атаки', healMaxHp:'Лечение от макс. ХП',
    interval:'Интервал атаки, с', critChance:'Шанс крита (без кота)', offerSize:'Карт в выборе', styleWeight:'Вес карты стиля',
    stylePity:'Прирост веса стиля', tagWeight:'Вес общих тегов', levelCost:'Цена уровня', levelGrowth:'Рост цены', capBase:'Шкала EXP: база',
    capPerLevel:'Шкала EXP: за уровень', capOverCost:'Шкала EXP: мин. от цены', safeRerolls:'Рероллы в сейф-зоне', safeBanishes:'Изгнания в сейф-зоне'
});
/** Ключі таблиць MAGE_FIRE / KNIGHT_PERKS → id картки (щоб числа картки й таблиці були в одному блоці). */
var SKILL_TUNING_TABLE_PERK = Object.freeze({
    mage:{pillar:'mage.style.pillar', flame:'mage.style.flame', orbs:'mage.style.orbs', smolder:'mage.smolder', phoenix:'mage.phoenix', pressure:'mage.pressure',
        fervor:'mage.fervor', ritual:'mage.ritual', vortex:'mage.vortex', meteor:'mage.meteor', salamander:'mage.salamander', livefire:'mage.livefire'},
    knight:{hammer:'knight.style.hammer', smash:'knight.style.smash', forge:'knight.forge', thorns:'knight.thorns', ram:'knight.ram', wrath:'knight.wrath',
        stance:'knight.stance', bulwark:'knight.bulwark', aura:'knight.aura', hope:'knight.hope', protect:'knight.protect', heavy:'knight.heavy',
        shieldSword:'knight.shieldsword', quake:'knight.quake'},
    swordsman:{precise:'swordsman.style.precise', wanderer:'swordsman.style.wanderer', master:'swordsman.style.master', sudden:'swordsman.sudden', iai:'swordsman.iai',
        mortal:'swordsman.mortal', yokogiri:'swordsman.yokogiri', focus:'swordsman.focus', hold:'swordsman.hold', lightning:'swordsman.lightning', aftertaste:'swordsman.aftertaste',
        wind:'swordsman.wind', charge:'swordsman.charge', ready:'swordsman.ready', laststand:'swordsman.laststand', meditate:'swordsman.meditate', rampage:'swordsman.rampage'},
    rogue:{wedge:'rogue.style.wedge', needles:'rogue.style.needles', venom:'rogue.style.venom', dope:'rogue.dope', vial:'rogue.vial', allergy:'rogue.allergy',
        weak:'rogue.weak', hunt:'rogue.hunt', double:'rogue.double', fan:'rogue.fan', pickpocket:'rogue.pickpocket', bomb:'rogue.bomb', arsenal:'rogue.arsenal.poison',
        surprise:'rogue.surprise', swap:'rogue.swap'},
    priest:{censer:'priest.style.censer', sacrifice:'priest.style.sacrifice', blind:'priest.style.blind', power:'priest.power', paths:'priest.paths',
        back:'priest.back', rescue:'priest.rescue', dire:'priest.dire', retribution:'priest.retribution', blessed:'priest.blessed', villain:'priest.eradicate'},
    gunner:{buckshot:'gunner.style.buckshot', ricochet:'gunner.style.ricochet', roulette:'gunner.style.roulette', volley:'gunner.volley', allin:'gunner.allin',
        deadshot:'gunner.deadshot', powder:'gunner.powder', lastword:'gunner.lastword', jackpot:'gunner.jackpot', oiuchi:'gunner.oiuchi', bomb:'gunner.bomb', haste:'gunner.haste',
        incendiary:'gunner.augment.incendiary', underbarrel:'gunner.augment.underbarrel', machinegun:'gunner.augment.machinegun', sniper:'gunner.sniper'},
    archer:{fan:'archer.style.fan', signal:'archer.style.signal', dynamite:'archer.tip.dynamite', tar:'archer.tar', thrill:'archer.thrill', freshblood:'archer.freshblood',
        prepared:'archer.prepared', herbs:'archer.herbs', net:'archer.net', trap:'archer.trap', hawk:'archer.hawk', claws:'archer.training.claws', sentinel:'archer.training.sentinel',
        scout:'archer.training.scout', horn:'archer.horn', rain:'archer.rain', tower:'archer.tower'},
    bard:{saga:'bard.saga', dirge:'bard.style.dirge', galdr:'bard.style.galdr', horn:'bard.style.horn', shieldwall:'bard.shieldwall', endless:'bard.endless',
        oath:'bard.oath', rowers:'bard.rowers', norns:'bard.norns', barrow:'bard.barrow', mead:'bard.mead', nith:'bard.nithstang', ragnarok:'bard.ragnarok', feud:'bard.bloodfeud'}
});
var SKILL_TUNING_RANK_FIELDS = Object.freeze({n:'n', k:'k', r:'r'});
function skillTuningKeyLabel(key) { const ru = SKILL_TUNING_KEY_LABELS[key]; return ru ? `${debugText(ru)} (${key})` : key; }
function skillTuningPerkName(id) { const d = PERK_BY_ID[id]; return d ? `${d.name?.ru ?? d.name?.en ?? id}` : id; }
/**
 * Будує реєстр: кожен параметр — {id, cls, sub, block, blockLabel, label, obj, key, def}. obj[key] — живе місце в таблиці гри.
 * cls '*' — загальні бафи. Параметри з замороженим батьком потрапляють у skipped (тест вимагає, щоб їх не було).
 */
function buildSkillTuning() {
    const params = [], byId = Object.create(null), skipped = [];
    const add = (id, cls, sub, block, blockLabel, label, obj, key) => {
        if (!obj || typeof obj[key] !== 'number' || byId[id]) return;
        if (Object.isFrozen(obj)) { skipped.push(id); return; }
        const p = {id, cls, sub, block, blockLabel, label, obj, key, def:obj[key]};
        params.push(p); byId[id] = p;
    };
    const addTable = (path, cls, sub, block, blockLabel, obj) => {
        for (const key of Object.keys(obj ?? {})) if (typeof obj[key] === 'number' && key !== 'color') add(`${path}.${key}`, cls, sub, block, blockLabel, skillTuningKeyLabel(key), obj, key);
    };
    const classes = Object.keys(HERO_CLASSES);
    for (const cls of classes) {
        const hero = HERO_CLASSES[cls];
        // АА: поля, яких немає у вкладці «Стати класів» (там шкода, дальність, швидкість атаки, ХП).
        for (const key of ['projectileSpeed', 'maxTargets', 'pierce', 'healAttack', 'healMaxHp'])
            add(`HERO_CLASSES.${cls}.attack.${key}`, cls, 'aa', 'attack', debugText('Базовая АА (урон/дальность/скорость — во вкладке «Стати класів»)'), skillTuningKeyLabel(key), hero.attack, key);
        // Інтервал атакуючої АА виставляє стат «швидкість атаки» (applyClassStats) — його тут немає.
        if (hero.offense) for (const key of Object.keys(hero.offense)) if (key !== 'interval' && key !== 'color')
            add(`HERO_CLASSES.${cls}.offense.${key}`, cls, 'aa', 'offense', debugText('Атакующая АА'), skillTuningKeyLabel(key), hero.offense, key);
        // F.
        // Кулдаун F паладина гра бере з налаштувань загону (warriorAbilityCooldown, вкладка «Бій»), не з LEADER_ABILITIES.
        if (LEADER_ABILITIES[cls]) for (const key of Object.keys(LEADER_ABILITIES[cls])) if (!(cls === 'knight' && key === 'cd'))
            add(`LEADER_ABILITIES.${cls}.${key}`, cls, 'f', 'ability', debugText('F: кулдаун и дальность'), skillTuningKeyLabel(key), LEADER_ABILITIES[cls], key);
        if (LEADER_ARTS[cls]) addTable(`LEADER_ARTS.${cls}`, cls, 'f', 'art', debugText('F: параметры способности (LEADER_ARTS)'), LEADER_ARTS[cls]);
        // Пасивка.
        if (CLASS_PASSIVES[cls]) addTable(`CLASS_PASSIVES.${cls}`, cls, 'passive', 'passive', debugText('Пассивка класса (CLASS_PASSIVES)'), CLASS_PASSIVES[cls]);
        // Старі класові скіли (вимкнені прапорцем LEGACY_COMBAT.classSkills, але числа живі).
        if (CLASS_SKILLS[cls]) addTable(`CLASS_SKILLS.${cls}`, cls, 'skill', 'classSkill', debugText('Автонавык класса'), CLASS_SKILLS[cls]);
        if (cls in LIGHT_SUSTAIN_HP) add(`LIGHT_SUSTAIN_HP.${cls}`, cls, 'skill', 'sustain', debugText('Малое лечение дальника'), debugText('ХП за попадание'), LIGHT_SUSTAIN_HP, cls);
    }
    addTable('PRIEST_HEAL', 'priest', 'skill', 'priestHeal', debugText('Лечение жрицы (PRIEST_HEAL)'), PRIEST_HEAL);
    addTable('PALADIN_RING', 'knight', 'skill', 'ring', debugText('Кольцо паладина (PALADIN_RING)'), PALADIN_RING);
    // Картки: ранги n/k/r з PERK_DEFS.
    for (const def of PERK_DEFS) {
        const cls = def.cls === '*' ? '*' : def.cls, sub = def.kind === 'style' || def.kind === 'aa' ? 'aa' : 'perk';
        for (const field of Object.keys(SKILL_TUNING_RANK_FIELDS)) {
            const list = def[field]; if (!Array.isArray(list)) continue;
            list.forEach((_, i) => add(`PERK_DEFS.${def.id}.${field}.${i + 1}`, cls, sub, def.id, skillTuningPerkName(def.id), `{${field}} ${debugText('ранг')} ${i + 1}`, list, i));
        }
    }
    // Таблиці перків мага й паладина — у блок відповідної картки.
    /** @type {Array<[string, any, string]>} */
    const perkTables = [['mage', MAGE_FIRE, 'MAGE_FIRE'], ['knight', KNIGHT_PERKS, 'KNIGHT_PERKS'], ['swordsman', SAMURAI_PERKS, 'SAMURAI_PERKS'], ['rogue', ROGUE_PERKS, 'ROGUE_PERKS'], ['priest', PRIEST_PERKS, 'PRIEST_PERKS'], ['gunner', GUNNER_PERKS, 'GUNNER_PERKS'], ['archer', HUNTER_PERKS, 'HUNTER_PERKS'], ['bard', SKALD_PERKS, 'SKALD_PERKS']];
    for (const [cls, table, name] of perkTables) {
        for (const key of Object.keys(table)) {
            const value = table[key], perkId = SKILL_TUNING_TABLE_PERK[cls][key];
            const sub = perkId ? (PERK_BY_ID[perkId]?.kind === 'style' ? 'aa' : 'perk') : (key === 'burn' ? 'aa' : 'perk');
            const block = perkId ?? `${name}.${key}`, label = perkId ? skillTuningPerkName(perkId) : (key === 'burn' ? debugText('Горение (дебаф огня)') : cls === 'mage' ? debugText('Огонь мага: общее') : debugText('Общее: стандартная АА и дебаффы'));
            if (typeof value === 'number') add(`${name}.${key}`, cls, sub, block, label, skillTuningKeyLabel(key), table, key);
            else addTable(`${name}.${key}`, cls, sub, block, label, value);
        }
    }
    // Загальне.
    addTable('damageConfig', '*', 'perk', 'crit', debugText('Крит по умолчанию (атака без кота)'), damageConfig);
    addTable('PERK_RULES', '*', 'perk', 'rules', debugText('Правила карт и уровней (PERK_RULES)'), PERK_RULES);
    return {params, byId, skipped, values:Object.create(null)};
}
var SKILL_TUNING = buildSkillTuning();
function skillTuningParam(id) { return SKILL_TUNING.byId[id] ?? null; }
function skillTuningValue(id) { const p = skillTuningParam(id); return p ? p.obj[p.key] : undefined; }
function skillTuningSave() {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(SKILL_TUNING_STORAGE, JSON.stringify(SKILL_TUNING.values)); } catch {}
}
/** Перевизначає параметр під час гри. Повертає застосоване значення або null (невідомий id / не число). */
function setSkillTuning(id, value, save = true) {
    const p = skillTuningParam(id), v = Number(value);
    if (!p || !Number.isFinite(v)) return null;
    p.obj[p.key] = v;
    if (v === p.def) delete SKILL_TUNING.values[id]; else SKILL_TUNING.values[id] = v;
    if (save) skillTuningSave();
    return v;
}
function resetSkillTuning(id, save = true) { const p = skillTuningParam(id); if (!p) return; p.obj[p.key] = p.def; delete SKILL_TUNING.values[id]; if (save) skillTuningSave(); }
function resetAllSkillTuning() { for (const p of SKILL_TUNING.params) p.obj[p.key] = p.def; SKILL_TUNING.values = Object.create(null); skillTuningSave(); }
/** Лише змінені параметри: {id: value}. */
function exportSkillTuning() { return JSON.stringify({version:1, values:{...SKILL_TUNING.values}}, null, 2); }
/** Імпорт JSON з exportSkillTuning (або плоского {id: value}). replace — спершу скинути все. Повертає {applied, unknown}. */
function importSkillTuning(text, replace = true) {
    const data = typeof text === 'string' ? JSON.parse(text) : text, values = data?.values ?? data ?? {};
    if (replace) for (const p of SKILL_TUNING.params) { p.obj[p.key] = p.def; delete SKILL_TUNING.values[p.id]; }
    let applied = 0; const unknown = [];
    for (const [id, v] of Object.entries(values)) { if (setSkillTuning(id, v, false) === null) unknown.push(id); else applied++; }
    skillTuningSave();
    return {applied, unknown};
}
// Збережені в браузері перевизначення застосовуються одразу після завантаження таблиць.
(() => {
    try {
        if (typeof localStorage === 'undefined') return;
        const raw = localStorage.getItem(SKILL_TUNING_STORAGE);
        if (raw) for (const [id, v] of Object.entries(JSON.parse(raw) ?? {})) setSkillTuning(id, v, false);
    } catch {}
})();
