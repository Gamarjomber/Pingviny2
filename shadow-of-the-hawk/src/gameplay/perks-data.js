// Бафи, стилі автоатак і ключові бафи. Усі числа — стартові для налаштування.
// «n» = відсоток від шкоди однієї автоатаки (АА) цього кота, якщо не сказано інакше.
// kind: style — зміна стилю АА (одна на кота за забіг); aa — посилення поточної АА;
//       perk — звичайний баф (ранги 1→max); key — ключовий баф (лише на рівнях 4 і 8), сила з ціною.
// Стиль із max > 1 має ранги: після вибору та сама картка видається знову й підвищує ранг стилю.
var PERK_TAGS = Object.freeze({
    burn:{icon:'🔥',en:'Burn',uk:'Горіння',ru:'Горение'}, shield:{icon:'🛡',en:'Shield',uk:'Щит',ru:'Щит'},
    retal:{icon:'⚔',en:'Retaliation',uk:'Відплата',ru:'Возмездие'}, pos:{icon:'🔗',en:'Position',uk:'Позиція',ru:'Позиция'},
    ring:{icon:'⭕',en:'Ring',uk:'Кільце',ru:'Кольцо'}, bite:{icon:'✂',en:'Bite',uk:'Відкус',ru:'Откус'},
    speed:{icon:'⚡',en:'Speed',uk:'Швидкість',ru:'Скорость'}, streak:{icon:'💀',en:'Kill streak',uk:'Серія вбивств',ru:'Серия убийств'},
    control:{icon:'🧲',en:'Control',uk:'Контроль',ru:'Контроль'},
    cast:{icon:'✨',en:'Autocast',uk:'Автокаст',ru:'Автокаст'},
    bleed:{icon:'🩸',en:'Bleed',uk:'Кровотеча',ru:'Кровотечение'}, crit:{icon:'✦',en:'Crit',uk:'Крит',ru:'Крит'},
    poison:{icon:'☠',en:'Poison',uk:'Отрута',ru:'Яд'}, bomb:{icon:'💣',en:'Bomb',uk:'Бомба',ru:'Бомба'},
    light:{icon:'☀',en:'Light',uk:'Світло',ru:'Свет'}
});
// Іконки карток: номер клітинки (1–54, рядками по 9) в атласі assets/ui/skill-icons.png
// (стоковий набір «skill icons by quintino pixels», 48×48). Одна іконка може стояти на картках різних класів.
var PERK_ICON_ATLAS = Object.freeze({src:'__SHADOW_ASSET_ui/skill-icons.png__', cell:48, columns:9, rows:6});
var PERK_ICONS = Object.freeze({
    'generic.damage':1, 'mage.style.pillar':15, 'mage.style.flame':4, 'mage.style.orbs':3, 'mage.smolder':43, 'mage.phoenix':53, 'mage.chaos':52,
    'mage.pressure':21, 'mage.fervor':13, 'mage.ritual':29, 'mage.vortex':24, 'mage.meteor':28, 'mage.salamander':11, 'mage.livefire':41,
    'mage.spread':42, 'mage.hellmark':44, 'mage.charm':5, 'mage.storm':30, 'mage.lord':34, 'knight.style.hammer':2, 'knight.style.smash':10,
    'knight.forge':33, 'knight.thorns':38, 'knight.ram':9, 'knight.wrath':23, 'knight.stance':26, 'knight.wall':22, 'knight.bulwark':47,
    'knight.aura':49, 'knight.hope':16, 'knight.protect':36, 'knight.heavy':10, 'knight.shieldsword':39, 'knight.quake':32, 'knight.holy':19,
    'swordsman.style.precise':18, 'swordsman.style.wanderer':25, 'swordsman.style.master':51, 'swordsman.suki':27, 'swordsman.rampage':40,
    'swordsman.sharp':14, 'swordsman.mortal':17, 'swordsman.sudden':12, 'swordsman.iai':37, 'swordsman.yokogiri':45, 'swordsman.focus':46,
    'swordsman.hold':26, 'swordsman.lightning':23, 'swordsman.aftertaste':48, 'swordsman.wind':30, 'swordsman.territory':35, 'swordsman.ready':20,
    'swordsman.laststand':13, 'swordsman.meditate':53, 'rogue.style.wedge':8, 'rogue.style.needles':28, 'rogue.style.venom':12, 'rogue.dope':7,
    'rogue.vial':48, 'rogue.allergy':11, 'rogue.weak':6, 'rogue.execute':42, 'rogue.hunt':20, 'rogue.double':54, 'rogue.fan':37,
    'rogue.pickpocket':31, 'rogue.agility':30, 'rogue.bomb':50, 'rogue.arsenal.poison':12, 'rogue.arsenal.frag':15, 'rogue.arsenal.napalm':43,
    'rogue.surprise':34, 'rogue.swap':24, 'priest.style.censer':29, 'priest.style.sacrifice':44, 'priest.style.blind':19, 'priest.power':16,
    'priest.paths':24, 'priest.back':22, 'priest.rescue':36, 'priest.dire':49, 'priest.retribution':28, 'priest.eradicate':42, 'priest.blessed':47,
    'priest.charm':5, 'priest.inspire':13, 'priest.relief':46
});
// Каркас: рівні, ваги видачі, вартість рівня, сейф-зони.
var PERK_RULES = ({
    keyLevels:[4,8], offerSize:3,
    styleWeight:.35, stylePity:.35,      // база ваги картки стилю + приріст за кожну видачу без неї
    tagWeight:.6,                        // +60% ваги за кожен спільний тег із уже взятими
    levelCost:30, levelGrowth:1.5,      // ціна рівня кота: 30 × 1.5^(рівень−1)
    capBase:100, capPerLevel:10,         // місткість шкали EXP: 100 + 10 за кожен куплений рівень …
    capOverCost:1.1,                     // … але не менше 110% найдорожчого наступного рівня в загоні
    safeRerolls:2, safeBanishes:1        // безкоштовно за кожен візит у сейф-зону
});
// Числа вогню мага (стилі АА, горіння, автокасти). Відсотки карток — у PERK_DEFS (n/k/r), тут — решта.
var MAGE_FIRE = ({
    // Горіння — дебаф DOT: 1% макс. ХП ворога кожні 0.5 с, 3 с. Посилене (ритуал): 2% і −30% швидкості на 3 с.
    burn:{tick:.5, duration:3, pct:.01, strongPct:.02, strongSlow:.3},
    pillar:{range:2000, damage:.40, radius:12, telegraph:.3},
    // Заряди: позначок за рівнем — n картки (2–6); 1 позначка = 1 с вогню; regen — секунд на 1 позначку в спокої;
    // нова серія — коли набралась частка start від максимуму (половина).
    flame:{trigger:30, range:100, halfAngle:.42, damage:.30, tick:.5, energy:6, regen:1, start:.5},
    orbs:{range:500, damage:1, radius:18, spawn:1.5, spawnPerRate:1, spawnMin:.75, speed:170, turn:6, life:4},
    smolder:{radius:15, life:2},
    phoenix:{hp:.01, shield:.5, pulse:.75, pulseRadius:36, burst:5, burstRadius:60, time:5, deployHp:.5, cooldown:60},
    pressure:{cut:.3, every:1},
    fervor:{window:3, cooldown:10, radius:72},
    castRange:260,                                                       // де автокасти шукають ціль
    ritual:{radius:48, life:1.5, tick:.25},
    // dwell — скільки кружляє на одному ворогові; orbit/wander/jitter — хаотичний рух навколо нього.
    vortex:{damage:2, every:1, time:5, speed:70, slowdown:10, minSpeed:10, radius:20, dwell:1.2, orbit:9, orbitSpeed:2.6, wander:10, jitter:120},
    meteor:{radius:46, fall:.8, kick:120},
    salamander:{every:16, time:8, burst:2.2, radius:70, kick:220},
    livefire:{every:30, damage:.5, tick:.5, jump:100, jumps:10}
});
var PERK_DEFS = [
    // ───────────── МАГ: стилі АА ─────────────
    // Стандарт — вогняна куля (не картка). Стиль обирається раз за забіг; повторна та сама картка = ранг стилю 1→5.
    {id:'mage.style.pillar',cls:'mage',kind:'style',style:'pillar',tags:['burn'],max:5,n:[2,3,4,5,6],
     name:{en:'Pillar of Fire',uk:'Стовп вогню',ru:'Столп огня'},
     desc:{en:'AoE. AA becomes fire pillars rising from the ground under enemies (range 2000): 40% Attack each, {n} targets, small radius.',
           uk:'АОЕ. АА стає вогняними стовпами з-під землі під ворогами (дальність 2000): 40% Атаки кожен, цілей: {n}, малий радіус.',
           ru:'АОЕ. АА становится огненными столпами из-под земли под врагами (дальность 2000): 40% Атаки каждый, целей: {n}, малый радиус.'}},
    {id:'mage.style.flame',cls:'mage',kind:'style',style:'flame',tags:['burn','pos'],max:5,n:[2,3,4,5,6],
     name:{en:'Flamethrower',uk:'Вогнемет (Задув)',ru:'Огнемёт (Задув)'},
     desc:{en:'AoE. A fire jet in a widening cone ahead (starts when an enemy is within 30, jet range 100): 30% Attack every 0.5 s (fixed speed). Charges: {n} marks, 1 mark = 1 s of fire; it burns while charges last, then waits. Refills 1 mark per second; fires again once half the bar is back.',
           uk:'АОЕ. Напір вогню в конусі перед собою (вмикається, коли ворог ближче 30, дальність струї 100): 30% Атаки кожні 0.5 с (швидкість стала). Заряди: {n} позначок, 1 позначка = 1 с вогню; палить, поки є заряди, далі чекає. Поповнення — 1 позначка за секунду; стріляє знову, коли набралась половина шкали.',
           ru:'АОЕ. Напор огня в конусе перед собой (включается, когда враг ближе 30, дальность струи 100): 30% Атаки каждые 0.5 с (скорость постоянная). Заряды: {n} делений, 1 деление = 1 с огня; жжёт, пока есть заряды, потом ждёт. Восполнение — 1 деление в секунду; стреляет снова, когда набралась половина шкалы.'}},
    {id:'mage.style.orbs',cls:'mage',kind:'style',style:'orbs',tags:['burn'],max:5,n:[2,2,3,3,4],k:[2,1.5,1.25,1,.75],
     name:{en:'Fire Orbs',uk:'Вогняні сфери',ru:'Огненные сферы'},
     desc:{en:'Homing fire orbs (range 500) that explode on contact: 100% Attack in a small area. Up to {n} orbs; one forms every 1.5 s (−0.1 s per +10% attack speed, min 0.75 s); a shot every {k} s.',
           uk:'Самонавідні вогняні сфери (дальність 500), що вибухають при контакті: 100% Атаки в малому радіусі. До {n} сфер; нова з’являється кожні 1.5 с (−0.1 с за кожні +10% швидкості атаки, ліміт 0.75 с); постріл кожні {k} с.',
           ru:'Самонаводящиеся огненные сферы (дальность 500), взрываются при контакте: 100% Атаки в малом радиусе. До {n} сфер; новая появляется каждые 1.5 с (−0.1 с за каждые +10% скорости атаки, лимит 0.75 с); выстрел каждые {k} с.'}},
    // ───────────── МАГ: посилення і утиліти ─────────────
    {id:'mage.smolder',cls:'mage',kind:'perk',tags:['burn'],max:5,n:[40,50,60,70,80],
     name:{en:'Smoldering Ground',uk:'Тліюча земля',ru:'Тлеющая земля'},desc:{en:'Every AA hit leaves fire under the enemy for 2 s (r 15): {n}% per second.',uk:'Кожне влучання АА лишає під ворогом вогонь на 2 с (радіус 15): {n}% за секунду.',ru:'Каждое попадание АА оставляет под врагом огонь на 2 с (радиус 15): {n}% в секунду.'}},
    {id:'mage.phoenix',cls:'mage',kind:'perk',tags:['shield','bite'],max:1,
     name:{en:'Phoenix Gift',uk:'Дар фенікса',ru:'Дар феникса'},
     desc:{en:'When the mage drops to 1% HP it leaves the squad, gets a shield of 50% HP and burns enemies around it every second (75%). A broken shield explodes for 500%. If the mage survives 5 s without being picked up, it stays deployed with 50% HP. Once per 60 s.',
           uk:'Коли ХП мага падають до 1%, він сам залишає загін, отримує щит на 50% ХП і щосекунди палить ворогів навколо (75%). Розбитий щит вибухає на 500%. Якщо за 5 с маг не загинув і його не підібрали — лишається в режимі Deployment з 50% ХП. Раз на 60 с.',
           ru:'Когда HP мага падают до 1%, он сам покидает отряд, получает щит на 50% HP и каждую секунду жжёт врагов вокруг (75%). Разбитый щит взрывается на 500%. Если за 5 с маг не погиб и его не подобрали — остаётся в режиме Deployment с 50% HP. Раз в 60 с.'}},
    {id:'mage.chaos',cls:'mage',kind:'perk',tags:['burn'],max:5,n:[10,12,14,16,18],
     name:{en:'Chaos and Ruin',uk:'Хаос і руйнування',ru:'Хаос и разрушение'},desc:{en:'AA and autocast hits ignite the enemy with a {n}% chance.',uk:'АА й автокасти підпалюють ворога з шансом {n}%.',ru:'АА и автокасты поджигают врага с шансом {n}%.'}},
    {id:'mage.pressure',cls:'mage',kind:'perk',tags:['cast'],max:1,
     name:{en:'Pressure',uk:'Нагнітання',ru:'Нагнетание'},desc:{en:'Each crit of the mage cuts the leader ability and autocast cooldowns by 0.3 s. At most once per second.',uk:'Кожен крит мага зменшує перезарядку здібності лідера й автокастів на 0.3 с. Не частіше разу на 1 с.',ru:'Каждый крит мага уменьшает перезарядку способности лидера и автокастов на 0.3 с. Не чаще раза в 1 с.'}},
    {id:'mage.fervor',cls:'mage',kind:'perk',tags:['streak'],max:5,n:[30,45,65,90,140],k:[10,9,9,8,7],
     name:{en:'Fervor',uk:'Запал',ru:'Запал'},desc:{en:'{k} kills in 3 s launch a fire ring around the squad: {n}%, CD 10 s.',uk:'{k} вбивств за 3 с запускають вогняне кільце навколо загону: {n}%, КД 10 с.',ru:'{k} убийств за 3 с запускают огненное кольцо вокруг отряда: {n}%, КД 10 с.'}},
    // ───────────── МАГ: автокасти ─────────────
    {id:'mage.ritual',cls:'mage',kind:'perk',tags:['cast','burn','control'],max:5,n:[20,17,15,12,10],
     name:{en:'Fire Ritual',uk:'Вогняний ритуал',ru:'Огненный ритуал'},desc:{en:'Every {n} s draws a burning pentagram: enemies in it get Strong Burn (2% max HP every 0.5 s for 3 s) and −30% speed for 3 s.',uk:'Раз на {n} с створює палаючу пентаграму: вороги в ній отримують Посилене горіння (2% макс. ХП кожні 0.5 с, 3 с) і −30% швидкості на 3 с.',ru:'Раз в {n} с создаёт пылающую пентаграмму: враги в ней получают Усиленное горение (2% макс. HP каждые 0.5 с, 3 с) и −30% скорости на 3 с.'},unit:' s'},
    {id:'mage.vortex',cls:'mage',kind:'perk',tags:['cast'],max:5,n:[10,9,8,7,7],
     name:{en:'Phoenix Vortex',uk:'Вихор фенікса',ru:'Вихрь феникса'},desc:{en:'Every {n} s summons a fire vortex that wanders from enemy to enemy: 200% once per second for 5 s. Speed 70, −10 every second.',uk:'Раз на {n} с викликає вогняний вихор, що мандрує від ворога до ворога: 200% раз на секунду, 5 с. Швидкість 70, −10 щосекунди.',ru:'Раз в {n} с вызывает огненный вихрь, что бродит от врага к врагу: 200% раз в секунду, 5 с. Скорость 70, −10 каждую секунду.'},unit:' s'},
    {id:'mage.meteor',cls:'mage',kind:'perk',tags:['cast'],max:5,n:[200,250,300,350,400],k:[20,20,15,15,15],
     name:{en:'Meteor',uk:'Метеор',ru:'Метеор'},desc:{en:'Every {k} s a big fireball falls from the sky: {n}% in an area on impact.',uk:'Раз на {k} с з неба падає велика вогняна куля: {n}% по площі при падінні.',ru:'Раз в {k} с с неба падает большой огненный шар: {n}% по площади при падении.'}},
    {id:'mage.salamander',cls:'mage',kind:'perk',tags:['cast','shield'],max:5,n:[6,8,10,12,14],
     name:{en:'Salamander Shield',uk:'Щит саламандри',ru:'Щит саламандры'},desc:{en:'Every 16 s the mage gets a shield of {n}% HP for 8 s. If it breaks it explodes: 220% in a large radius and knockback.',uk:'Раз на 16 с маг отримує щит на {n}% ХП на 8 с. Якщо щит розбили — він вибухає: 220% у великому радіусі й відкидання.',ru:'Раз в 16 с маг получает щит на {n}% HP на 8 с. Если щит разбит — он взрывается: 220% в большом радиусе и отбрасывание.'}},
    {id:'mage.livefire',cls:'mage',kind:'perk',tags:['cast','streak'],max:5,n:[2,3,4,5,6],
     name:{en:'Living Fire',uk:'Живий вогонь',ru:'Живой огонь'},desc:{en:'Every 30 s a spark latches onto a random enemy: 50% every 0.5 s for {n} s. If the target dies the fire jumps to another within 100 (up to 10 jumps).',uk:'Раз на 30 с іскра чіпляється до випадкового ворога: 50% кожні 0.5 с, {n} с. Якщо ціль помирає, вогонь перестрибує на іншу в радіусі 100 (до 10 стрибків).',ru:'Раз в 30 с искра цепляется к случайному врагу: 50% каждые 0.5 с, {n} с. Если цель умирает, огонь перескакивает на другую в радиусе 100 (до 10 прыжков).'},unit:' s'},
    // ───────────── МАГ: синергії ─────────────
    {id:'mage.spread',cls:'mage',kind:'perk',tags:['burn','streak'],max:5,n:[30,45,60,80,110],r:[16,20,24,28,32],
     name:{en:'Spread',uk:'Поширення',ru:'Распространение'},desc:{en:'A burning enemy explodes on death: ignites neighbours (r {r}) and deals {n}%.',uk:'Палаючий ворог при смерті вибухає: передає горіння сусідам (радіус {r}) і завдає {n}%.',ru:'Горящий враг при смерти взрывается: передаёт горение соседям (радиус {r}) и наносит {n}%.'}},
    {id:'mage.hellmark',cls:'mage',kind:'perk',tags:['burn'],max:5,n:[8,10,12,16,20],
     name:{en:'Hellmark',uk:'Пекельна мітка',ru:'Адская метка'},desc:{en:'Burning enemies take +{n}% damage from every squad member.',uk:'Палаючі вороги отримують +{n}% шкоди від усіх членів загону.',ru:'Горящие враги получают +{n}% урона от всех членов отряда.'}},
    {id:'mage.charm',cls:'mage',kind:'perk',tags:['burn','streak'],max:5,n:[50,60,70,80,90],
     name:{en:'Fire Enchantment',uk:'Вогняне зачарування',ru:'Огненное зачарование'},desc:{en:'When the leader uses the Leader Ability, every squad member is enchanted: its next hit on an enemy deals an extra {n}% of the mage’s Attack.',uk:'Коли лідер використовує Здібність лідера, усі члени загону отримують «Вогняне зачарування»: наступний удар по ворогу завдасть ще {n}% від Атаки мага.',ru:'Когда лидер использует Способность лидера, все члены отряда получают «Огненное зачарование»: следующий удар по врагу нанесёт ещё {n}% от Атаки мага.'}},
    {id:'mage.storm',cls:'mage',kind:'perk',tags:['bite','speed'],max:5,n:[15,25,35,45,50],
     name:{en:'Fire Assault',uk:'Вогняний штурм',ru:'Огненный штурм'},desc:{en:'In Deployment mode the mage gets +{n}% attack speed.',uk:'У режимі Deployment маг отримує +{n}% швидкості атаки.',ru:'В режиме Deployment маг получает +{n}% скорости атаки.'}},
    {id:'mage.lord',cls:'mage',kind:'perk',tags:['burn','cast'],max:5,n:[10,20,30,40,50],
     name:{en:'Lord of Fire',uk:'Володар вогню',ru:'Повелитель огня'},desc:{en:'All AA and autocast damage of the mage +{n}%.',uk:'Уся шкода мага від АА і автокастів +{n}%.',ru:'Весь урон мага от АА и автокастов +{n}%.'}},
    // ───────────── ЛИЦАР (паладин): стилі АА ─────────────
    // Стандарт — «Армійська звичка»: удар булавою 100% з відкиданням (не картка). Стиль — раз за забіг; та сама картка = ранг 1→5.
    {id:'knight.style.hammer',cls:'knight',kind:'style',style:'hammer',tags:['retal','control'],max:5,n:[50,55,60,65,70],k:[10,12,14,16,18],
     name:{en:'Mighty Throw',uk:'Потужний кидок',ru:'Мощный бросок'},
     desc:{en:'Ranged. Throws a hammer that flies through all enemies (range 200): {n}% damage. Hit enemies take +{k}% damage for 4 s.',
           uk:'Дальня атака. Кидає молот, що пролітає крізь ворогів (дальність 200): {n}% шкоди. Влучені вороги отримують +{k}% вхідної шкоди на 4 с.',
           ru:'Дальняя атака. Бросает молот, что пролетает сквозь врагов (дальность 200): {n}% урона. Поражённые враги получают +{k}% входящего урона на 4 с.'}},
    {id:'knight.style.smash',cls:'knight',kind:'style',style:'smash',tags:['retal','control'],max:5,n:[150,175,200,225,250],
     name:{en:'Full-Force Blow',uk:'Удар з усієї сили',ru:'Удар со всей силы'},
     desc:{en:'Special attack. Knocks the enemy back 250, dealing {n}% to it and to every enemy it crashes into. Attack speed −15%.',
           uk:'Особлива атака. Відкидає ворога на 250, завдаючи {n}% йому й усім ворогам, з якими він зіткнувся. Швидкість атаки −15%.',
           ru:'Особая атака. Отбрасывает врага на 250, нанося {n}% ему и всем врагам, с которыми он столкнулся. Скорость атаки −15%.'}},
    // ───────────── ЛИЦАР: удар / відплата ─────────────
    {id:'knight.forge',cls:'knight',kind:'perk',tags:['retal'],max:5,n:[80,110,150,200,270],
     name:{en:'Forge',uk:'Кувальня',ru:'Кузня'},desc:{en:'Every 5th hit makes a shockwave (r 25): {n}%.',uk:'Кожне 5-е влучання викликає ударну хвилю (радіус 25): {n}%.',ru:'Каждое 5-е попадание вызывает ударную волну (радиус 25): {n}%.'}},
    {id:'knight.thorns',cls:'knight',kind:'perk',tags:['retal','shield'],max:5,n:[15,22,30,40,50],
     name:{en:'Thorn Armor',uk:'Тернова броня',ru:'Терновая броня'},desc:{en:'Reflects {n}% of damage taken to enemies within 30.',uk:'Відбиває {n}% отриманої шкоди назад у радіусі 30.',ru:'Отражает {n}% полученного урона в радиусе 30.'}},
    {id:'knight.ram',cls:'knight',kind:'perk',tags:['retal','control'],max:5,n:[.4,.5,.6,.7,.8],unit:' s',
     name:{en:'Battering Ram',uk:'Таран',ru:'Таран'},desc:{en:'The Paladin’s dash and Leader Ability stun enemies for {n} s (2 s per-target cooldown).',uk:'Ривок і Здібність лідера Паладина оглушують ворогів на {n} с (КД на ціль 2 с).',ru:'Рывок и Способность лидера Паладина оглушают врагов на {n} с (КД на цель 2 с).'}},
    {id:'knight.wrath',cls:'knight',kind:'perk',tags:['retal'],max:5,n:[30,40,50,60,70],
     name:{en:'Righteous Wrath',uk:'Праведний гнів',ru:'Праведный гнев'},desc:{en:'When an ally within 200 falls, the knight gets +40% damage and +{n}% attack speed for 6 s and draws enemies to itself.',uk:'Коли союзник у радіусі 200 падає, лицар отримує +40% шкоди і +{n}% швидкості атаки на 6 с і провокує ворогів на себе.',ru:'Когда союзник в радиусе 200 падает, рыцарь получает +40% урона и +{n}% скорости атаки на 6 с и провоцирует врагов на себя.'}},
    {id:'knight.stance',cls:'knight',kind:'perk',tags:['shield'],max:5,n:[6,8,10,12,14],
     name:{en:'Defensive Stance',uk:'Захисна стійка',ru:'Защитная стойка'},desc:{en:'When the squad slows to 10% of cruise speed or less, every cat gets a shield of {n}% of the Paladin’s HP for 5 s. CD 50 s.',uk:'Коли швидкість загону падає до 10% від стандартної або нижче, увесь загін отримує щит у {n}% від ХП Паладина на 5 с. КД 50 с.',ru:'Когда скорость отряда падает до 10% от стандартной или ниже, весь отряд получает щит в {n}% от HP Паладина на 5 с. КД 50 с.'}},
    // ───────────── ЛИЦАР: щит і захист команди ─────────────
    {id:'knight.wall',cls:'knight',kind:'perk',tags:['shield'],max:4,n:[5,7,9,11],
     name:{en:'Shield Wall',uk:'Щитова стіна',ru:'Щитовая стена'},desc:{en:'Takes {n}% of all damage dealt to the squad.',uk:'Бере на себе {n}% шкоди загону.',ru:'Берёт на себя {n}% урона отряда.'}},
    {id:'knight.bulwark',cls:'knight',kind:'perk',tags:['shield'],max:5,n:[12,14,16,18,20],
     name:{en:'Battering Ram (shield)',uk:'Таран (щит)',ru:'Таран (щит)'},desc:{en:'Every 15 s gives every cat a shield of {n}% of its own HP for 7 s.',uk:'Раз на 15 с дає загону щит у {n}% від ХП кожного члена загону на 7 с.',ru:'Раз в 15 с даёт отряду щит в {n}% от HP каждого члена отряда на 7 с.'}},
    {id:'knight.aura',cls:'knight',kind:'perk',tags:['shield','control'],max:1,
     name:{en:'Aura of Protection',uk:'Аура захисту',ru:'Аура защиты'},desc:{en:'When the Paladin takes damage: a protective wave spreads to radius 83 for 3 s — enemies can’t come in, enemy projectiles are blocked. CD 40 s.',uk:'Коли Паладин отримує шкоду — захисна хвиля розходиться на радіус 83 на 3 с: не підпускає ворогів і блокує ворожі снаряди. Перезарядка 40 с.',ru:'Когда Паладин получает урон — защитная волна расходится на радиус 83 на 3 с: не подпускает врагов и блокирует вражеские снаряды. Перезарядка 40 с.'}},
    {id:'knight.hope',cls:'knight',kind:'perk',tags:['shield'],max:1,
     name:{en:'Hope',uk:'Надія',ru:'Надежда'},desc:{en:'When a squad member falls, all the Paladin’s buff and ability cooldowns reset. CD 40 s.',uk:'Коли хтось із загону падає, скидаються всі перезарядки бафів і здібностей Паладина. КД 40 с.',ru:'Когда кто-то из отряда падает, сбрасываются все перезарядки баффов и способностей Паладина. КД 40 с.'}},
    // ───────────── ЛИЦАР: відкус / кільце ─────────────
    {id:'knight.protect',cls:'knight',kind:'perk',tags:['bite','shield'],max:5,n:[10,20,30,40,50],
     name:{en:'I’ll Protect You!',uk:'Я захищу!',ru:'Я защищу!'},desc:{en:'In Deployment: when another deployed cat drops below 50% HP, the Paladin teleports to it and blocks the next hit for both. Both get +{n}% attack speed for 5 s.',uk:'У Deployment: коли в іншого члена загону в Deployment ХП падає нижче 50%, Паладин телепортується до нього й блокує наступну шкоду собі й цьому союзнику. Обидва отримують +{n}% швидкості атаки на 5 с.',ru:'В Deployment: когда у другого члена отряда в Deployment HP падает ниже 50%, Паладин телепортируется к нему и блокирует следующий урон себе и этому союзнику. Оба получают +{n}% скорости атаки на 5 с.'}},
    {id:'knight.heavy',cls:'knight',kind:'perk',tags:['control'],max:5,n:[.5,.6,.7,.8,1],unit:' s',
     name:{en:'Heavy Hand',uk:'Важка рука',ru:'Тяжёлая рука'},desc:{en:'Once per 6 s any Paladin ability stuns its target for {n} s.',uk:'Раз на 6 с будь-яка здібність Паладина оглушує ціль на {n} с.',ru:'Раз в 6 с любая способность Паладина оглушает цель на {n} с.'}},
    {id:'knight.shieldsword',cls:'knight',kind:'perk',tags:['shield','retal'],max:5,n:[100,120,140,160,180],
     name:{en:'Shield and Sword',uk:'Щит і меч',ru:'Щит и меч'},desc:{en:'Every squad shield gets “Shield and Sword”: when it disappears it explodes, dealing {n}% to enemies around. 30 s cooldown per cat.',uk:'Будь-який щит загону отримує «Щит і меч»: коли щит зникає, він вибухає й завдає {n}% ворогам навколо. КД 30 с на кожного члена загону.',ru:'Любой щит отряда получает «Щит и меч»: когда щит исчезает, он взрывается и наносит {n}% врагам вокруг. КД 30 с на каждого члена отряда.'}},
    {id:'knight.quake',cls:'knight',kind:'perk',tags:['control'],max:5,n:[20,30,40,50,60],
     name:{en:'Earthquake',uk:'Землетрус',ru:'Землетрясение'},desc:{en:'When an enemy gets stunned, a shockwave (r 30) spreads from it: {n}% of Attack.',uk:'Коли ворог отримує оглушення, від нього відходить ударна хвиля (радіус 30): {n}% від Атаки.',ru:'Когда враг получает оглушение, от него расходится ударная волна (радиус 30): {n}% от Атаки.'}},
    {id:'knight.holy',cls:'knight',kind:'perk',tags:['retal'],max:5,n:[30,40,50,60,70],
     name:{en:'Consecrated Weapon',uk:'Освячена зброя',ru:'Освящённое оружие'},desc:{en:'All Paladin damage +{n}%.',uk:'Уся шкода Паладина +{n}%.',ru:'Весь урон Паладина +{n}%.'}},
    // ───────────── САМУРАЙ: стилі АА ─────────────
    // Стандарт — «Стиль клану»: два косі удари з інтервалом 0.5 с, 80% кожен усім, кого торкнуться, +20% шансу криту (не картка).
    {id:'swordsman.style.precise',cls:'swordsman',kind:'style',style:'precise',tags:['bleed'],max:5,n:[100,110,120,130,140],k:[10,15,20,25,30],
     name:{en:'Precise Strike',uk:'Точний удар',ru:'Точный удар'},
     desc:{en:'AoE. One chopping strike along a line: {n}% to every enemy on it, {k}% chance to apply 1 Bleed stack.',
           uk:'АОЕ. Один рубаючий удар у площині: {n}% усім ворогам на лінії, з шансом {k}% накласти 1 стак Кровотечі.',
           ru:'АОЕ. Один рубящий удар в плоскости: {n}% всем врагам на линии, с шансом {k}% наложить 1 стак Кровотечения.'}},
    {id:'swordsman.style.wanderer',cls:'swordsman',kind:'style',style:'wanderer',tags:['crit'],max:5,n:[150,170,190,210,230],
     name:{en:'Wanderer’s Blade',uk:'Клинок мандрівника',ru:'Клинок странника'},
     desc:{en:'Always charging: 2.5 s of preparation, then the charge waits for an enemy in range and unleashes a flurry of fast strikes: {n}% each. 2 strikes, +1 per 10% attack speed.',
           uk:'Підготовка 2.5 с іде завжди; готовий удар чекає ворога в дальності й випускає кілька швидких атак: {n}% кожна. Атак 2, +1 за кожні 10% швидкості атаки.',
           ru:'Подготовка 2.5 с идёт всегда; готовый удар ждёт врага в дальности и выпускает несколько быстрых атак: {n}% каждая. Атак 2, +1 за каждые 10% скорости атаки.'}},
    {id:'swordsman.style.master',cls:'swordsman',kind:'style',style:'master',tags:['control'],max:5,n:[120,130,140,150,160],
     name:{en:'Sword Master',uk:'Майстер меча',ru:'Мастер меча'},
     desc:{en:'AoE. Attack range ×2: the attack becomes a cutting wave through enemies, {n}% and −30% speed for 1 s.',
           uk:'АОЕ. Дальність атаки ×2: атака стає ріжучою хвилею крізь ворогів, {n}% і −30% швидкості на 1 с.',
           ru:'АОЕ. Дальность атаки ×2: атака становится режущей волной сквозь врагов, {n}% и −30% скорости на 1 с.'}},
    // ───────────── САМУРАЙ: посилення і утиліти ─────────────
    {id:'swordsman.suki',cls:'swordsman',kind:'perk',tags:['crit','control'],max:5,n:[10,15,20,25,30],
     name:{en:'隙あり (Opening)',uk:'隙あり (Відкриття)',ru:'隙あり (Брешь)'},desc:{en:'Slowed enemies take +{n}% crit chance from the Samurai’s attacks.',uk:'Вороги під сповільненням отримують +{n}% шансу криту від атак Самурая.',ru:'Замедленные враги получают +{n}% шанса крита от атак Самурая.'}},
    {id:'swordsman.rampage',cls:'swordsman',kind:'perk',tags:['streak','crit'],max:5,n:[2,3,4,5,6],
     name:{en:'Rampage',uk:'Рампейдж',ru:'Рампейдж'},desc:{en:'5+ kills within 1.5 s give +33% crit chance for {n} s. Cooldown 12 s.',uk:'Вбивство 5+ цілей за 1.5 с дає +33% шансу криту на {n} с. Перезарядка 12 с.',ru:'Убийство 5+ целей за 1.5 с даёт +33% шанса крита на {n} с. Перезарядка 12 с.'}},
    {id:'swordsman.sharp',cls:'swordsman',kind:'perk',tags:['crit'],max:5,n:[20,25,30,35,40],
     name:{en:'Sharp Blade',uk:'Гостре лезо',ru:'Острое лезвие'},desc:{en:'Samurai crit chance +{n}%.',uk:'Шанс криту Самурая +{n}%.',ru:'Шанс крита Самурая +{n}%.'}},
    {id:'swordsman.mortal',cls:'swordsman',kind:'perk',tags:['bleed','crit'],max:5,n:[150,200,250,300,350],
     name:{en:'Mortal Cut',uk:'Смертельний поріз',ru:'Смертельный порез'},desc:{en:'A crit on an enemy with 5+ Bleed stacks removes them all and deals {n}% of Attack per 5 stacks removed.',uk:'Крит по ворогу з 5+ стаками Кровотечі знімає їх усі й завдає {n}% від Атаки за кожні 5 знятих стаків.',ru:'Крит по врагу с 5+ стаками Кровотечения снимает их все и наносит {n}% от Атаки за каждые 5 снятых стаков.'}},
    {id:'swordsman.sudden',cls:'swordsman',kind:'perk',tags:['crit'],max:5,n:[4,5,6,7,8],
     name:{en:'Sudden Death',uk:'Несподівана смерть',ru:'Внезапная смерть'},desc:{en:'Each non-crit attack gives +{n}% crit damage for 5 s (up to 5 stacks).',uk:'Кожна некритична атака дає +{n}% шкоди криту на 5 с (до 5 стаків).',ru:'Каждая некритическая атака даёт +{n}% урона крита на 5 с (до 5 стаков).'}},
    {id:'swordsman.iai',cls:'swordsman',kind:'perk',tags:['control'],max:5,n:[50,70,90,110,130],
     name:{en:'Iai',uk:'Іай',ru:'Иай'},desc:{en:'The first attack on a target deals +{n}% damage and stuns it for 1 s.',uk:'Перша атака по цілі завдає додатково {n}% шкоди й оглушує її на 1 с.',ru:'Первая атака по цели наносит дополнительно {n}% урона и оглушает её на 1 с.'}},
    // ───────────── САМУРАЙ: автокасти й атаки ─────────────
    {id:'swordsman.yokogiri',cls:'swordsman',kind:'perk',tags:['cast','crit'],max:5,n:[100,150,200,250,300],
     name:{en:'Yokogiri',uk:'Йокогірі',ru:'Ёкогири'},desc:{en:'Every 40 s a sweeping strike around the Samurai: {n}%. Each crit (at most once per 0.9 s) cuts its cooldown by 1 s.',uk:'Раз на 40 с удар навколо себе: {n}%. Кожен крит (не частіше разу на 0.9 с) зменшує перезарядку на 1 с.',ru:'Раз в 40 с удар вокруг себя: {n}%. Каждый крит (не чаще раза в 0.9 с) уменьшает перезарядку на 1 с.'}},
    {id:'swordsman.focus',cls:'swordsman',kind:'perk',tags:['cast'],max:5,n:[60,70,80,90,100],
     name:{en:'Concentration',uk:'Концентрація',ru:'Концентрация'},desc:{en:'Every second the Samurai deals no damage gives 1 Concentration stack (max 5): +{n}% per stack to the next damage it deals (AA, autocast, any strike).',uk:'Кожна секунда без шкоди дає 1 стак Концентрації (макс. 5): кожен стак +{n}% до наступної шкоди Самурая (АА, автокаст, будь-який удар).',ru:'Каждая секунда без урона даёт 1 стак Концентрации (макс. 5): каждый стак +{n}% к следующему урону Самурая (АА, автокаст, любой удар).'}},
    {id:'swordsman.hold',cls:'swordsman',kind:'perk',tags:['bite','control'],max:5,notLeader:true,n:[100,120,140,160,180],
     name:{en:'I’ll Hold Them',uk:'Я їх затримаю',ru:'Я их задержу'},desc:{en:'When the Samurai drops below 50% HP it leaves the squad, knocks every enemy around back a little and deals {n}%.',uk:'Коли ХП Самурая падає нижче 50%, він сам виходить із загону, відкидає всіх ворогів навколо на невелику відстань і завдає {n}%.',ru:'Когда HP Самурая падает ниже 50%, он сам выходит из отряда, отбрасывает всех врагов вокруг на небольшое расстояние и наносит {n}%.'}},
    {id:'swordsman.lightning',cls:'swordsman',kind:'perk',tags:['crit'],max:5,n:[200,220,240,260,280],
     name:{en:'Lightning Strike',uk:'Блискавичний удар',ru:'Молниеносный удар'},desc:{en:'3 crits within 2 s: the Samurai turns into lightning and dashes to the farthest enemy within 150, {n}% to every enemy on the path. From the squad it returns after 1 s.',uk:'3 крити за 2 с: Самурай стає блискавкою й летить до найдальшого ворога в радіусі 150, {n}% усім на шляху. Із загону — повертається назад через 1 с.',ru:'3 крита за 2 с: Самурай становится молнией и летит к самому дальнему врагу в радиусе 150, {n}% всем на пути. Из отряда — возвращается через 1 с.'}},
    {id:'swordsman.aftertaste',cls:'swordsman',kind:'perk',tags:['streak'],max:5,n:[50,75,100,125,150],
     name:{en:'Aftertaste',uk:'Післясмак',ru:'Послевкусие'},desc:{en:'A kill gives the next AA within 3 s +{n}% range. Cooldown 5 s.',uk:'Вбивство дає наступній АА протягом 3 с +{n}% дальності. Перезарядка 5 с.',ru:'Убийство даёт следующей АА в течение 3 с +{n}% дальности. Перезарядка 5 с.'}},
    // ───────────── САМУРАЙ: синергії ─────────────
    {id:'swordsman.wind',cls:'swordsman',kind:'perk',tags:['speed'],max:5,n:[100,110,120,130,140],
     name:{en:'Like the Wind',uk:'Наче вітер',ru:'Словно ветер'},desc:{en:'When the squad dashes through enemies, the Samurai deals {n}% to every enemy the squad passes, and gets +30% attack speed for 5 s.',uk:'Коли загін робить ривок крізь ворогів, Самурай завдає {n}% усім ворогам, повз яких проходить загін, і отримує +30% швидкості атаки на 5 с.',ru:'Когда отряд делает рывок сквозь врагов, Самурай наносит {n}% всем врагам, мимо которых проходит отряд, и получает +30% скорости атаки на 5 с.'}},
    {id:'swordsman.territory',cls:'swordsman',kind:'perk',tags:['bite'],max:5,n:[160,170,180,190,200],r:[50,60,70,80,90],
     name:{en:'Domain Expansion',uk:'Розширення території',ru:'Расширение территории'},desc:{en:'With no ally within 30, an invisible field (r {r}) surrounds the Samurai: enemies crossing into it take {n}% of Attack.',uk:'Коли поруч (30) нема союзників, навколо Самурая невидиме поле (радіус {r}): вороги, що в нього заходять, отримують {n}% від Атаки.',ru:'Когда рядом (30) нет союзников, вокруг Самурая невидимое поле (радиус {r}): враги, что в него заходят, получают {n}% от Атаки.'}},
    {id:'swordsman.ready',cls:'swordsman',kind:'perk',tags:['crit'],max:5,n:[10,15,20,25,30],unit:'',
     name:{en:'Readiness',uk:'Готовність',ru:'Готовность'},desc:{en:'At 90%+ HP the Samurai gets +{n} Attack.',uk:'Коли в Самурая 90%+ ХП — +{n} одиниць Атаки.',ru:'Когда у Самурая 90%+ HP — +{n} единиц Атаки.'}},
    {id:'swordsman.laststand',cls:'swordsman',kind:'perk',tags:['bite'],max:5,n:[80,100,120,140,160],
     name:{en:'Last Battle',uk:'Останній бій',ru:'Последний бой'},desc:{en:'When the Samurai drops below 5% HP: 2 s of immortality and +{n}% damage for 2 s. Once per 60 s.',uk:'Коли ХП Самурая падає нижче 5%: 2 с безсмертя і +{n}% шкоди на 2 с. Раз на 60 с.',ru:'Когда HP Самурая падает ниже 5%: 2 с бессмертия и +{n}% урона на 2 с. Раз в 60 с.'}},
    {id:'swordsman.meditate',cls:'swordsman',kind:'perk',tags:['bite','cast'],max:5,n:[2,3,4,5,6],
     name:{en:'Meditation',uk:'Медитація',ru:'Медитация'},desc:{en:'Out of the squad and neither dealing nor taking damage, the Samurai meditates: heals {n}% HP per second and gains 1 Concentration stack every 2 s. Concentration max becomes 8.',uk:'Поза загоном, коли не отримує й не завдає шкоди, Самурай медитує: відновлює {n}% ХП щосекунди і 1 стак Концентрації кожні 2 с. Максимум Концентрації — 8.',ru:'Вне отряда, когда не получает и не наносит урон, Самурай медитирует: восстанавливает {n}% HP в секунду и 1 стак Концентрации каждые 2 с. Максимум Концентрации — 8.'}},
    // ───────────── РОЗБІЙНИЦЯ: стилі АА ─────────────
    // Стандарт — «Парні кинджали»: два швидкі лінійні удари по 60% Атаки, другий +25% шансу криту (не картка).
    {id:'rogue.style.wedge',cls:'rogue',kind:'style',style:'wedge',tags:['control','speed'],max:5,n:[65,75,85,95,105],
     name:{en:'Wedge',uk:'Клин',ru:'Клин'},
     desc:{en:'AoE. Three strikes in a wedge ahead, 0.3 s apart, then a 1.6 s pause: {n}% each, −30% speed for 1.5 s. The style gives +20% attack speed; attack speed shortens only the gaps, and every 10% of it gives the third strike +5% damage.',
           uk:'АОЕ. Три удари клином перед собою з інтервалом 0.3 с, потім пауза 1.6 с: {n}% кожен, −30% швидкості на 1.5 с. Стиль дає +20% швидкості атаки; ША скорочує лише інтервали, а кожні 10% ША дають +5% шкоди третьому удару.',
           ru:'АОЕ. Три удара клином перед собой с интервалом 0.3 с, затем пауза 1.6 с: {n}% каждый, −30% скорости на 1.5 с. Стиль даёт +20% скорости атаки; СА сокращает только интервалы, а каждые 10% СА дают +5% урона третьему удару.'}},
    {id:'rogue.style.needles',cls:'rogue',kind:'style',style:'needles',tags:['crit'],max:5,n:[90,90,90,90,90],k:[1,2,3,4,5],
     name:{en:'Needles',uk:'Голки',ru:'Иглы'},
     desc:{en:'AoE, projectile. A ranged attack: a needle that pierces several enemies, {n}% each. Pierces: {k}. Leaves a Cut: after 3 s deals 10 damage; any damage to the target sets it off at once ×5. One Cut per target.',
           uk:'АОЕ, снаряд. Дальня атака: голка пробиває кілька ворогів, {n}% кожному. Пробиттів: {k}. Лишає Надріз: через 3 с завдає 10 шкоди; будь-яка шкода по цілі підриває його одразу з множником ×5. На цілі — лише один Надріз.',
           ru:'АОЕ, снаряд. Дальняя атака: игла пробивает нескольких врагов, {n}% каждому. Пробитий: {k}. Оставляет Надрез: через 3 с наносит 10 урона; любой урон по цели взрывает его сразу с множителем ×5. На цели — только один Надрез.'}},
    {id:'rogue.style.venom',cls:'rogue',kind:'style',style:'venom',tags:['poison'],max:5,n:[75,85,100,125,150],k:[44,55,66,77,88],
     name:{en:'Deadly Poison',uk:'Смертельна отрута',ru:'Смертельный яд'},
     desc:{en:'AoE. A wide strike: {n}% of Attack; {k}% chance to apply 1 Poison stack to each target hit.',
           uk:'АОЕ. Широкий удар: {n}% від Атаки; з шансом {k}% накладає 1 стак Отрути на кожну вражену ціль.',
           ru:'АОЕ. Широкий удар: {n}% от Атаки; с шансом {k}% накладывает 1 стак Яда на каждую поражённую цель.'}},
    // ───────────── РОЗБІЙНИЦЯ: звичайні бафи ─────────────
    {id:'rogue.dope',cls:'rogue',kind:'perk',tags:['poison','control'],max:5,n:[60,70,80,90,100],k:[10,14,18,22,28],
     name:{en:'Datura',uk:'Дурман',ru:'Дурман'},desc:{en:'The first hit on a target poisons it with a {n}% chance. A poisoned enemy stuns itself for 1 s when it attacks, with a {k}% chance.',uk:'Перший удар по цілі отруює з шансом {n}%. Атака отруєного з шансом {k}% оглушує його самого на 1 с.',ru:'Первый удар по цели отравляет с шансом {n}%. Атака отравленного с шансом {k}% оглушает его самого на 1 с.'}},
    {id:'rogue.vial',cls:'rogue',kind:'perk',tags:['poison'],max:5,n:[15,20,25,30,35],
     name:{en:'Vial',uk:'Склянка',ru:'Склянка'},desc:{en:'A poisoned enemy leaves a vial when it dies, with a {n}% chance. The squad walking over it cuts its cooldowns by 12%.',uk:'Отруєний ворог при смерті з шансом {n}% лишає склянку. Загін, що пройшов по ній, скорочує свої перезарядки на 12%.',ru:'Отравленный враг при смерти с шансом {n}% оставляет склянку. Отряд, прошедший по ней, сокращает свои перезарядки на 12%.'}},
    {id:'rogue.allergy',cls:'rogue',kind:'perk',tags:['crit','poison'],max:5,n:[10,15,20,25,30],
     name:{en:'Allergy',uk:'Алергія',ru:'Аллергия'},desc:{en:'+{n}% crit chance against enemies with 2+ debuffs.',uk:'+{n}% шансу криту по ворогах із 2+ дебафами.',ru:'+{n}% шанса крита по врагам с 2+ дебаффами.'}},
    {id:'rogue.weak',cls:'rogue',kind:'perk',tags:['poison'],max:5,n:[12,16,20,24,30],
     name:{en:'Weak Spot Expert',uk:'Знавець слабкостей',ru:'Знаток слабостей'},desc:{en:'+{n}% damage per debuff type on the target, up to 3.',uk:'+{n}% шкоди за кожен тип дебафу на цілі, максимум 3.',ru:'+{n}% урона за каждый тип дебаффа на цели, максимум 3.'}},
    {id:'rogue.execute',cls:'rogue',kind:'perk',tags:['crit'],max:5,n:[10,12,15,17,20],k:[5,5,6,7,8],
     name:{en:'Executioner',uk:'Кат',ru:'Палач'},desc:{en:'A crit finishes off an enemy below {n}% HP (bosses: {k}%).',uk:'Крит добиває ворога, у якого ХП нижче {n}% (боси: {k}%).',ru:'Крит добивает врага, у которого HP ниже {n}% (боссы: {k}%).'}},
    // ───────────── РОЗБІЙНИЦЯ: автокасти й атаки ─────────────
    {id:'rogue.hunt',cls:'rogue',kind:'perk',tags:['cast','crit'],max:5,n:[3,3,4,4,5],k:[150,170,190,215,250],r:[40,30,20,10,0],
     name:{en:'Night Hunt',uk:'Нічне полювання',ru:'Ночная охота'},desc:{en:'In Deployment, every 10 s the Rogue goes into the Shadow for 5 s and makes up to {n} jumps within 200. Each jump performs her current AA with all its effects at {k}% damage. Hitting the same target again: −{r}%.',uk:'У Deployment раз на 10 с Розбійниця йде в Тінь на 5 с і робить до {n} стрибків у радіусі 200. Кожен стрибок виконує її поточну АА з усіма ефектами на {k}% шкоди. Повторна атака по тій самій цілі: −{r}%.',ru:'В Deployment раз в 10 с Разбойница уходит в Тень на 5 с и делает до {n} прыжков в радиусе 200. Каждый прыжок выполняет её текущую АА со всеми эффектами на {k}% урона. Повторная атака по той же цели: −{r}%.'}},
    {id:'rogue.double',cls:'rogue',kind:'perk',tags:['cast','pos'],max:5,n:[6,7,8,9,10],k:[40,50,60,70,85],
     name:{en:'Double',uk:'Двійник',ru:'Двойник'},desc:{en:'When the Rogue goes into Deployment, a shadow with {k}% of her Attack stays in her place in the squad for {n} s. Instead of AA: Sickle — every 2 s flies out in an arc and returns; Thread — every 5 s stretches a blade to the Rogue and cuts everything between them. The double can be deployed too.',uk:'Коли Розбійниця йде в Deployment, на її місці в загоні на {n} с лишається тінь із {k}% її Атаки. Замість АА: Серп — раз на 2 с летить дугою вбік і повертається; Нитка — раз на 5 с натягує лезо до Розбійниці й ріже все між ними. Двійника теж можна Deploy-нути.',ru:'Когда Разбойница уходит в Deployment, на её месте в отряде на {n} с остаётся тень с {k}% её Атаки. Вместо АА: Серп — раз в 2 с летит дугой вбок и возвращается; Нить — раз в 5 с натягивает лезвие к Разбойнице и режет всё между ними. Двойника тоже можно Deploy-нуть.'}},
    {id:'rogue.fan',cls:'rogue',kind:'perk',tags:['cast'],max:5,n:[90,110,150,190,250],k:[11,10,9,8,7],
     name:{en:'Fan of Knives',uk:'Віяло ножів',ru:'Веер ножей'},desc:{en:'Every {k} s throws 10 knives in a circle, {n}% each. Knives carry on-hit effects.',uk:'Раз на {k} с кидає 10 ножів колом від себе, {n}% кожен. Ножі мають он-хіт ефекти.',ru:'Раз в {k} с бросает 10 ножей кругом от себя, {n}% каждый. Ножи имеют он-хит эффекты.'}},
    {id:'rogue.pickpocket',cls:'rogue',kind:'perk',tags:['crit','streak'],max:5,n:[3,4,5,6,7],
     name:{en:'Pickpocket',uk:'Кишеньковий злодій',ru:'Карманник'},desc:{en:'A crit kill on a target with a debuff gives gold with a {n}% chance.',uk:'Вбивство критом по цілі з дебафом з шансом {n}% дає золото.',ru:'Убийство критом по цели с дебаффом с шансом {n}% даёт золото.'}},
    {id:'rogue.agility',cls:'rogue',kind:'perk',tags:['crit','speed'],max:5,n:[15,20,30,40,50],k:[5,10,15,20,25],r:[10,15,20,30,40],
     name:{en:'Agility',uk:'Спритність',ru:'Ловкость'},desc:{en:'+{n}% crit damage, +{k} Attack and +{r}% attack speed.',uk:'+{n}% шкоди криту, +{k} Атаки і +{r}% швидкості атаки.',ru:'+{n}% урона крита, +{k} Атаки и +{r}% скорости атаки.'}},
    // ───────────── РОЗБІЙНИЦЯ: бомби ─────────────
    {id:'rogue.bomb',cls:'rogue',kind:'perk',tags:['bomb','cast'],max:5,n:[12,10,8,6,4],k:[200,250,275,300,400],
     name:{en:'Bomb',uk:'Бомба',ru:'Бомба'},desc:{en:'Every {n} s the Rogue throws a Bomb up to 100 away. It lies for 2.5 s, then explodes for {k}% of Attack. Hitting the Bomb again sets it off early. Unlocks Explosive Arsenal.',uk:'Раз на {n} с Розбійниця кидає Бомбу на відстань до 100. Бомба лежить 2.5 с, потім вибухає: {k}% від Атаки. Повторний удар по Бомбі підриває її передчасно. Відкриває «Вибуховий арсенал».',ru:'Раз в {n} с Разбойница бросает Бомбу на расстояние до 100. Бомба лежит 2.5 с, затем взрывается: {k}% от Атаки. Повторный удар по Бомбе взрывает её досрочно. Открывает «Взрывной арсенал».'}},
    {id:'rogue.arsenal.poison',cls:'rogue',kind:'perk',tags:['bomb','poison'],max:1,requires:'rogue.bomb',group:'arsenal',
     name:{en:'Explosive Arsenal: Poison Bombs',uk:'Вибуховий арсенал: отруйні бомби',ru:'Взрывной арсенал: ядовитые бомбы'},desc:{en:'Bombs apply 2 Poison stacks. Only one Arsenal type per run.',uk:'Бомби накладають 2 стаки Отрути. Тип арсеналу — один на забіг.',ru:'Бомбы накладывают 2 стака Яда. Тип арсенала — один на забег.'}},
    {id:'rogue.arsenal.frag',cls:'rogue',kind:'perk',tags:['bomb','control'],max:1,requires:'rogue.bomb',group:'arsenal',
     name:{en:'Explosive Arsenal: Frag Bombs',uk:'Вибуховий арсенал: фугасні бомби',ru:'Взрывной арсенал: фугасные бомбы'},desc:{en:'Bombs stun for 1.3 s. Only one Arsenal type per run.',uk:'Бомби оглушують на 1.3 с. Тип арсеналу — один на забіг.',ru:'Бомбы оглушают на 1.3 с. Тип арсенала — один на забег.'}},
    {id:'rogue.arsenal.napalm',cls:'rogue',kind:'perk',tags:['bomb','burn'],max:1,requires:'rogue.bomb',group:'arsenal',
     name:{en:'Explosive Arsenal: Napalm',uk:'Вибуховий арсенал: напалм',ru:'Взрывной арсенал: напалм'},desc:{en:'Bombs apply Burn. Only one Arsenal type per run.',uk:'Бомби накладають Горіння. Тип арсеналу — один на забіг.',ru:'Бомбы накладывают Горение. Тип арсенала — один на забег.'}},
    {id:'rogue.surprise',cls:'rogue',kind:'perk',tags:['bomb','streak'],max:5,n:[8,9,10,11,12],
     name:{en:'Surprise',uk:'Сюрприз',ru:'Сюрприз'},desc:{en:'An enemy killed by the Rogue leaves a Bomb in its place with a {n}% chance. Cooldown 8 s.',uk:'Ворог, вбитий Розбійницею, з шансом {n}% лишає на своєму місці Бомбу. Перезарядка 8 с.',ru:'Враг, убитый Разбойницей, с шансом {n}% оставляет на своём месте Бомбу. Перезарядка 8 с.'}},
    {id:'rogue.swap',cls:'rogue',kind:'perk',tags:['pos','speed'],max:5,n:[3,4,5,6,7],
     name:{en:'Switcheroo',uk:'Підміна',ru:'Подмена'},desc:{en:'Once per 8 s, using a movement ability (dash, Reaction, invisibility) spawns a Double nearby (within 100) for {n} s.',uk:'Раз на 8 с використання здібності руху (ривок, Реакція, інвіз) створює поблизу (радіус 100) Двійника на {n} с.',ru:'Раз в 8 с использование способности движения (рывок, Реакция, инвиз) создаёт рядом (радиус 100) Двойника на {n} с.'}},
    // ───────────── ЖРИЦЯ: стилі АА ─────────────
    // Стандарт — «Лікувальний дотик»: лікування 50% Атаки (не картка). Стиль — раз за забіг; та сама картка = ранг 1→5.
    {id:'priest.style.censer',cls:'priest',kind:'style',style:'censer',tags:['light','cast'],max:5,n:[1,2,3,4,5],k:[50,60,70,80,90],
     name:{en:'Censer Swing',uk:'Взмах кадилом',ru:'Взмах кадилом'},
     desc:{en:'AoE, DoT. Swings the censer and spreads smoke on an enemy (or a wounded ally): for {n} s, every 0.75 s it deals {k}% Attack to enemies and heals allies inside for half of that.',
           uk:'АОЕ, DOT. Взмахує кадилом і розпилює дим на ворога (або на пораненого союзника): {n} с, кожні 0.75 с — {k}% Атаки ворогам і лікування на половину цього союзникам у диму.',
           ru:'АОЕ, DOT. Взмахивает кадилом и распыляет дым на врага (или на раненого союзника): {n} с, каждые 0.75 с — {k}% Атаки врагам и лечение на половину этого союзникам в дыму.'}},
    {id:'priest.style.sacrifice',cls:'priest',kind:'style',style:'sacrifice',tags:['light'],max:5,n:[5,7,9,12,15],
     name:{en:'Sacrifice',uk:'Жертва',ru:'Жертва'},
     desc:{en:'Strikes an enemy at the cost of her own health: 100% Attack + {n}% of her max HP, which she pays (never below 1 HP; without enough HP — no bonus).',
           uk:'Атакує ворога, жертвуючи своїм здоров’ям: 100% Атаки + {n}% її макс. ХП, які вона й платить (ХП не нижче 1; не вистачає — без бонусу).',
           ru:'Атакует врага, жертвуя своим здоровьем: 100% Атаки + {n}% её макс. HP, которые она и платит (HP не ниже 1; не хватает — без бонуса).'}},
    {id:'priest.style.blind',cls:'priest',kind:'style',style:'blind',tags:['light','control'],max:5,n:[80,90,100,110,120],k:[.3,.4,.5,.6,.7],
     name:{en:'Blinding Light',uk:'Засліплення',ru:'Ослепление'},
     desc:{en:'AoE. After 0.5 s a small flash of light bursts at the target: {n}% Attack and a {k} s stun (each enemy at most once per 3 s).',
           uk:'АОЕ. Через 0.5 с на місці цілі — маленький спалах світла: {n}% Атаки й оглушення на {k} с (кожен ворог — не частіше раз на 3 с).',
           ru:'АОЕ. Через 0.5 с на месте цели — маленькая вспышка света: {n}% Атаки и оглушение на {k} с (каждый враг — не чаще раза в 3 с).'}},
    // ───────────── ЖРИЦЯ: бафи ─────────────
    {id:'priest.power',cls:'priest',kind:'perk',tags:['light','cast'],max:5,n:[300,275,250,225,200],
     name:{en:'Power of Light',uk:'Сила світла',ru:'Сила света'},
     desc:{en:'Her healing fills a meter ({n} HP). When it is full, the next cast releases a beam of light through enemies: 500% Attack.',
           uk:'Відновлене нею ХП заповнює метр ({n} ХП). Коли він повний, наступний каст випускає промінь світла крізь ворогів: 500% Атаки.',
           ru:'Восстановленное ею HP заполняет метр ({n} HP). Когда он полон, следующий каст выпускает луч света сквозь врагов: 500% Атаки.'}},
    {id:'priest.paths',cls:'priest',kind:'perk',tags:['light','cast','control'],max:5,n:[11,10,9,8,7],k:[10,15,20,25,30],
     name:{en:'Paths of Light',uk:'Шляхи світла',ru:'Пути света'},
     desc:{en:'Every {n} s summons a vortex 100–300 away (in the densest group): for 2 s it slows enemies and pulls them to its centre (radius {k}).',
           uk:'Раз на {n} с викликає вир на відстані 100–300 (у найщільнішій купі): 2 с уповільнює ворогів і стягує їх до центру (радіус {k}).',
           ru:'Раз в {n} с вызывает вихрь на расстоянии 100–300 (в самой плотной группе): 2 с замедляет врагов и стягивает их к центру (радиус {k}).'}},
    {id:'priest.back',cls:'priest',kind:'perk',tags:['light','control','bite'],max:5,n:[.6,.8,1.1,1.3,1.5],
     name:{en:'“Back!”',uk:'«Назад!»',ru:'«Назад!»'},
     desc:{en:'On arriving at her Deployment spot she strikes the ground with her staff: a flash knocks enemies back, stuns them for {n} s and marks them as Villain.',
           uk:'Коли приходить на місце Deployment, б’є посохом у землю: спалах світла відкидає ворогів, оглушає на {n} с і накладає Злодій.',
           ru:'Придя на место Deployment, бьёт посохом в землю: вспышка света отбрасывает врагов, оглушает на {n} с и накладывает Злодея.'}},
    {id:'priest.rescue',cls:'priest',kind:'perk',tags:['light','shield','bite'],max:5,n:[180,160,140,120,100],
     name:{en:'Divine Rescue',uk:'Божественний порятунок',ru:'Божественное спасение'},
     desc:{en:'When a squad member would fall in Deployment, it is healed to 10% HP and returns to the leader instead. Cooldown {n} s per cat.',
           uk:'Коли член загону падає під час Deployment, він отримує лікування на 10% ХП і сам повертається до лідера. КД — {n} с на кожного кота.',
           ru:'Когда член отряда падает во время Deployment, он получает лечение на 10% HP и сам возвращается к лидеру. КД — {n} с на каждого кота.'}},
    {id:'priest.dire',cls:'priest',kind:'perk',tags:['light','cast'],max:5,n:[100,120,140,160,180],
     name:{en:'Dire Straits',uk:'Скрутне становище',ru:'Трудное положение'},
     desc:{en:'When her HP drops below 50%, she sends one wave of light per squad member below 50% HP; waves pass through enemies for {n}% Attack. Cooldown 30 s.',
           uk:'Коли ХП жриці нижче 50%, запускає від себе по хвилі світла за кожного члена загону з ХП нижче 50%; хвилі проходять крізь ворогів: {n}% Атаки. КД 30 с.',
           ru:'Когда HP жрицы ниже 50%, выпускает по волне света за каждого члена отряда с HP ниже 50%; волны проходят сквозь врагов: {n}% Атаки. КД 30 с.'}},
    {id:'priest.retribution',cls:'priest',kind:'perk',tags:['light','cast'],max:5,n:[15,14,13,12,10],k:[250,300,450,500,550],
     name:{en:'Retribution',uk:'Відплата',ru:'Возмездие'},
     desc:{en:'Every {n} s a thick beam of light falls from the sky on the enemy with the highest max HP: {k}% Attack in radius 40.',
           uk:'Раз на {n} с з неба падає товстий промінь світла у ворога з найбільшим макс. ХП: {k}% Атаки в радіусі 40.',
           ru:'Раз в {n} с с неба падает толстый луч света во врага с наибольшим макс. HP: {k}% Атаки в радиусе 40.'}},
    {id:'priest.eradicate',cls:'priest',kind:'perk',tags:['light','control'],max:6,n:[6,5,4,3,2,1],
     name:{en:'Eradicate Evil',uk:'Викорінення зла',ru:'Искоренение зла'},
     desc:{en:'Once per {n} s, her AA or buff damage marks the enemy as Villain.',
           uk:'Раз на {n} с шкода від її АА або бафа накладає на ворога Злодій.',
           ru:'Раз в {n} с урон от её АА или баффа накладывает на врага Злодея.'}},
    {id:'priest.blessed',cls:'priest',kind:'perk',tags:['light','cast'],max:5,n:[5,6,7,8,10],
     name:{en:'Blessed Ground',uk:'Благословенна земля',ru:'Благословенная земля'},
     desc:{en:'Every 12 s a lit circle (radius 40) appears somewhere within 500 for 10 s: allies in it heal {n} HP per second and get +15 Attack.',
           uk:'Раз на 12 с десь у радіусі 500 на 10 с з’являється освітлена земля (радіус 40): союзники в ній лікуються на {n} ХП за секунду й мають +15 Атаки.',
           ru:'Раз в 12 с где-то в радиусе 500 на 10 с появляется освещённая земля (радиус 40): союзники в ней лечатся на {n} HP в секунду и получают +15 Атаки.'}},
    // Артефактів у грі поки немає: картка готова, але не видається (disabled) — увімкнути разом з артефактами.
    {id:'priest.charm',cls:'priest',kind:'perk',tags:['light'],max:5,n:[40,50,60,70,80],disabled:true,
     name:{en:'Enchantment',uk:'Зачарування',ru:'Зачарование'},
     desc:{en:'Healing and damage from the squad’s artifacts +{n}%.',uk:'Лікування й шкода від артефактів загону +{n}%.',ru:'Лечение и урон от артефактов отряда +{n}%.'}},
    {id:'priest.inspire',cls:'priest',kind:'perk',tags:['light'],max:5,n:[5,7,9,10,12],
     name:{en:'Inspiration',uk:'Надхнення',ru:'Вдохновение'},
     desc:{en:'Every squad member gets +{n} Attack.',uk:'Атака кожного члена загону +{n}.',ru:'Атака каждого члена отряда +{n}.'}},
    {id:'priest.relief',cls:'priest',kind:'perk',tags:['light','cast'],max:5,n:[12,11,10,9,8],k:[11,15,21,27,33],
     name:{en:'Relief',uk:'Полегшення',ru:'Облегчение'},
     desc:{en:'Once per {n} s her healing cuts the target’s skill cooldowns by {k}% (for the leader — also F).',
           uk:'Раз на {n} с її лікування зменшує перезарядку навичок цілі на {k}% (у лідера — і F).',
           ru:'Раз в {n} с её лечение уменьшает перезарядку навыков цели на {k}% (у лидера — и F).'}},
    // ───────────── Інші класи: поки одна картка ─────────────
    {id:'generic.damage',cls:'*',kind:'perk',tags:[],max:5,n:[5,10,15,20,25],
     name:{en:'Sharpened Claws',uk:'Нагострені кігті',ru:'Заточенные когти'},desc:{en:'Damage +{n}%.',uk:'Шкода +{n}%.',ru:'Урон +{n}%.'}}
];
var PERK_BY_ID = Object.freeze(Object.fromEntries(PERK_DEFS.map(d=>[d.id,d])));
// Класи з повним пулом карток. Решта отримує лише generic.*.
var PERK_FULL_CLASSES = new Set(['mage','knight','swordsman','rogue','priest']);
// Стандартна АА класу (не картка): маг — вогняна куля, лицар — булава («Армійська звичка»).
var PERK_DEFAULT_STYLE = Object.freeze({mage:'fireball',knight:'mace',swordsman:'clan',rogue:'pair',priest:'touch'});
// Ранг обраного стилю (стилі з рангами — маг).
function perkStyleRank(u){const s=u?.perk?.style;if(!s)return 0;const d=PERK_DEFS.find(d=>d.kind==='style'&&d.cls===u.classId&&d.style===s);return d?perkRank(u,d.id):0;}
function perkLang(){return GAME_LANGUAGE==='uk'?'uk':GAME_LANGUAGE==='ru'||GAME_LANGUAGE==='be'?'ru':'en';}
function perkText(t){if(!t)return '';const l=perkLang();return t[l]??t.en;}
function perkRank(u,id){return u?.perk?.ranks?.[id]??0;}
// Значення n для поточного рангу (або для заданого).
function perkN(u,id,rank=perkRank(u,id),field='n'){const d=PERK_BY_ID[id];if(!d||rank<=0)return 0;const list=d[field];return list?list[Math.min(rank,list.length)-1]:1;}
function perkStyle(u){return u?.perk?.style??PERK_DEFAULT_STYLE[u?.classId]??null;}
// Скільки рангів посилень має поточний стиль (для «ранґів» самого стилю).
function perkStyleRanks(u){const s=perkStyle(u);let n=0;for(const [id,r] of Object.entries(u?.perk?.ranks??{})){const d=PERK_BY_ID[id];if(d?.kind==='aa'&&d.style===s)n+=r;}return n;}
function perkHas(u,id){return perkRank(u,id)>0;}
// Опис картки для заданого рангу: «{n}» → значення рангу (поточне → наступне).
function perkDescribe(def,rank){
    const fmt=(field)=>{const list=def[field];if(!list)return '';const v=list[Math.min(rank,list.length)-1];return String(v)+(field==='n'&&def.unit===undefined?'':'');};
    let s=perkText(def.desc).replace(/\{n\}/g,fmt('n')).replace(/\{r\}/g,fmt('r')).replace(/\{k\}/g,fmt('k'));
    return s;
}
