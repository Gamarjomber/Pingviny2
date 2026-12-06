var PRESET_DEFAULTS = {
    leaderRadius: 7, unitRadius: 6, dashDuration: .48, dashCooldown: 3, dashSpeedMult: 2.3, brakeSpeedMult: .45, bounceMinAngleDeg: 45, bounceSpeedMult: 1.25, splitFirstDetachableIndex: 2, splitLinkHitRadius: 3, lazyBaseRadius: 12, lazyPerUnitRadius: .5, trailResampleStep: 2, spiralGrowth: .3, spiralDecay: 5.8
};
var makePreset = (e, t, n, r, i = false) => ({
    id: e, name: t, note: n, recommended: i, values: { ...PRESET_DEFAULTS, ...r }
});
var GOLDEN_RATIO = 1.618034;
var roundTo = (e, t) => Math.round(e / t) * t;
var makeGoldenPreset = (e, t, n, r, i, a, o, s = {}, c = false) => {
    let l = r / i;
    return makePreset(e, t, n, {
        leaderSpeed: r, speedAcceleration: roundTo(l, 5), speedDeceleration: Math.min(400, roundTo(l * GOLDEN_RATIO * GOLDEN_RATIO, 5)), speedResponseTime: Math.min(.6, Math.max(.06, roundTo(i / (GOLDEN_RATIO * GOLDEN_RATIO * GOLDEN_RATIO), .02))), turnSpeedLoss: roundTo(a, .01), turnRateDeg: roundTo(r / o * 180 / Math.PI, 5), minTurnRadiusBase: Math.max(2, roundTo(o * (1 - a), .5)), minTurnRadiusPerUnit: 0, spiralGrowth: 0, veloMinSpeed: Math.round(r * (1 - a)), unitSpacing: 28, ...s
    }, c);
};
function goldenPresets() {
    let e = 1 / (GOLDEN_RATIO * GOLDEN_RATIO), t = 1 / GOLDEN_RATIO, n = 1 - 1 / (GOLDEN_RATIO * GOLDEN_RATIO * GOLDEN_RATIO);
    return [
        makeGoldenPreset(`phi`, debugText("346"), debugText("347"), 63, .9, t, 8, {}, true), makeGoldenPreset(`phi-foot`, debugText("348"), debugText("349"), 48, .8, e, 6), makeGoldenPreset(`phi-bike`, debugText("350"), debugText("351"), 56, .85, .5, 7), makeGoldenPreset(`phi-moto`, debugText("352"), debugText("353"), 70, .8, t, 9), makeGoldenPreset(`phi-car`, debugText("354"), debugText("355"), 78, .75, .66, 11), makeGoldenPreset(`phi-cessna`, debugText("356"), debugText("357"), 63, 1.1, e, 14), makeGoldenPreset(`phi-glider`, debugText("358"), debugText("359"), 56, 1.4, .3, 18), makeGoldenPreset(`phi-jet`, debugText("360"), debugText("361"), 90, .6, .5, 12), makeGoldenPreset(`phi-tank`, debugText("362"), debugText("363"), 42, .6, n, 5), makeGoldenPreset(`phi-skate`, debugText("364"), debugText("365"), 66, 1, .44, 9.5, {})
    ];
}
var movementPresets = [
    ...goldenPresets(), makePreset(`v13`, debugText("366"), debugText("367"), {
        leaderSpeed: 63, turnRateDeg: 440, unitSpacing: 28, minTurnRadiusBase: 3.4, minTurnRadiusPerUnit: 0, spiralGrowth: 0, turnSpeedLoss: .8, speedAcceleration: 220, speedDeceleration: 350, speedResponseTime: .12, veloMinSpeed: 12
    }), makePreset(`natural`, debugText("368"), debugText("369"), {
        leaderSpeed: 63, turnRateDeg: 440, unitSpacing: 28, minTurnRadiusBase: 3.4, minTurnRadiusPerUnit: 0, spiralGrowth: 0, turnSpeedLoss: .8, speedAcceleration: 220, speedDeceleration: 350, speedResponseTime: .12, veloMinSpeed: 12, naturalMode: 1, naturalSway: 2.2, naturalBob: .6
    }), makePreset(`velo`, debugText("370"), debugText("371"), {
        leaderSpeed: 63, turnRateDeg: 220, unitSpacing: 28, minTurnRadiusBase: 8, minTurnRadiusPerUnit: 0, spiralGrowth: 0, turnSpeedLoss: .6, speedAcceleration: 80, speedDeceleration: 150, speedResponseTime: .24
    }), makePreset(`agile`, debugText("372"), debugText("373"), {
        leaderSpeed: 75, turnRateDeg: 430, unitSpacing: 12, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 10, minTurnRadiusPerUnit: .2
    }), makePreset(`fast`, debugText("374"), debugText("375"), {
        leaderSpeed: 90, turnRateDeg: 430, unitSpacing: 14, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 12, minTurnRadiusPerUnit: .2
    }), makePreset(`classic`, debugText("376"), debugText("377"), {
        leaderSpeed: 63, turnRateDeg: 365, unitSpacing: 14, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 10, minTurnRadiusPerUnit: .3
    }), makePreset(`wide`, debugText("378"), debugText("379"), {
        leaderSpeed: 63, turnRateDeg: 305, unitSpacing: 16, lazyMaxTurnFraction: 1, lazySmoothing: 16, minTurnRadiusBase: 12, minTurnRadiusPerUnit: .3
    }), makePreset(`heavy`, debugText("380"), debugText("381"), {
        leaderSpeed: 55, turnRateDeg: 265, unitSpacing: 16, lazyMaxTurnFraction: 1, lazySmoothing: 22, minTurnRadiusBase: 12, minTurnRadiusPerUnit: .3
    }), makePreset(`dense`, debugText("382"), debugText("383"), {
        leaderSpeed: 63, turnRateDeg: 455, unitSpacing: 12, lazyMaxTurnFraction: .8, lazySmoothing: 22, minTurnRadiusBase: 8, minTurnRadiusPerUnit: .2
    })
];
var getPreset = e => movementPresets.find(t => t.id === e);
var MOVEMENT_SAVE_KEY = `shadow.alpha.rc15.squad.` + alphaProfile;
var PRESET_SAVE_KEY = `shadow.alpha.rc9.preset.` + alphaProfile;
function loadMovementSettings() {
    const config = { ...DEFAULT_SQUAD_CONFIG, ...getPreset('natural')?.values };
    try {
        const current = localStorage.getItem(MOVEMENT_SAVE_KEY);
        const previous = localStorage.getItem(`shadow.alpha.rc13.squad.` + alphaProfile) ?? localStorage.getItem(`shadow.alpha.rc12.squad.` + alphaProfile) ?? localStorage.getItem(`shadow.alpha.rc11.squad.` + alphaProfile);
        const raw = current ?? previous ?? localStorage.getItem(`shadow.alpha.rc9.squad.` + alphaProfile) ?? localStorage.getItem(`shadow.alpha.rc7.squad.` + alphaProfile);
        if (raw) {
            const stored = JSON.parse(raw);
            if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
                if (!current && !previous && stored.splitThrowDistance === 30)
                    stored.splitThrowDistance = 60;
                if (!current && !previous && [17.5, 18.5].includes(stored.unitSpacing))
                    stored.unitSpacing += 2;
                if (!current) {
                    if (stored.warriorWaveLength === 26)
                        stored.warriorWaveLength = 58;
                    if (stored.warriorWaveRange === 66)
                        stored.warriorWaveRange = 90;
                    if (stored.warriorWaveWidth === 10)
                        stored.warriorWaveWidth = 16;
                }
                // Migrate the old default without discarding other saved tuning.
                if (stored.biteCooldown === .6 && stored.biteCooldownRevision !== 1)
                    stored.biteCooldown = .3;
                const defaults = { ...config };
                const internalBounds = {
                    leaderMaxHp: [1, 10000], veloMinSpeed: [0, 300],
                    rejoinPad: [0, 20], warriorWaveKnockback: [0, 1000], holdReturnWalk: [0, 1]
                };
                for (const key of Object.keys(defaults)) {
                    if (!Number.isFinite(stored[key]))
                        continue;
                    const control = movementControls.find(item => item.key === key);
                    const bounds = control ? [control.min, control.max] : internalBounds[key];
                    if (bounds) {
                        defaults[key] = clamp(stored[key], bounds[0], bounds[1]);
                    }
                }
                Object.assign(config, defaults);
            }
        }
    }
    catch {
        // Storage unavailable or malformed: preserve the default natural preset.
    }
    if ([1.6, 3, 3.2, 3.8, 5.5].includes(config.naturalSway))
        config.naturalSway = 2.2;
    config.naturalMode = config.naturalMode >= .5 ? 1 : 0;
    config.splitFirstDetachableIndex = 2;
    config.unitSpacing = Math.max(28, config.unitSpacing);
    config.dashDuration=.48;config.turnSpeedLoss=0;config.naturalMode=0;
    if (config.veloGuardShare === .15)
        config.veloGuardShare = 0;
    return config;
}
