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
     name:{en:'Aura of Protection',uk:'Аура захисту',ru:'Аура защиты'},desc:{en:'When the Paladin takes damage: a protective wave spreads to radius 250 for 3 s — enemies can’t come in, enemy projectiles are blocked. CD 40 s.',uk:'Коли Паладин отримує шкоду — захисна хвиля розходиться на радіус 250 на 3 с: не підпускає ворогів і блокує ворожі снаряди. Перезарядка 40 с.',ru:'Когда Паладин получает урон — защитная волна расходится на радиус 250 на 3 с: не подпускает врагов и блокирует вражеские снаряды. Перезарядка 40 с.'}},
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
    // ───────────── Інші класи: поки одна картка ─────────────
    {id:'generic.damage',cls:'*',kind:'perk',tags:[],max:5,n:[5,10,15,20,25],
     name:{en:'Sharpened Claws',uk:'Нагострені кігті',ru:'Заточенные когти'},desc:{en:'Damage +{n}%.',uk:'Шкода +{n}%.',ru:'Урон +{n}%.'}}
];
var PERK_BY_ID = Object.freeze(Object.fromEntries(PERK_DEFS.map(d=>[d.id,d])));
// Класи з повним пулом карток. Решта отримує лише generic.*.
var PERK_FULL_CLASSES = new Set(['mage','knight']);
// Стандартна АА класу (не картка): маг — вогняна куля, лицар — булава («Армійська звичка»).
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
