// Бафи, стилі автоатак і ключові бафи. Усі числа — стартові для налаштування.
// «n» = відсоток від шкоди однієї автоатаки (АА) цього кота, якщо не сказано інакше.
// kind: style — зміна стилю АА (одна на кота за забіг); aa — посилення поточної АА;
//       perk — звичайний баф (ранги 1→max); key — ключовий баф (лише на рівнях 4 і 8), сила з ціною.
var PERK_TAGS = Object.freeze({
    burn:{icon:'🔥',en:'Burn',uk:'Горіння',ru:'Горение'}, shield:{icon:'🛡',en:'Shield',uk:'Щит',ru:'Щит'},
    retal:{icon:'⚔',en:'Retaliation',uk:'Відплата',ru:'Возмездие'}, pos:{icon:'🔗',en:'Position',uk:'Позиція',ru:'Позиция'},
    ring:{icon:'⭕',en:'Ring',uk:'Кільце',ru:'Кольцо'}, bite:{icon:'✂',en:'Bite',uk:'Відкус',ru:'Откус'},
    speed:{icon:'⚡',en:'Speed',uk:'Швидкість',ru:'Скорость'}, streak:{icon:'💀',en:'Kill streak',uk:'Серія вбивств',ru:'Серия убийств'},
    control:{icon:'🧲',en:'Control',uk:'Контроль',ru:'Контроль'}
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
var PERK_DEFS = [
    // ───────────── МАГ: стилі АА ─────────────
    {id:'mage.style.pillar',cls:'mage',kind:'style',style:'pillar',tags:['burn'],max:1,
     name:{en:'Pillar of Fire',uk:'Стовп вогню',ru:'Столп огня'},
     desc:{en:'AA becomes a fire pillar under the target after a 0.5 s telegraph: 85% damage to 3/5/7/9/12 targets (grows with pillar upgrades), interval ×1.25. Burns the ground instead of the target.',
           uk:'АА стає стовпом вогню під ціллю після телеграфу 0.5 с: 85% шкоди 3/5/7/9/12 цілям (росте з посиленнями стовпа), інтервал ×1.25. Палить землю, а не снарядом.',
           ru:'АА становится столпом огня под целью после телеграфа 0.5 с: 85% урона 3/5/7/9/12 целям (растёт с усилениями столпа), интервал ×1.25. Жжёт землю.'}},
    {id:'mage.style.corona',cls:'mage',kind:'style',style:'corona',tags:['burn','pos'],max:1,
     name:{en:'Ember Crown',uk:'Жарова корона',ru:'Жаровая корона'},
     desc:{en:'3 embers orbit the mage (r≈22): 40% AA to each touching enemy every 0.4 s. No ranged attack; the mage prefers the front.',
           uk:'3 вогники обертаються навколо мага (r≈22): 40% АА кожному ворогу в контакті раз на 0.4 с. Дальньої атаки немає; бажана зона — передня.',
           ru:'3 огонька вращаются вокруг мага (r≈22): 40% АА каждому врагу в контакте раз в 0.4 с. Дальней атаки нет; желаемая зона — передняя.'}},
    {id:'mage.style.arc',cls:'mage',kind:'style',style:'arc',tags:['burn'],max:1,
     name:{en:'Heat Arc',uk:'Дуга жару',ru:'Дуга жара'},
     desc:{en:'AA strikes only burning enemies and jumps between them (3 jumps). If nothing burns, ignites one enemy. Needs a 🔥 build.',
           uk:'АА б’є тільки палаючих ворогів і перескакує між ними (3 стрибки). Якщо палаючих немає — запалює одного. Потрібен 🔥-білд.',
           ru:'АА бьёт только горящих врагов и перескакивает между ними (3 прыжка). Если горящих нет — поджигает одного.'}},
    // ───────────── МАГ: посилення АА ─────────────
    {id:'mage.aa.split',cls:'mage',kind:'aa',style:'fireball',tags:['burn'],max:5,n:[35,45,55,70,90],
     name:{en:'Fission',uk:'Розколення',ru:'Раскол'},desc:{en:'On hit the fireball splits into 2 small ones: {n}% each.',uk:'Куля при влучанні розділяється на 2 малі: {n}% кожна.',ru:'Шар при попадании делится на 2 малых: {n}% каждый.'}},
    {id:'mage.aa.meteor',cls:'mage',kind:'aa',style:'fireball',tags:['burn','streak'],max:5,n:[180,230,290,360,450],
     name:{en:'Meteorite',uk:'Метеорит',ru:'Метеорит'},desc:{en:'Every 4th shot is a big fireball that explodes (r 18): {n}%.',uk:'Кожен 4-й постріл — велика куля з вибухом (r 18): {n}%.',ru:'Каждый 4-й выстрел — большой шар со взрывом (r 18): {n}%.'}},
    {id:'mage.aa.pierce',cls:'mage',kind:'aa',style:'fireball',tags:['burn'],max:5,n:[1,2,3,4,5],
     name:{en:'Endless Burning',uk:'Нескінченне горіння',ru:'Бесконечное горение'},desc:{en:'Fireball pierce +{n}.',uk:'Пробиття кулі +{n}.',ru:'Пробивание шара +{n}.'},unit:''},
    {id:'mage.aa.line',cls:'mage',kind:'aa',style:'pillar',tags:['burn'],max:1,
     name:{en:'Pillar Line',uk:'Лінія стовпів',ru:'Линия столпов'},desc:{en:'A line of 3 pillars from the mage to the target instead of one.',uk:'Замість одного стовпа — лінія з 3 стовпів від мага до цілі.',ru:'Вместо одного столпа — линия из 3 столпов от мага к цели.'}},
    {id:'mage.aa.echo',cls:'mage',kind:'aa',style:'pillar',tags:['burn'],max:5,n:[50,60,70,85,100],
     name:{en:'Echo',uk:'Відлуння',ru:'Эхо'},desc:{en:'The pillar repeats after 1 s with {n}%.',uk:'Стовп повторюється через 1 с із {n}%.',ru:'Столп повторяется через 1 с с {n}%.'}},
    {id:'mage.aa.giant',cls:'mage',kind:'aa',style:'corona',tags:['burn','pos'],max:5,n:[20,40,60,80,100],
     name:{en:'Red Giant',uk:'Червоний гігант',ru:'Красный гигант'},desc:{en:'Bigger embers: orbit radius +25% per rank, damage +{n}%.',uk:'Вогники більші: радіус орбіти +25% за ранг, шкода +{n}%.',ru:'Огоньки больше: радиус орбиты +25% за ранг, урон +{n}%.'}},
    {id:'mage.aa.comet',cls:'mage',kind:'aa',style:'corona',tags:['burn'],max:1,
     name:{en:'Comet',uk:'Комета',ru:'Комета'},desc:{en:'Every 6 s the embers fly out to 40 and return.',uk:'Кожні 6 с вогники вилітають назовні на 40 і повертаються.',ru:'Каждые 6 с огоньки вылетают на 40 и возвращаются.'}},
    {id:'mage.aa.chain',cls:'mage',kind:'aa',style:'arc',tags:['burn','streak'],max:5,n:[2,4,6,8,10],
     name:{en:'Chain Reaction',uk:'Ланцюгова реакція',ru:'Цепная реакция'},desc:{en:'+{n} jumps; each next jump −10% damage.',uk:'+{n} стрибків; кожен наступний стрибок −10% шкоди.',ru:'+{n} прыжков; каждый следующий −10% урона.'},unit:''},
    // ───────────── МАГ: звичайні бафи ─────────────
    {id:'mage.smolder',cls:'mage',kind:'perk',tags:['burn'],max:5,n:[25,35,50,70,100],
     name:{en:'Smoldering Ground',uk:'Тліюча земля',ru:'Тлеющая земля'},desc:{en:'Every AA hit leaves fire under the enemy for 2 s (r 14): {n}% per second.',uk:'Кожне влучання АА лишає під ворогом вогонь на 2 с (r 14): {n}% за секунду.',ru:'Каждое попадание АА оставляет огонь на 2 с (r 14): {n}% в секунду.'}},
    {id:'mage.hellmark',cls:'mage',kind:'perk',tags:['burn'],max:5,n:[8,12,16,20,25],
     name:{en:'Hellmark',uk:'Пекельна мітка',ru:'Адская метка'},desc:{en:'Burning enemies take +{n}% damage from every cat in the squad.',uk:'Палаючі вороги отримують +{n}% шкоди від усіх котів загону.',ru:'Горящие враги получают +{n}% урона от всех котов отряда.'}},
    {id:'mage.spread',cls:'mage',kind:'perk',tags:['burn','streak'],max:5,n:[30,45,60,80,110],r:[16,20,24,28,32],
     name:{en:'Spread',uk:'Поширення',ru:'Распространение'},desc:{en:'A burning enemy explodes on death: ignites neighbours (r {r}) and deals {n}%.',uk:'Палаючий ворог при смерті вибухає: підпалює сусідів (r {r}) і завдає {n}%.',ru:'Горящий враг при смерти взрывается: поджигает соседей (r {r}) и наносит {n}%.'}},
    {id:'mage.fuel',cls:'mage',kind:'perk',tags:['burn','streak'],max:5,n:[5,4,3,3,2],
     name:{en:'Fuel',uk:'Паливо',ru:'Топливо'},desc:{en:'Every {n} kills by the mage return 1 s of its autocast cooldown.',uk:'Кожні {n} вбивств мага повертають 1 с до КД його автокасту.',ru:'Каждые {n} убийств мага возвращают 1 с КД его автокаста.'},unit:''},
    {id:'mage.firewall',cls:'mage',kind:'perk',tags:['streak'],max:5,n:[60,90,130,180,250],k:[10,9,8,7,6],
     name:{en:'Firewall',uk:'Вогняний вал',ru:'Огненный вал'},desc:{en:'{k} kills in 3 s launch a fire ring around the squad: {n}%, CD 10 s.',uk:'{k} вбивств за 3 с запускають вогняне кільце навколо загону: {n}%, КД 10 с.',ru:'{k} убийств за 3 с запускают огненное кольцо вокруг отряда: {n}%, КД 10 с.'}},
    {id:'mage.lava',cls:'mage',kind:'perk',tags:['burn','control'],max:5,n:[25,50,75,100,125],
     name:{en:'Lava Lake',uk:'Лавове озеро',ru:'Лавовое озеро'},desc:{en:'Autocast leaves a field: +50% duration, radius +{n}%, enemies inside slowed 20%.',uk:'Автокаст лишає поле: +50% тривалості, радіус +{n}%, вороги в полі сповільнені на 20%.',ru:'Автокаст оставляет поле: +50% длительности, радиус +{n}%, враги в поле замедлены на 20%.'}},
    {id:'mage.double',cls:'mage',kind:'perk',tags:['burn'],max:1,
     name:{en:'Double Summon',uk:'Подвійний виклик',ru:'Двойной вызов'},desc:{en:'Autocast hits 2 different targets; cooldown +30%.',uk:'Автокаст ставить 2 поля на різні цілі; КД +30%.',ru:'Автокаст бьёт 2 разные цели; КД +30%.'}},
    {id:'mage.magma',cls:'mage',kind:'perk',tags:['shield','speed'],max:5,n:[8,12,16,20,25],
     name:{en:'Magma Tide',uk:'Магматичний приплив',ru:'Магматический прилив'},desc:{en:'Allies in the mage’s fire attack +{n}% faster; leaving it gives a shield.',uk:'Союзники у вогні мага мають +{n}% швидкості атаки; вихід із поля дає щит.',ru:'Союзники в огне мага атакуют на {n}% быстрее; выход из поля даёт щит.'}},
    {id:'mage.brazier',cls:'mage',kind:'perk',tags:['pos'],max:5,n:[25,35,45,55,70],
     name:{en:'Tail Brazier',uk:'Хвостова жаровня',ru:'Хвостовая жаровня'},desc:{en:'In the tail: range +20% and damage +{n}%.',uk:'Якщо маг у хвості: дальність +20% і шкода +{n}%.',ru:'Если маг в хвосте: дальность +20% и урон +{n}%.'}},
    {id:'mage.volcano',cls:'mage',kind:'perk',tags:['pos','burn'],max:1,
     name:{en:'Volcano Head',uk:'Голова вулкана',ru:'Голова вулкана'},desc:{en:'At the head: burning ticks twice as fast, fire damage −15%, enemies are drawn to the mage.',uk:'Якщо маг у голові: підпал удвічі швидший, шкода від вогню −15%, до нього йде агро.',ru:'Если маг в голове: поджог вдвое быстрее, урон огня −15%, на него идёт агро.'}},
    {id:'mage.track',cls:'mage',kind:'perk',tags:['speed','burn'],max:5,n:[6,9,12,16,20],
     name:{en:'Fire Track',uk:'Вогняна траса',ru:'Огненная трасса'},desc:{en:'The leader running through the mage’s fire gets +{n}% speed for 1.5 s.',uk:'Голова загону, що пробігає по вогню мага, отримує +{n}% швидкості на 1.5 с.',ru:'Голова отряда, пробегая по огню мага, получает +{n}% скорости на 1.5 с.'}},
    {id:'mage.phoenix',cls:'mage',kind:'perk',tags:['pos'],max:5,n:[50,80,120,160,220],
     name:{en:'Guardian Phoenix',uk:'Фенікс охоронця',ru:'Феникс телохранителя'},desc:{en:'When the mage as bodyguard absorbs leader damage: explosion around it {n}%.',uk:'Коли маг як охоронець поглинає шкоду лідера — вибух навколо нього {n}%.',ru:'Когда маг-телохранитель поглощает урон лидера — взрыв вокруг него {n}%.'}},
    {id:'mage.spark',cls:'mage',kind:'perk',tags:['bite'],max:5,n:[40,55,70,90,120],r:[26,30,34,38,44],
     name:{en:'Last Spark',uk:'Остання іскра',ru:'Последняя искра'},desc:{en:'A cut-off mage pulses fire every second (r {r}): {n}%. Picked up again — autocast cooldown resets.',uk:'Відкушений маг пульсує вогнем щосекунди (r {r}): {n}%. Підібраний назад — КД автокасту скидається.',ru:'Откушенный маг пульсирует огнём каждую секунду (r {r}): {n}%. Подобран — КД автокаста сбрасывается.'}},
    {id:'mage.halo',cls:'mage',kind:'perk',tags:['ring'],max:5,n:[40,60,80,110,150],
     name:{en:'Halo',uk:'Ореол',ru:'Ореол'},desc:{en:'In the ring the mage pulses a fire nova every second: {n}%.',uk:'Під час кільця маг пульсує вогненною новою щосекунди: {n}%.',ru:'В кольце маг пульсирует огненной новой каждую секунду: {n}%.'}},
    // ───────────── МАГ: ключові ─────────────
    {id:'mage.key.glass',cls:'mage',kind:'key',tags:['burn'],max:1,
     name:{en:'Glass Cannon',uk:'Скляна гармата',ru:'Стеклянная пушка'},desc:{en:'Fire damage +70%.',uk:'Вогняна шкода +70%.',ru:'Огненный урон +70%.'},cost:{en:'Max HP −40%, incoming damage +30%.',uk:'Макс. HP −40%, вхідна шкода +30%.',ru:'Макс. HP −40%, входящий урон +30%.'}},
    {id:'mage.key.hell',cls:'mage',kind:'key',tags:['burn'],max:1,
     name:{en:'Friends to Hell',uk:'Друзі в пекло',ru:'Друзья в ад'},desc:{en:'Mage fire lasts ×2 and deals ×1.5.',uk:'Вогонь мага ×2 тривалість і ×1.5 шкода.',ru:'Огонь мага ×2 длительность и ×1.5 урон.'},cost:{en:'Mage fire also burns allied cats (20% per second).',uk:'Вогонь мага палить і союзних котів (20% за секунду).',ru:'Огонь мага жжёт и союзных котов (20% в секунду).'}},
    {id:'mage.key.quiet',cls:'mage',kind:'key',tags:['burn','pos'],max:1,
     name:{en:'Quiet Power',uk:'Тиха сила',ru:'Тихая сила'},desc:{en:'AA +120% damage and always ignites.',uk:'АА +120% шкоди, завжди підпалює.',ru:'АА +120% урона, всегда поджигает.'},cost:{en:'Fires only while the squad moves at ≤60% cruise speed.',uk:'Стріляє лише коли швидкість загону ≤ 60% крейсерської.',ru:'Стреляет только при скорости отряда ≤ 60% крейсерской.'}},
    {id:'mage.key.black',cls:'mage',kind:'key',tags:['burn'],max:1,
     name:{en:'Black Flame',uk:'Чорне полум’я',ru:'Чёрное пламя'},desc:{en:'Burning never ends: enemies burn to death.',uk:'Горіння не гасне ніколи: вороги горять до смерті.',ru:'Горение не гаснет: враги горят до смерти.'},cost:{en:'Base damage −35%, the fire no longer burns the ground.',uk:'Базова шкода −35%, вогонь не палить землю.',ru:'Базовый урон −35%, огонь не жжёт землю.'}},
    {id:'mage.key.immolate',cls:'mage',kind:'key',tags:['bite'],max:3,n:[400,550,700],
     name:{en:'Self-Immolation',uk:'Самоспалення',ru:'Самосожжение'},desc:{en:'When the cut-off mage falls or its 30 s run out: giant explosion {n}%.',uk:'Коли відчеплений маг помирає (або його 30 с вийшли): гігантський вибух {n}%.',ru:'Когда отцепленный маг умирает (или его 30 с вышли): гигантский взрыв {n}%.'},cost:{en:'The mage can no longer be picked up after a cut.',uk:'Мага не можна підібрати назад після відкусу.',ru:'Мага нельзя подобрать после откуса.'}},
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
