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
    cast:{icon:'✨',en:'Autocast',uk:'Автокаст',ru:'Автокаст'}
});
// Каркас: рівні, ваги видачі, вартість рівня, сейф-зони.
var PERK_RULES = Object.freeze({
    keyLevels:[4,8], offerSize:3,
    styleWeight:.35, stylePity:.35,      // база ваги картки стилю + приріст за кожну видачу без неї
    tagWeight:.6,                        // +60% ваги за кожен спільний тег із уже взятими
    levelCost:30, levelGrowth:1.5,      // ціна рівня кота: 30 × 1.5^(рівень−1)
    capBase:100, capPerLevel:10,         // місткість шкали EXP: 100 + 10 за кожен куплений рівень …
    capOverCost:1.1,                     // … але не менше 110% найдорожчого наступного рівня в загоні
    safeRerolls:2, safeBanishes:1        // безкоштовно за кожен візит у сейф-зону
});
// Числа вогню мага (стилі АА, горіння, автокасти). Відсотки карток — у PERK_DEFS (n/k/r), тут — решта.
var MAGE_FIRE = Object.freeze({
    // Горіння — дебаф DOT: 1% макс. ХП ворога кожні 0.5 с, 3 с. Посилене (ритуал): 2% і −30% швидкості на 3 с.
    burn:{tick:.5, duration:3, pct:.01, strongPct:.02, strongSlow:.3},
    pillar:{range:2000, damage:.40, radius:12, telegraph:.3},
    flame:{trigger:30, range:100, halfAngle:.42, damage:.30, tick:.5, energy:6, regen:1.5},   // regen — секунд на 1 позначку в спокої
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
    {id:'mage.style.flame',cls:'mage',kind:'style',style:'flame',tags:['burn','pos'],max:5,n:[1,2,3,4,5],
     name:{en:'Flamethrower',uk:'Вогнемет (Задув)',ru:'Огнемёт (Задув)'},
     desc:{en:'AoE. A fire jet in a widening cone ahead (starts when an enemy is within 30, jet range 100): 30% Attack every 0.5 s for up to {n} s. A new burst at most every 1.5 s (attack speed buffs don’t apply). Uses energy: 6 marks, −1 per second of fire, refills while idle.',
           uk:'АОЕ. Напір вогню в конусі перед собою (вмикається, коли ворог ближче 30, дальність струї 100): 30% Атаки кожні 0.5 с, до {n} с. Швидкість атаки стала — нова серія не частіше ніж раз на 1.5 с. Шкала енергії: 6 позначок, −1 за кожну секунду вогню, поповнюється в спокої.',
           ru:'АОЕ. Напор огня в конусе перед собой (включается, когда враг ближе 30, дальность струи 100): 30% Атаки каждые 0.5 с, до {n} с. Скорость атаки постоянная — новая серия не чаще раза в 1.5 с. Шкала энергии: 6 делений, −1 за каждую секунду огня, восполняется в покое.'}},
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
    // ───────────── ЛИЦАР: стилі АА ─────────────
    {id:'knight.style.ram',cls:'knight',kind:'style',style:'ram',tags:['shield'],max:1,
     name:{en:'Shield Ram',uk:'Таран щитом',ru:'Таран щитом'},
     desc:{en:'90° cone (range 22), 3/4/5/6/8 targets (grows with ram upgrades), 70% damage, slow 12%. Each hit gives +2 shield to the knight and tail neighbours.',
           uk:'Конус 90° (дальність 22), 3/4/5/6/8 цілей (росте з посиленнями тарана), 70% шкоди, сповільнення 12%. Кожне влучання — +2 щиту лицарю й сусідам хвоста.',
           ru:'Конус 90° (дальность 22), 3/4/5/6/8 целей (растёт с усилениями тарана), 70% урона, замедление 12%. Каждое попадание — +2 щита рыцарю и соседям.'}},
    {id:'knight.style.retaliate',cls:'knight',kind:'style',style:'retaliate',tags:['retal'],max:1,
     name:{en:'Retaliation',uk:'Відплата',ru:'Возмездие'},
     desc:{en:'No AA. When the knight or an ally within 40 is hit, the knight strikes the attacker (within 90) for 80/110/150/200/260% of the damage taken (grows with upgrades), CD 0.4 s.',
           uk:'АА немає. Коли лицар або союзник у радіусі 40 отримує шкоду, лицар б’є нападника (радіус 90) на 80/110/150/200/260% отриманої шкоди (росте з посиленнями), КД 0.4 с.',
           ru:'АА нет. Когда рыцарь или союзник в радиусе 40 получает урон, рыцарь бьёт нападающего (радиус 90) на 80/110/150/200/260% полученного урона, КД 0.4 с.'}},
    // ───────────── ЛИЦАР: посилення АА ─────────────
    {id:'knight.aa.heavy',cls:'knight',kind:'aa',style:'mace',tags:['streak'],max:5,n:[40,55,70,90,120],
     name:{en:'Heavy Swing',uk:'Важкий замах',ru:'Тяжёлый замах'},desc:{en:'Every second AA hits +{n}% harder, but attacks are 15% slower.',uk:'Кожна друга АА б’є сильніше на {n}%, але АА повільніші на 15%.',ru:'Каждая вторая АА бьёт сильнее на {n}%, но АА медленнее на 15%.'}},
    {id:'knight.aa.sunder',cls:'knight',kind:'aa',style:'mace',tags:['control'],max:5,n:[4,6,8,10,12],
     name:{en:'Armor Break',uk:'Розкол броні',ru:'Раскол брони'},desc:{en:'A hit breaks armor: the target takes +{n}% damage from everyone for 4 s.',uk:'Влучання знімає захист: ціль отримує від усіх +{n}% шкоди на 4 с.',ru:'Попадание снимает защиту: цель получает от всех +{n}% урона на 4 с.'}},
    {id:'knight.aa.wide',cls:'knight',kind:'aa',style:'ram',tags:['shield'],max:4,n:[120,150,180,240],
     name:{en:'Wide Swing',uk:'Широкий замах',ru:'Широкий замах'},desc:{en:'Ram cone {n}°, +1 target per rank.',uk:'Конус тарана {n}°, +1 ціль за ранг.',ru:'Конус тарана {n}°, +1 цель за ранг.'},unit:'°'},
    {id:'knight.aa.edge',cls:'knight',kind:'aa',style:'ram',tags:['shield'],max:5,n:[1,1.5,2,2.5,3],
     name:{en:'Honed Edge',uk:'Нарощена кромка',ru:'Наращённая кромка'},desc:{en:'Each hit gives tail neighbours +{n} extra shield.',uk:'Кожне влучання дає сусідам по хвосту ще +{n} HP щиту.',ru:'Каждое попадание даёт соседям ещё +{n} HP щита.'},unit:''},
    {id:'knight.aa.backhand',cls:'knight',kind:'aa',style:'ram',tags:['control'],max:5,n:[40,55,70,90,120],
     name:{en:'Backhand',uk:'Зворотний удар',ru:'Обратный удар'},desc:{en:'The knocked-back target slams into those behind it: {n}%.',uk:'Відкинута ціль вдаряє в тих, хто позаду: {n}%.',ru:'Отброшенная цель врезается в тех, кто позади: {n}%.'}},
    {id:'knight.aa.momentum',cls:'knight',kind:'aa',style:'retaliate',tags:['retal'],max:5,n:[10,15,20,25,30],
     name:{en:'Run-up',uk:'Розбіг',ru:'Разбег'},desc:{en:'Each next retaliation within 2 s is {n}% stronger (stacks up to 5).',uk:'Кожен наступний удар відплати за 2 с на {n}% сильніший (до 5 стеків).',ru:'Каждый следующий удар возмездия за 2 с на {n}% сильнее (до 5 стаков).'}},
    {id:'knight.aa.trap',cls:'knight',kind:'aa',style:'retaliate',tags:['retal','pos'],max:4,n:[55,70,90,120],
     name:{en:'Wide Trap',uk:'Широка пастка',ru:'Широкая ловушка'},desc:{en:'Protection radius {n}: the knight avenges allies farther away.',uk:'Радіус захисту {n}: лицар мститься за всіх, хто далі.',ru:'Радиус защиты {n}: рыцарь мстит за тех, кто дальше.'},unit:''},
    {id:'knight.aa.pain',cls:'knight',kind:'aa',style:'retaliate',tags:['retal'],max:5,n:[50,65,80,100,130],
     name:{en:'Others’ Pain',uk:'Чужий біль',ru:'Чужая боль'},desc:{en:'Damage taken by neighbours counts for retaliation at {n}%.',uk:'Шкода, отримана сусідами, рахується для відплати на {n}%.',ru:'Урон соседей учитывается для возмездия на {n}%.'}},
    // ───────────── ЛИЦАР: звичайні бафи ─────────────
    {id:'knight.forge',cls:'knight',kind:'perk',tags:['streak'],max:5,n:[80,110,150,200,270],
     name:{en:'Forge',uk:'Кувальня',ru:'Кузня'},desc:{en:'Every 5th hit makes a shockwave (r 20): {n}%.',uk:'Кожне 5-е влучання — ударна хвиля (r 20): {n}%.',ru:'Каждое 5-е попадание — ударная волна (r 20): {n}%.'}},
    {id:'knight.thorns',cls:'knight',kind:'perk',tags:['retal','shield'],max:5,n:[15,22,30,40,50],
     name:{en:'Thorn Armor',uk:'Тернова броня',ru:'Терновая броня'},desc:{en:'Reflects {n}% of damage taken to enemies within 15.',uk:'Відбиває {n}% отриманої шкоди назад у радіусі 15.',ru:'Отражает {n}% полученного урона в радиусе 15.'}},
    {id:'knight.bell',cls:'knight',kind:'perk',tags:['control','shield'],max:5,n:[.3,.4,.5,.6,.8],
     name:{en:'Shield Bell',uk:'Дзвін щита',ru:'Звон щита'},desc:{en:'A hit while shielded stuns for {n} s (2 s per-target cooldown).',uk:'Влучання з щитом оглушує на {n} с (КД на ціль 2 с).',ru:'Попадание со щитом оглушает на {n} с (КД на цель 2 с).'},unit:' s'},
    {id:'knight.vengeance',cls:'knight',kind:'perk',tags:['retal'],max:1,
     name:{en:'Avenge the Brothers',uk:'Помста за братів',ru:'Месть за братьев'},desc:{en:'When an ally within 50 falls: +40% damage for 6 s and enemies turn on the knight.',uk:'Коли союзник у радіусі 50 падає: +40% шкоди на 6 с і провокація ворогів на себе.',ru:'Когда союзник в радиусе 50 падает: +40% урона на 6 с и провокация врагов.'}},
    {id:'knight.ram',cls:'knight',kind:'perk',tags:['speed'],max:5,n:[40,60,85,115,150],
     name:{en:'Battering Ram',uk:'Таран',ru:'Таран'},desc:{en:'Above 80% cruise speed the first AA deals +{n}% and double knockback.',uk:'Коли швидкість загону >80% крейсерської, перша АА +{n}% і подвійне відкидання.',ru:'При скорости отряда >80% крейсерской первая АА +{n}% и двойное отбрасывание.'}},
    {id:'knight.wall',cls:'knight',kind:'perk',tags:['shield','pos'],max:5,n:[10,15,20,25,30],
     name:{en:'Shield Wall',uk:'Щитова стіна',ru:'Щитовая стена'},desc:{en:'Takes {n}% of the damage dealt to tail neighbours (±1 cat).',uk:'Бере на себе {n}% шкоди сусідів по хвосту (±1 кіт).',ru:'Берёт на себя {n}% урона соседей по хвосту (±1 кот).'}},
    {id:'knight.oath',cls:'knight',kind:'perk',tags:['pos','shield'],max:5,n:[25,30,35,40,45],
     name:{en:'Guardian’s Oath',uk:'Присяга охоронця',ru:'Присяга телохранителя'},desc:{en:'As bodyguard (chain[0]) takes {n}% of the leader’s damage and heals 20% of it.',uk:'Як chain[0] приймає {n}% шкоди лідера і лікується на 20% від прийнятого.',ru:'Как chain[0] принимает {n}% урона лидера и лечится на 20% от принятого.'}},
    {id:'knight.voice',cls:'knight',kind:'perk',tags:['control'],max:5,n:[48,56,64,72,80],
     name:{en:'Knight’s Voice',uk:'Голос лицаря',ru:'Голос рыцаря'},desc:{en:'Provokes enemies within {n} to attack the knight.',uk:'Провокує ворогів у радіусі {n} атакувати лицаря.',ru:'Провоцирует врагов в радиусе {n} атаковать рыцаря.'},unit:''},
    {id:'knight.backtoback',cls:'knight',kind:'perk',tags:['shield'],max:5,n:[8,12,16,20,25],
     name:{en:'Back to Back',uk:'Спина до спини',ru:'Спина к спине'},desc:{en:'Rear Ward also shields neighbours: +{n} HP.',uk:'Rear Ward захищає ще й сусідів: +{n} HP щиту.',ru:'Rear Ward защищает и соседей: +{n} HP щита.'},unit:''},
    {id:'knight.front',cls:'knight',kind:'perk',tags:['shield','retal'],max:5,n:[30,45,60,80,100],
     name:{en:'Unbroken Front',uk:'Незламний фронт',ru:'Несломленный фронт'},desc:{en:'F (Paladin): block cone wider (up to 180°), reflects {n}% of blocked damage.',uk:'F «Паладин»: конус блоку ширший (до 180°), відбиває {n}% заблокованого.',ru:'F «Паладин»: конус блока шире (до 180°), отражает {n}% заблокированного.'}},
    {id:'knight.warcry',cls:'knight',kind:'perk',tags:['streak'],max:5,n:[25,30,35,40,50],
     name:{en:'Battle Cry',uk:'Бойовий клич',ru:'Боевой клич'},desc:{en:'F (Paladin): squad damage buff +{n}% and +1 s duration per rank.',uk:'F «Паладин»: баф шкоди загону +{n}% і +1 с тривалості за ранг.',ru:'F «Паладин»: бафф урона отряда +{n}% и +1 с за ранг.'}},
    {id:'knight.weight',cls:'knight',kind:'perk',tags:['retal','shield'],max:1,
     name:{en:'Weight of the Oath',uk:'Вага присяги',ru:'Вес присяги'},desc:{en:'F (Paladin): damage blocked during F is released as a forward wave at the end (100%, up to 500% AA).',uk:'F «Паладин»: заблокована шкода накопичується й у кінці вивільняється хвилею вперед (100%, до 500% АА).',ru:'F «Паладин»: заблокированный урон в конце высвобождается волной вперёд (100%, до 500% АА).'}},
    {id:'knight.crown',cls:'knight',kind:'perk',tags:['shield'],max:1,
     name:{en:'Burden of the Crown',uk:'Тягар корони',ru:'Бремя короны'},desc:{en:'F (Paladin) lasts +60%, but its cooldown is +60%.',uk:'F «Паладин» триває +60%, але КД +60%.',ru:'F «Паладин» длится +60%, но КД +60%.'}},
    {id:'knight.fortress',cls:'knight',kind:'perk',tags:['bite','shield'],max:5,n:[10,15,20,25,30],
     name:{en:'Fortress',uk:'Фортеця',ru:'Крепость'},desc:{en:'Bastion radius +25% per rank; cut-off cats near the knight take −{n}% damage.',uk:'Бастіон: радіус +25% за ранг; відчеплені коти біля лицаря отримують −{n}% шкоди.',ru:'Бастион: радиус +25% за ранг; отцепленные коты рядом получают −{n}% урона.'}},
    {id:'knight.laststand',cls:'knight',kind:'perk',tags:['bite','retal'],max:1,
     name:{en:'Last Stand',uk:'Останній рубіж',ru:'Последний рубеж'},desc:{en:'A cut-off knight provokes enemies within 60, reflects 40% damage and keeps its shield.',uk:'Відчеплений лицар провокує ворогів у радіусі 60, відбиває 40% шкоди, щит не згасає.',ru:'Отцепленный рыцарь провоцирует врагов в радиусе 60, отражает 40% урона, щит не гаснет.'}},
    {id:'knight.roundshield',cls:'knight',kind:'perk',tags:['ring','shield'],max:5,n:[60,80,100,130,170],
     name:{en:'Round Shield',uk:'Круглий щит',ru:'Круглый щит'},desc:{en:'First 5 s of the ring: incoming damage −50%, thorns ×2, knockback wave every second ({n}%).',uk:'Перші 5 с кільця: вхідна шкода −50%, шипи ×2, хвиля відкидання щосекунди ({n}%).',ru:'Первые 5 с кольца: входящий урон −50%, шипы ×2, волна отбрасывания каждую секунду ({n}%).'}},
    {id:'knight.ironring',cls:'knight',kind:'perk',tags:['ring','pos'],max:1,
     name:{en:'Iron Ring',uk:'Залізне кільце',ru:'Железное кольцо'},desc:{en:'If the knight is the leader or bodyguard: the ring is easier to close and lasts +2 s.',uk:'Якщо лицар — голова або охоронець: кільце легше замкнути, і воно триває +2 с.',ru:'Если рыцарь — голова или телохранитель: кольцо легче замкнуть, длится +2 с.'}},
    // ───────────── ЛИЦАР: ключові ─────────────
    {id:'knight.key.plate',cls:'knight',kind:'key',tags:['shield'],max:1,
     name:{en:'Weight of Plate',uk:'Вага лат',ru:'Вес лат'},desc:{en:'Incoming damage −30%, shields ×1.5.',uk:'Вхідна шкода −30%, щит ×1.5.',ru:'Входящий урон −30%, щит ×1.5.'},cost:{en:'Leader cruise speed −8% while this knight lives.',uk:'Крейсерська швидкість лідера −8%, поки цей лицар живий.',ru:'Крейсерская скорость лидера −8%, пока рыцарь жив.'}},
    {id:'knight.key.martyr',cls:'knight',kind:'key',tags:['shield'],max:1,
     name:{en:'Martyr',uk:'Мученик',ru:'Мученик'},desc:{en:'30% of damage the knight takes heals the 3 nearest allies.',uk:'30% шкоди, яку отримує лицар, лікує 3 найближчих союзників.',ru:'30% урона по рыцарю лечит 3 ближайших союзников.'},cost:{en:'Knight’s own damage −50%.',uk:'Власна шкода лицаря −50%.',ru:'Собственный урон рыцаря −50%.'}},
    {id:'knight.key.steel',cls:'knight',kind:'key',tags:['streak'],max:1,
     name:{en:'Bared Steel',uk:'Оголена сталь',ru:'Обнажённая сталь'},desc:{en:'Damage +80%, AA speed +30%.',uk:'Шкода +80%, швидкість АА +30%.',ru:'Урон +80%, скорость АА +30%.'},cost:{en:'No shields stick to the knight; below 50% HP it takes +50% damage.',uk:'Щит з усіх джерел до лицаря не додається; нижче 50% HP шкода +50% від ворогів.',ru:'Щиты к рыцарю не добавляются; ниже 50% HP урон по нему +50%.'}},
    {id:'knight.key.vow',cls:'knight',kind:'key',tags:['control'],max:1,
     name:{en:'Vow of Silence',uk:'Клятва мовчання',ru:'Обет молчания'},desc:{en:'Against the single squad target (Mark / focus) the knight hits +100%.',uk:'Коли ціль загону одна (Mark / фокус), лицар б’є її з +100%.',ru:'По единственной цели отряда (Mark / фокус) рыцарь бьёт +100%.'},cost:{en:'No Rear Ward and no retaliation; their buffs don’t work for it.',uk:'Не бере участі в Rear Ward і відплаті, їхні бафи для нього не діють.',ru:'Не участвует в Rear Ward и возмездии, их баффы не действуют.'}},
    // ───────────── Інші класи: поки одна картка ─────────────
    {id:'generic.damage',cls:'*',kind:'perk',tags:[],max:5,n:[5,10,15,20,25],
     name:{en:'Sharpened Claws',uk:'Нагострені кігті',ru:'Заточенные когти'},desc:{en:'Damage +{n}%.',uk:'Шкода +{n}%.',ru:'Урон +{n}%.'}}
];
var PERK_BY_ID = Object.freeze(Object.fromEntries(PERK_DEFS.map(d=>[d.id,d])));
// Класи з повним пулом карток. Решта отримує лише generic.*.
var PERK_FULL_CLASSES = new Set(['mage','knight']);
// Стандартна АА класу (не картка): маг — вогняна куля, лицар — булава.
var PERK_DEFAULT_STYLE = Object.freeze({mage:'fireball',knight:'mace'});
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
