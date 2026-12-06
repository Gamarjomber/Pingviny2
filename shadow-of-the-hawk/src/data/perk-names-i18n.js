// RC37.90 — назви карток-бафів і тегів японською, білоруською й польською (en/uk/ru — у PERK_DEFS).
// Застосовується до PERK_DEFS/PERK_TAGS під час завантаження; описи ja/be — у perk-desc-i18n.js, для pl лишаються англійськими.
var PERK_NAMES_I18N = {
 'mage.style.pillar':['火柱','Слуп агню','Słup ognia'], 'mage.style.flame':['火炎放射','Агнямёт','Miotacz ognia'], 'mage.style.orbs':['炎の球','Агнявыя сферы','Ogniste kule'],
 'mage.smolder':['くすぶる大地','Тлеючая зямля','Tląca się ziemia'], 'mage.phoenix':['不死鳥の加護','Дар фенікса','Dar feniksa'], 'mage.chaos':['混沌と破滅','Хаос і разбурэнне','Chaos i zniszczenie'],
 'mage.pressure':['圧力','Нагнятанне','Napór'], 'mage.fervor':['熱狂','Запал','Zapał'], 'mage.ritual':['炎の儀式','Агнявы рытуал','Ognisty rytuał'],
 'mage.vortex':['不死鳥の渦','Віхура фенікса','Wir feniksa'], 'mage.meteor':['隕石','Метэор','Meteor'], 'mage.salamander':['サラマンダーの盾','Шчыт саламандры','Tarcza salamandry'],
 'mage.livefire':['生きた炎','Жывы агонь','Żywy ogień'], 'mage.spread':['延焼','Распаўсюджванне','Rozprzestrzenienie'], 'mage.hellmark':['地獄の印','Пякельная мета','Piekielne piętno'],
 'mage.charm':['炎の付与','Агнявое зачараванне','Ogniste zaklęcie'], 'mage.storm':['炎の猛攻','Агнявы штурм','Ognisty szturm'], 'mage.lord':['炎の王','Уладар агню','Władca ognia'],
 'knight.style.hammer':['渾身の投擲','Магутны кідок','Potężny rzut'], 'knight.style.smash':['全力の一撃','Удар з усёй сілы','Cios z całej siły'], 'knight.forge':['鍛冶場','Кузня','Kuźnia'],
 'knight.thorns':['茨の鎧','Цярновая браня','Cierniowa zbroja'], 'knight.ram':['破城槌','Таран','Taran'], 'knight.wrath':['義憤','Праведны гнеў','Słuszny gniew'],
 'knight.stance':['防御の構え','Абарончая стойка','Postawa obronna'], 'knight.wall':['盾の壁','Шчытавая сцяна','Mur tarcz'], 'knight.bulwark':['盾の突撃','Таран (шчыт)','Taran (tarcza)'],
 'knight.aura':['守りのオーラ','Аўра абароны','Aura ochrony'], 'knight.hope':['希望','Надзея','Nadzieja'], 'knight.protect':['私が守る！','Я абараню!','Obronię cię!'],
 'knight.heavy':['重い手','Цяжкая рука','Ciężka ręka'], 'knight.shieldsword':['盾と剣','Шчыт і меч','Tarcza i miecz'], 'knight.quake':['地震','Землятрус','Trzęsienie ziemi'],
 'knight.holy':['聖別の武器','Асвечаная зброя','Uświęcona broń'], 'swordsman.style.precise':['正確な一撃','Дакладны ўдар','Precyzyjny cios'], 'swordsman.style.wanderer':['流浪の刃','Клінок вандроўніка','Ostrze wędrowca'],
 'swordsman.style.master':['剣の達人','Майстар мяча','Mistrz miecza'], 'swordsman.suki':['隙あり','隙あり (Пралом)','隙あり (Luka)'], 'swordsman.rampage':['暴れ回り','Шаленства','Szał bitewny'],
 'swordsman.sharp':['鋭い刃','Вострае лязо','Ostre ostrze'], 'swordsman.mortal':['致命の切り傷','Смяротны парэз','Śmiertelne cięcie'], 'swordsman.sudden':['突然の死','Раптоўная смерць','Nagła śmierć'],
 'swordsman.iai':['居合','Іай','Iai'], 'swordsman.yokogiri':['横斬り','Ёкагіры','Yokogiri'], 'swordsman.focus':['集中','Канцэнтрацыя','Koncentracja'],
 'swordsman.hold':['ここは任せろ','Я іх затрымаю','Zatrzymam ich'], 'swordsman.lightning':['電光石火','Маланкавы ўдар','Błyskawiczny cios'], 'swordsman.aftertaste':['余韻','Паслясмак','Posmak'],
 'swordsman.wind':['風のごとく','Нібы вецер','Niczym wiatr'], 'swordsman.charge':['位置への突進','Рывок да пазіцыі','Szarża na pozycję'], 'swordsman.ready':['構え','Гатоўнасць','Gotowość'],
 'swordsman.laststand':['最後の戦い','Апошні бой','Ostatnia bitwa'], 'swordsman.meditate':['瞑想','Медытацыя','Medytacja'], 'rogue.style.wedge':['楔','Клін','Klin'],
 'rogue.style.needles':['針','Іголкі','Igły'], 'rogue.style.venom':['猛毒','Смяротны яд','Śmiertelna trucizna'], 'rogue.dope':['チョウセンアサガオ','Дурман','Bieluń'],
 'rogue.vial':['小瓶','Шкляначка','Fiolka'], 'rogue.allergy':['アレルギー','Алергія','Alergia'], 'rogue.weak':['弱点の達人','Знаўца слабасцей','Znawca słabości'],
 'rogue.execute':['処刑人','Кат','Kat'], 'rogue.hunt':['夜の狩り','Начное паляванне','Nocne łowy'], 'rogue.double':['分身','Двайнік','Sobowtór'],
 'rogue.fan':['扇投げナイフ','Веер нажоў','Wachlarz noży'], 'rogue.pickpocket':['スリ','Кішэннік','Kieszonkowiec'], 'rogue.agility':['身軽さ','Спрыт','Zręczność'],
 'rogue.bomb':['爆弾','Бомба','Bomba'], 'rogue.arsenal.poison':['爆発兵器：毒爆弾','Выбуховы арсенал: атрутныя бомбы','Arsenał wybuchowy: trujące bomby'],
 'rogue.arsenal.frag':['爆発兵器：破片爆弾','Выбуховы арсенал: фугасныя бомбы','Arsenał wybuchowy: bomby odłamkowe'], 'rogue.arsenal.napalm':['爆発兵器：ナパーム','Выбуховы арсенал: напалм','Arsenał wybuchowy: napalm'],
 'rogue.surprise':['サプライズ','Сюрпрыз','Niespodzianka'], 'rogue.swap':['すり替え','Падмена','Podmiana'], 'priest.style.censer':['香炉の振り','Узмах кадзілам','Zamach kadzielnicą'],
 'priest.style.sacrifice':['犠牲','Ахвяра','Ofiara'], 'priest.style.blind':['目くらまし','Асляпленне','Oślepienie'], 'priest.power':['光の力','Сіла святла','Moc światła'],
 'priest.paths':['光の道','Шляхі святла','Ścieżki światła'], 'priest.back':['「下がれ！」','«Назад!»','„Wstecz!”'], 'priest.rescue':['神の救済','Боскае выратаванне','Boskie ocalenie'],
 'priest.dire':['窮地','Цяжкае становішча','Trudne położenie'], 'priest.retribution':['報復','Адплата','Odpłata'], 'priest.eradicate':['悪の根絶','Выкараненне зла','Wykorzenienie zła'],
 'priest.blessed':['祝福の地','Блаславёная зямля','Błogosławiona ziemia'], 'priest.charm':['付与','Зачараванне','Zaklęcie'], 'priest.inspire':['鼓舞','Натхненне','Natchnienie'],
 'priest.relief':['安堵','Палёгка','Ulga'], 'generic.damage':['研いだ爪','Навостраныя кіпцюры','Naostrzone pazury'],
 'gunner.style.buckshot':['散弾','Шрот','Śrut'], 'gunner.style.ricochet':['跳弾','Рыкашэт','Rykoszet'], 'gunner.style.roulette':['ロシアンルーレット','Руская рулетка','Rosyjska ruletka'],
 'gunner.volley':['一斉射撃','Расстрэл','Salwa'], 'gunner.allin':['オールイン','Ва-банк','Va banque'], 'gunner.deadshot':['必殺の一撃','Забойчы стрэл','Zabójczy strzał'],
 'gunner.pierce':['徹甲弾','Бранябойны патрон','Nabój przeciwpancerny'], 'gunner.powder':['不安定な火薬','Нестабільны порах','Niestabilny proch'], 'gunner.lastword':['最後の手段','Апошні аргумент','Ostatni argument'],
 'gunner.arsenal':['軍の兵器庫','Вайсковы арсенал','Arsenał wojskowy'], 'gunner.augment.incendiary':['オーグメント：焼夷弾','Аўгмент: Запальны стрэл','Augment: Strzał zapalający'], 'gunner.augment.underbarrel':['オーグメント：アンダーバレル','Аўгмент: Падствольнік','Augment: Granatnik podlufowy'],
 'gunner.augment.machinegun':['オーグメント：機関銃','Аўгмент: Кулямёт','Augment: Karabin maszynowy'], 'gunner.sniper':['狙撃手','Снайпер','Snajper'], 'gunner.jackpot':['ジャックポット','Джэкпот','Jackpot'], 'gunner.oiuchi':['追い打ち','追い打ち','追い打ち'],
 'gunner.bomb':['爆弾','Бомба','Bomba'], 'gunner.haste':['早業','Паспех','Pośpiech'],
 'warrior.style.whirl':['旋風','Віхор','Wicher'], 'warrior.style.rupture':['地割れ','Разлом','Rozłam'], 'warrior.style.frenzy':['狂乱','Шаленства','Szał'],
 'warrior.harden':['鍛錬','Загартоўка','Zahartowanie'], 'warrior.relentless':['不屈','Неўтаймоўны','Nieugięty'], 'warrior.bloodthirst':['血への渇き','Крыважэрнасць','Żądza krwi'],
 'warrior.finisher':['とどめ','Дабіванне','Dobicie'], 'warrior.berserk':['狂戦士','Берсерк','Berserk'], 'warrior.warcry':['鬨の声','Баявы кліч','Okrzyk bojowy'],
 'warrior.leap':['跳躍','Скачок','Skok'], 'warrior.bladestorm':['刃の嵐','Бура клінкоў','Burza ostrzy'], 'warrior.axe':['投げ斧','Кідальная сякера','Topór do rzucania'],
 'warrior.slam':['大地打ち','Удар аб зямлю','Uderzenie w ziemię'], 'warrior.wrathwave':['怒りの波','Хваля гневу','Fala gniewu'], 'warrior.banner':['旗の下に','Пад сцягам','Pod sztandarem'],
 'warrior.carnage':['殺戮','Разня','Rzeź'], 'warrior.guardian':['先鋒','Заступнік','Przednia straż'], 'warrior.undying':['不死身','Несмяротны','Nieśmiertelny']
};
var PERK_TAGS_I18N = {burn:['燃焼','Гарэнне','Podpalenie'], shield:['盾','Шчыт','Tarcza'], retal:['報復','Адплата','Odwet'], pos:['位置','Пазіцыя','Pozycja'], ring:['輪','Кальцо','Pierścień'],
 bite:['切断','Адкус','Odgryzienie'], speed:['速度','Хуткасць','Szybkość'], streak:['連続撃破','Серыя забойстваў','Seria zabójstw'], control:['制御','Кантроль','Kontrola'], cast:['自動詠唱','Аўтакаст','Autoczar'],
 bleed:['出血','Крывацёк','Krwawienie'], crit:['会心','Крыт','Kryt'], poison:['毒','Яд','Trucizna'], bomb:['爆弾','Бомба','Bomba'], light:['光','Святло','Światło'], augment:['オーグメント','Аўгмент','Augment'], rage:['怒り','Лютасць','Furia']};
// Тексти меню прокачки (PERK_UI) — ja/be/pl.
var PERK_UI_I18N = {
 title:['部隊の強化','Прапампоўка атрада','Rozwój drużyny'], open:['強化 (L)','Прапампоўка (L)','Rozwój (L)'], close:['閉じる (L)','Закрыць (L)','Zamknij (L)'],
 hint:['猫を選び、カードを1枚選ぶ。EXPが続く限り何レベルでも買える。','Націсніце на ката, потым выберыце адну з яго картак. Можна купіць некалькі ўзроўняў, пакуль хапае EXP.','Kliknij kota, a potem wybierz jedną z jego kart. Możesz kupić kilka poziomów, póki starcza EXP.'],
 leader:['リーダー','Лідар','Lider'], style:['通常攻撃スタイル','Стыль АА','Styl AA'], aa:['通常攻撃強化','Узмацненне АА','Wzmocnienie AA'], perk:['バフ','Баф','Wzmocnienie'], key:['キー','КЛЮЧАВЫ','KLUCZOWY'],
 rank:['ランク','Ранг','Ranga'], cost:['代償','Кошт','Koszt'], banish:['追放','Выгнаць','Wygnaj'], reroll:['引き直し','Перакінуць','Losuj ponownie'],
 owned:['所持','Ужо ёсць','Już ma'], none:['まだない','пакуль нічога','na razie nic'], current:['標準','Стандарт','Standard'], noCards:['この猫のカードはもうない。','Для гэтага ката картак больш няма.','Dla tego kota nie ma już kart.'],
 need:['{0} EXP必要(所持{1})','Трэба {0} EXP (ёсць {1})','Potrzeba {0} EXP (masz {1})'], next:['Lv {0} → {1}: {2} EXP','Узр. {0} → {1}: {2} EXP','Poz. {0} → {1}: {2} EXP'],
 safe:['安全地帯：引き直し{0}、追放{1}','Сейф-зона: перакідванняў {0}, выгнанняў {1}','Strefa bezpieczna: losowań {0}, wygnań {1}'],
 unsafe:['引き直しと追放は安全地帯で無料。','Перакінуць і выгнаць можна бясплатна ў сейф-зонах.','Losowanie i wygnanie są darmowe w strefach bezpiecznych.']
};
(function applyPerkNamesI18n() {
    const langs = ['ja', 'be', 'pl'];
    for (const d of PERK_DEFS) { const row = PERK_NAMES_I18N[d.id]; if (row && d.name) langs.forEach((l, i) => { d.name[l] = row[i]; }); }
    for (const [id, row] of Object.entries(PERK_TAGS_I18N)) { const t = PERK_TAGS[id]; if (t) langs.forEach((l, i) => { t[l] = row[i]; }); }
})();
