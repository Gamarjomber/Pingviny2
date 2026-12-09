var COMMAND_SEND_COOLDOWN = .3;
// Tactical Command: перезарядка Deployment лідера (ЛКМ, коли котів у ланцюзі нема), с — від моменту висадки.
var LEADER_DEPLOY_COOLDOWN = 15;
// Перезарядка Deployment кота, с: відлік — коли кіт після підбору закінчив повертатися у стрій.
var CAT_DEPLOY_COOLDOWN = 8;
// Кота, відправленого в Deployment, не можна підібрати перші N секунд від відправки.
var COMMAND_PICKUP_LOCK = 3;
// Підібраний після падіння кіт N секунд безсмертний (ХП не падає нижче 1).
var REVIVE_GUARD = 2;
// RC37.90: у загоні гри максимум 4 коти (сцени ставлять squad.maxUnits до першого addUnit).
var SQUAD_MAX_CATS = 4;
// Бойовий гурт (дев-панель → Рух): коли вороги ближче за huddleRadius, ланцюг м'яко стискається в невеликий натовп за лідером.
// Слоти: [відставання вздовж маршруту, зсув убік] у частках відстані між котами; пари (0,1) і (2,3) стають пліч-о-пліч.
var HUDDLE_SLOTS = Object.freeze([
    [],
    [[.85, .35]],
    [[.8, -.5], [.95, .5]],
    [[.8, -.55], [.95, .55], [1.65, 0]],
    [[.8, -.55], [.95, .55], [1.6, -.32], [1.78, .4]]
]);
var HUDDLE_GATHER_TIME = .9;     // с: змійка → гурт
var HUDDLE_RELEASE_TIME = 1.6;   // с: гурт → змійка (розтягується повільніше, ніж збирається)
var HUDDLE_LINGER = 1.2;         // с: гурт тримається після того, як вороги відійшли
var HUDDLE_EXIT_FACTOR = 1.35;   // гістерезис: розпускаємось лише далі за huddleRadius × 1.35
var HUDDLE_SETTLE_SPEED = .7;    // частка крейсерської швидкості для бокового перешикування на місці
var HUDDLE_CATCH_BOOST = .45;    // запас підбігу в гурті (зовнішній бік повороту довший)
var DEFAULT_SQUAD_CONFIG = {
    leaderSpeed: 63, turnRateDeg: 220, leaderRadius: 7, leaderMaxHp: LEADER_BASE_HP, turnSpeedLoss: .8, speedAcceleration: 220, speedDeceleration: 350, speedResponseTime: .12, veloMinSpeed: 12, veloCounterTurn: 3.2, veloCounterRadius: .32, veloGuardShare: 0, unitRadius: 6, unitSpacing: 28, lazyBaseRadius: 4, lazyPerUnitRadius: .35, lazyMaxTurnFraction: .6, lazySmoothing: 22, trailResampleStep: 2, minTurnRadiusBase: 8, minTurnRadiusPerUnit: 0, spiralGrowth: 0, spiralDecay: 1.5, dashDuration: .48, dashCooldown: 3, dashSpeedMult: 2.3, brakeSpeedMult: .45, bounceMinAngleDeg: 45, bounceSpeedMult: 1.25, naturalMode: 0, naturalSway: 2.2, naturalBob: 1.2, huddleMode: 1, huddleRadius: 150, huddleSpread: 1, splitFirstDetachableIndex: 2, splitLinkHitRadius: 3, splitThrowDistance: 60, biteCooldown: .3, holdDuration: 30, holdReturnWalk: 0, holdMoveSpeed: 90, holdSpacingMult: 1.5, rejoinPad: 2, catchUpSpeedMult: 2, reviveHpFraction: .15, warriorWaveRange: 90, warriorWaveLength: 58, warriorWaveWidth: 16, warriorSlashTravel: 42, warriorWaveSpeed: 240, warriorWaveDamage: 16, warriorWaveInterval: 1.5, warriorWaveKnockback: 140, warriorAbilityDuration: 5, warriorAbilityCooldown: 18, warriorSlowMult: .5, warriorSlowRadius: 110, warriorShieldHalfArcDeg: 75, warriorTeamDamageMult: 1.12, warriorTeamCritMult: 1.5
};
var DOWN_TIMERS = [10, 7, 5, 3];
// hidden — повзунок не показується в дев-панелі (Откус і мертві ключі), але межі лишаються для завантаження збережених значень.
var movementControls = [
    { group: debugText("229"), key: `biteCooldown`, label: debugText("230"), hidden: true, min: .3, max: 1.2, step: .05 },
    {
        group: debugText("231"), key: `leaderSpeed`, label: debugText("200"), min: 40, max: 300, step: 1
    },
    {
        group: debugText("232"), key: `turnSpeedLoss`, label: debugText("233"), min: 0, max: .9, step: .05
    },
    {
        group: debugText("232"), key: `speedAcceleration`, label: debugText("234"), min: 20, max: 300, step: 5
    },
    {
        group: debugText("232"), key: `speedDeceleration`, label: debugText("235"), min: 20, max: 400, step: 5
    },
    {
        group: debugText("232"), key: `speedResponseTime`, label: debugText("236"), min: .06, max: .6, step: .02
    },
    {
        group: debugText("232"), key: `veloCounterTurn`, label: debugText("238"), min: 1, max: 5, step: .1
    },
    {
        group: debugText("232"), key: `veloCounterRadius`, label: debugText("239"), min: .15, max: 1, step: .01
    },
    {
        group: debugText("232"), key: `veloGuardShare`, label: debugText("240"), min: 0, max: .5, step: .01
    },
    {
        group: debugText("231"), key: `turnRateDeg`, label: debugText("241"), min: 60, max: 1400, step: 5
    },
    {
        group: debugText("231"), key: `leaderRadius`, label: debugText("242"), min: 3, max: 14, step: .5
    },
    {
        group: debugText("243"), key: `unitRadius`, label: debugText("244"), min: 3, max: 12, step: .5
    },
    {
        group: debugText("245"), key: `unitSpacing`, label: debugText("246"), min: 6, max: 30, step: .5
    },
    {
        group: debugText("245"), key: `lazyBaseRadius`, label: debugText("debug.baseRadius"), min: 0, max: 30, step: .5
    },
    {
        group: debugText("245"), key: `lazyPerUnitRadius`, label: debugText("debug.perUnitRadius"), min: 0, max: 2, step: .05
    },
    {
        group: debugText("245"), key: `lazyMaxTurnFraction`, label: debugText("247"), min: .2, max: 1, step: .05
    },
    {
        group: debugText("245"), key: `lazySmoothing`, label: debugText("248"), min: 2, max: 80, step: 1
    },
    {
        group: debugText("245"), key: `trailResampleStep`, label: debugText("debug.resample"), min: .5, max: 8, step: .5
    },
    {
        group: debugText("249"), key: `minTurnRadiusBase`, label: debugText("250"), min: 2, max: 60, step: .5
    },
    {
        group: debugText("249"), key: `minTurnRadiusPerUnit`, label: debugText("251"), min: 0, max: 3, step: .05
    },
    {
        group: debugText("249"), key: `spiralGrowth`, label: debugText("252"), min: 0, max: 1.5, step: .05
    },
    {
        group: debugText("249"), key: `spiralDecay`, label: debugText("253"), min: .1, max: 6, step: .1
    },
    {
        group: debugText("254"), key: `dashDuration`, label: debugText("255"), min: .1, max: 1, step: .05
    },
    {
        group: debugText("254"), key: `dashCooldown`, label: debugText("256"), min: .5, max: 8, step: .1
    },
    {
        group: debugText("254"), key: `dashSpeedMult`, label: debugText("257"), min: 1, max: 5, step: .1
    },
    {
        group: debugText("254"), key: `brakeSpeedMult`, label: debugText("258"), min: .1, max: 1, step: .05
    },
    {
        group: debugText("259"), key: `bounceMinAngleDeg`, label: debugText("260"), min: 15, max: 85, step: 1
    },
    {
        group: debugText("259"), key: `bounceSpeedMult`, label: debugText("261"), min: 1, max: 1.6, step: .05
    },
    {
        group: debugText("262"), key: `naturalMode`, label: debugText("263"), min: 0, max: 1, step: 1
    },
    {
        group: debugText("262"), key: `naturalSway`, label: debugText("264"), min: 0, max: 3.8, step: .1
    },
    {
        group: debugText("262"), key: `naturalBob`, label: debugText("265"), min: 0, max: 4, step: .1
    },
    {
        group: debugText("debug.huddle"), key: `huddleMode`, hidden: true, label: debugText("debug.huddleMode"), min: 0, max: 1, step: 1
    },
    {
        group: debugText("debug.huddle"), key: `huddleRadius`, hidden: true, label: debugText("debug.huddleRadius"), min: 60, max: 320, step: 5
    },
    {
        group: debugText("debug.huddle"), key: `huddleSpread`, hidden: true, label: debugText("debug.huddleSpread"), min: .5, max: 1.6, step: .05
    },
    {
        group: debugText("229"), key: `splitFirstDetachableIndex`, label: debugText("266"), hidden: true, min: 2, max: 12, step: 1
    },
    {
        group: debugText("229"), key: `splitLinkHitRadius`, label: debugText("267"), hidden: true, min: .5, max: 8, step: .5
    },
    {
        group: debugText("268"), key: `holdDuration`, label: debugText("269"), min: 5, max: 60, step: 1
    },
    {
        group: debugText("268"), key: `holdMoveSpeed`, label: debugText("270"), min: 20, max: 300, step: 5
    },
    {
        group: debugText("268"), key: `splitThrowDistance`, label: debugText("271"), min: 0, max: 120, step: 2
    }, {
        group: debugText("268"), key: `holdSpacingMult`, label: debugText("272"), hidden: true, min: .8, max: 3, step: .1
    },
    {
        group: debugText("268"), key: `catchUpSpeedMult`, label: debugText("273"), min: 1, max: 4, step: .1
    },
    {
        group: debugText("274"), key: `warriorWaveRange`, label: debugText("275"), min: 20, max: 200, step: 5
    },
    {
        group: debugText("274"), key: `warriorWaveLength`, label: debugText("276"), min: 8, max: 100, step: 1
    },
    {
        group: debugText("274"), key: `warriorSlashTravel`, label: debugText("277"), hidden: true, min: 10, max: 150, step: 1
    },
    {
        group: debugText("274"), key: `warriorWaveWidth`, label: debugText("278"), hidden: true, min: 4, max: 60, step: 1
    },
    {
        group: debugText("274"), key: `warriorWaveSpeed`, label: debugText("279"), min: 60, max: 600, step: 10
    },
    {
        group: debugText("274"), key: `warriorWaveDamage`, label: debugText("280"), min: 1, max: 80, step: 1
    },
    {
        group: debugText("274"), key: `warriorWaveInterval`, label: debugText("281"), min: .15, max: 3, step: .05
    },
    {
        group: debugText("282"), key: `warriorAbilityDuration`, label: debugText("283"), min: 1, max: 20, step: .5
    },
    {
        group: debugText("282"), key: `warriorAbilityCooldown`, label: debugText("284"), min: 2, max: 90, step: 1
    },
    {
        group: debugText("282"), key: `warriorSlowMult`, label: debugText("285"), min: .1, max: 1, step: .05
    },
    {
        group: debugText("282"), key: `warriorSlowRadius`, label: debugText("286"), min: 30, max: 300, step: 5
    },
    {
        group: debugText("282"), key: `warriorShieldHalfArcDeg`, label: debugText("287"), min: 20, max: 180, step: 5
    },
    {
        group: debugText("282"), key: `warriorTeamDamageMult`, label: debugText("289"), min: 1, max: 3, step: .05
    },
    {
        group: debugText("282"), key: `warriorTeamCritMult`, label: debugText("290"), min: 1, max: 3, step: .05
    },
    {
        group: debugText("297"), key: `reviveHpFraction`, label: debugText("298"), min: .05, max: .6, step: .01
    }
];
var HERO_COLOR = 14266698;
var SHADOW_COLOR = 1183002;
var OTHER_COLOR = 6737151;
function shadeColor(e, t) {
    let n = (e >> 16 & 255) * t, r = (e >> 8 & 255) * t, i = (e & 255) * t;
    return Math.round(n) << 16 | Math.round(r) << 8 | Math.round(i);
}
