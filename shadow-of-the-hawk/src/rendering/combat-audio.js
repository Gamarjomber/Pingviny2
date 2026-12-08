// RC37.82 (EFB): повнометражні записані звуки, банки з перемішуванням, резерв поліфонії, м'який лімітер.
// Кроки за поверхнею, вітер у лісі, нагороди (скрині, золото, EXP, рівень).
// RC37.90: аудіо з EFB RC37.82 — окремі WAV в assets/audio (вбудовуються збіркою як data URI).
var COMBAT_AUDIO_FILES = {
    "FSPBeas_Run_01": "__SHADOW_ASSET_audio/FSPBeas_Run_01.wav__",
    "FSPBeas_Run_02": "__SHADOW_ASSET_audio/FSPBeas_Run_02.wav__",
    "FSPBeas_Run_03": "__SHADOW_ASSET_audio/FSPBeas_Run_03.wav__",
    "FSPBeas_Run_04": "__SHADOW_ASSET_audio/FSPBeas_Run_04.wav__",
    "FSPBeas_Run_05": "__SHADOW_ASSET_audio/FSPBeas_Run_05.wav__",
    "FSPBeas_Run_06": "__SHADOW_ASSET_audio/FSPBeas_Run_06.wav__",
    "FSPBeas_Walk_01": "__SHADOW_ASSET_audio/FSPBeas_Walk_01.wav__",
    "FSPBeas_Walk_02": "__SHADOW_ASSET_audio/FSPBeas_Walk_02.wav__",
    "FSPBeas_Walk_03": "__SHADOW_ASSET_audio/FSPBeas_Walk_03.wav__",
    "FSPBeas_Walk_04": "__SHADOW_ASSET_audio/FSPBeas_Walk_04.wav__",
    "FSPBeas_Walk_05": "__SHADOW_ASSET_audio/FSPBeas_Walk_05.wav__",
    "FSPBeas_Walk_06": "__SHADOW_ASSET_audio/FSPBeas_Walk_06.wav__",
    "FSPCrea_Run_01": "__SHADOW_ASSET_audio/FSPCrea_Run_01.wav__",
    "FSPCrea_Run_02": "__SHADOW_ASSET_audio/FSPCrea_Run_02.wav__",
    "FSPCrea_Run_03": "__SHADOW_ASSET_audio/FSPCrea_Run_03.wav__",
    "FSPCrea_Run_04": "__SHADOW_ASSET_audio/FSPCrea_Run_04.wav__",
    "FSPCrea_Run_05": "__SHADOW_ASSET_audio/FSPCrea_Run_05.wav__",
    "FSPCrea_Run_06": "__SHADOW_ASSET_audio/FSPCrea_Run_06.wav__",
    "FSPCrea_Walk_01": "__SHADOW_ASSET_audio/FSPCrea_Walk_01.wav__",
    "FSPCrea_Walk_02": "__SHADOW_ASSET_audio/FSPCrea_Walk_02.wav__",
    "FSPCrea_Walk_03": "__SHADOW_ASSET_audio/FSPCrea_Walk_03.wav__",
    "FSPCrea_Walk_04": "__SHADOW_ASSET_audio/FSPCrea_Walk_04.wav__",
    "FSPCrea_Walk_05": "__SHADOW_ASSET_audio/FSPCrea_Walk_05.wav__",
    "FSPCrea_Walk_06": "__SHADOW_ASSET_audio/FSPCrea_Walk_06.wav__",
    "FSPDirt_Run_01": "__SHADOW_ASSET_audio/FSPDirt_Run_01.wav__",
    "FSPDirt_Run_02": "__SHADOW_ASSET_audio/FSPDirt_Run_02.wav__",
    "FSPDirt_Run_03": "__SHADOW_ASSET_audio/FSPDirt_Run_03.wav__",
    "FSPDirt_Run_04": "__SHADOW_ASSET_audio/FSPDirt_Run_04.wav__",
    "FSPDirt_Run_05": "__SHADOW_ASSET_audio/FSPDirt_Run_05.wav__",
    "FSPDirt_Run_06": "__SHADOW_ASSET_audio/FSPDirt_Run_06.wav__",
    "FSPDirt_Walk_01": "__SHADOW_ASSET_audio/FSPDirt_Walk_01.wav__",
    "FSPDirt_Walk_02": "__SHADOW_ASSET_audio/FSPDirt_Walk_02.wav__",
    "FSPDirt_Walk_03": "__SHADOW_ASSET_audio/FSPDirt_Walk_03.wav__",
    "FSPDirt_Walk_04": "__SHADOW_ASSET_audio/FSPDirt_Walk_04.wav__",
    "FSPDirt_Walk_05": "__SHADOW_ASSET_audio/FSPDirt_Walk_05.wav__",
    "FSPDirt_Walk_06": "__SHADOW_ASSET_audio/FSPDirt_Walk_06.wav__",
    "FSPGole_Run_01": "__SHADOW_ASSET_audio/FSPGole_Run_01.wav__",
    "FSPGole_Run_02": "__SHADOW_ASSET_audio/FSPGole_Run_02.wav__",
    "FSPGole_Run_03": "__SHADOW_ASSET_audio/FSPGole_Run_03.wav__",
    "FSPGole_Run_04": "__SHADOW_ASSET_audio/FSPGole_Run_04.wav__",
    "FSPGole_Run_05": "__SHADOW_ASSET_audio/FSPGole_Run_05.wav__",
    "FSPGole_Run_06": "__SHADOW_ASSET_audio/FSPGole_Run_06.wav__",
    "FSPGole_Walk_01": "__SHADOW_ASSET_audio/FSPGole_Walk_01.wav__",
    "FSPGole_Walk_02": "__SHADOW_ASSET_audio/FSPGole_Walk_02.wav__",
    "FSPGole_Walk_03": "__SHADOW_ASSET_audio/FSPGole_Walk_03.wav__",
    "FSPGole_Walk_04": "__SHADOW_ASSET_audio/FSPGole_Walk_04.wav__",
    "FSPGole_Walk_05": "__SHADOW_ASSET_audio/FSPGole_Walk_05.wav__",
    "FSPGole_Walk_06": "__SHADOW_ASSET_audio/FSPGole_Walk_06.wav__",
    "FSPGras_Run_01": "__SHADOW_ASSET_audio/FSPGras_Run_01.wav__",
    "FSPGras_Run_02": "__SHADOW_ASSET_audio/FSPGras_Run_02.wav__",
    "FSPGras_Run_03": "__SHADOW_ASSET_audio/FSPGras_Run_03.wav__",
    "FSPGras_Run_04": "__SHADOW_ASSET_audio/FSPGras_Run_04.wav__",
    "FSPGras_Run_05": "__SHADOW_ASSET_audio/FSPGras_Run_05.wav__",
    "FSPGras_Run_06": "__SHADOW_ASSET_audio/FSPGras_Run_06.wav__",
    "FSPGras_Walk_01": "__SHADOW_ASSET_audio/FSPGras_Walk_01.wav__",
    "FSPGras_Walk_02": "__SHADOW_ASSET_audio/FSPGras_Walk_02.wav__",
    "FSPGras_Walk_03": "__SHADOW_ASSET_audio/FSPGras_Walk_03.wav__",
    "FSPGras_Walk_04": "__SHADOW_ASSET_audio/FSPGras_Walk_04.wav__",
    "FSPGras_Walk_05": "__SHADOW_ASSET_audio/FSPGras_Walk_05.wav__",
    "FSPGras_Walk_06": "__SHADOW_ASSET_audio/FSPGras_Walk_06.wav__",
    "FSPInsc_Run_01": "__SHADOW_ASSET_audio/FSPInsc_Run_01.wav__",
    "FSPInsc_Run_02": "__SHADOW_ASSET_audio/FSPInsc_Run_02.wav__",
    "FSPInsc_Run_03": "__SHADOW_ASSET_audio/FSPInsc_Run_03.wav__",
    "FSPInsc_Run_04": "__SHADOW_ASSET_audio/FSPInsc_Run_04.wav__",
    "FSPInsc_Run_05": "__SHADOW_ASSET_audio/FSPInsc_Run_05.wav__",
    "FSPInsc_Run_06": "__SHADOW_ASSET_audio/FSPInsc_Run_06.wav__",
    "FSPInsc_Walk_01": "__SHADOW_ASSET_audio/FSPInsc_Walk_01.wav__",
    "FSPInsc_Walk_02": "__SHADOW_ASSET_audio/FSPInsc_Walk_02.wav__",
    "FSPInsc_Walk_03": "__SHADOW_ASSET_audio/FSPInsc_Walk_03.wav__",
    "FSPInsc_Walk_04": "__SHADOW_ASSET_audio/FSPInsc_Walk_04.wav__",
    "FSPInsc_Walk_05": "__SHADOW_ASSET_audio/FSPInsc_Walk_05.wav__",
    "FSPInsc_Walk_06": "__SHADOW_ASSET_audio/FSPInsc_Walk_06.wav__",
    "FSPLeav_Run_01": "__SHADOW_ASSET_audio/FSPLeav_Run_01.wav__",
    "FSPLeav_Run_02": "__SHADOW_ASSET_audio/FSPLeav_Run_02.wav__",
    "FSPLeav_Run_03": "__SHADOW_ASSET_audio/FSPLeav_Run_03.wav__",
    "FSPLeav_Run_04": "__SHADOW_ASSET_audio/FSPLeav_Run_04.wav__",
    "FSPLeav_Run_05": "__SHADOW_ASSET_audio/FSPLeav_Run_05.wav__",
    "FSPLeav_Run_06": "__SHADOW_ASSET_audio/FSPLeav_Run_06.wav__",
    "FSPLeav_Walk_01": "__SHADOW_ASSET_audio/FSPLeav_Walk_01.wav__",
    "FSPLeav_Walk_02": "__SHADOW_ASSET_audio/FSPLeav_Walk_02.wav__",
    "FSPLeav_Walk_03": "__SHADOW_ASSET_audio/FSPLeav_Walk_03.wav__",
    "FSPLeav_Walk_04": "__SHADOW_ASSET_audio/FSPLeav_Walk_04.wav__",
    "FSPLeav_Walk_05": "__SHADOW_ASSET_audio/FSPLeav_Walk_05.wav__",
    "FSPLeav_Walk_06": "__SHADOW_ASSET_audio/FSPLeav_Walk_06.wav__",
    "FSPMudd_Run_01": "__SHADOW_ASSET_audio/FSPMudd_Run_01.wav__",
    "FSPMudd_Run_02": "__SHADOW_ASSET_audio/FSPMudd_Run_02.wav__",
    "FSPMudd_Run_03": "__SHADOW_ASSET_audio/FSPMudd_Run_03.wav__",
    "FSPMudd_Run_04": "__SHADOW_ASSET_audio/FSPMudd_Run_04.wav__",
    "FSPMudd_Run_05": "__SHADOW_ASSET_audio/FSPMudd_Run_05.wav__",
    "FSPMudd_Run_06": "__SHADOW_ASSET_audio/FSPMudd_Run_06.wav__",
    "FSPMudd_Walk_01": "__SHADOW_ASSET_audio/FSPMudd_Walk_01.wav__",
    "FSPMudd_Walk_02": "__SHADOW_ASSET_audio/FSPMudd_Walk_02.wav__",
    "FSPMudd_Walk_03": "__SHADOW_ASSET_audio/FSPMudd_Walk_03.wav__",
    "FSPMudd_Walk_04": "__SHADOW_ASSET_audio/FSPMudd_Walk_04.wav__",
    "FSPMudd_Walk_05": "__SHADOW_ASSET_audio/FSPMudd_Walk_05.wav__",
    "FSPMudd_Walk_06": "__SHADOW_ASSET_audio/FSPMudd_Walk_06.wav__",
    "FSPSton_Run_01": "__SHADOW_ASSET_audio/FSPSton_Run_01.wav__",
    "FSPSton_Run_02": "__SHADOW_ASSET_audio/FSPSton_Run_02.wav__",
    "FSPSton_Run_03": "__SHADOW_ASSET_audio/FSPSton_Run_03.wav__",
    "FSPSton_Run_04": "__SHADOW_ASSET_audio/FSPSton_Run_04.wav__",
    "FSPSton_Run_05": "__SHADOW_ASSET_audio/FSPSton_Run_05.wav__",
    "FSPSton_Run_06": "__SHADOW_ASSET_audio/FSPSton_Run_06.wav__",
    "FSPSton_Walk_01": "__SHADOW_ASSET_audio/FSPSton_Walk_01.wav__",
    "FSPSton_Walk_02": "__SHADOW_ASSET_audio/FSPSton_Walk_02.wav__",
    "FSPSton_Walk_03": "__SHADOW_ASSET_audio/FSPSton_Walk_03.wav__",
    "FSPSton_Walk_04": "__SHADOW_ASSET_audio/FSPSton_Walk_04.wav__",
    "FSPSton_Walk_05": "__SHADOW_ASSET_audio/FSPSton_Walk_05.wav__",
    "FSPSton_Walk_06": "__SHADOW_ASSET_audio/FSPSton_Walk_06.wav__",
    "FSPWood_Run_01": "__SHADOW_ASSET_audio/FSPWood_Run_01.wav__",
    "FSPWood_Run_02": "__SHADOW_ASSET_audio/FSPWood_Run_02.wav__",
    "FSPWood_Run_03": "__SHADOW_ASSET_audio/FSPWood_Run_03.wav__",
    "FSPWood_Run_04": "__SHADOW_ASSET_audio/FSPWood_Run_04.wav__",
    "FSPWood_Run_05": "__SHADOW_ASSET_audio/FSPWood_Run_05.wav__",
    "FSPWood_Run_06": "__SHADOW_ASSET_audio/FSPWood_Run_06.wav__",
    "FSPWood_Walk_01": "__SHADOW_ASSET_audio/FSPWood_Walk_01.wav__",
    "FSPWood_Walk_02": "__SHADOW_ASSET_audio/FSPWood_Walk_02.wav__",
    "FSPWood_Walk_03": "__SHADOW_ASSET_audio/FSPWood_Walk_03.wav__",
    "FSPWood_Walk_04": "__SHADOW_ASSET_audio/FSPWood_Walk_04.wav__",
    "FSPWood_Walk_05": "__SHADOW_ASSET_audio/FSPWood_Walk_05.wav__",
    "FSPWood_Walk_06": "__SHADOW_ASSET_audio/FSPWood_Walk_06.wav__",
    "air_burst": "__SHADOW_ASSET_audio/air_burst.wav__",
    "ambient_wind": "__SHADOW_ASSET_audio/ambient_wind.wav__",
    "brick_on_brick": "__SHADOW_ASSET_audio/brick_on_brick.wav__",
    "bricks_crunchy": "__SHADOW_ASSET_audio/bricks_crunchy.wav__",
    "chest_open": "__SHADOW_ASSET_audio/chest_open.wav__",
    "clothing_1": "__SHADOW_ASSET_audio/clothing_1.wav__",
    "clothing_2": "__SHADOW_ASSET_audio/clothing_2.wav__",
    "clothing_thud": "__SHADOW_ASSET_audio/clothing_thud.wav__",
    "crunch_quick": "__SHADOW_ASSET_audio/crunch_quick.wav__",
    "drop_muffled": "__SHADOW_ASSET_audio/drop_muffled.wav__",
    "elastic_twang": "__SHADOW_ASSET_audio/elastic_twang.wav__",
    "fire_lighting": "__SHADOW_ASSET_audio/fire_lighting.wav__",
    "grass_shuffle": "__SHADOW_ASSET_audio/grass_shuffle.wav__",
    "harpsichord_level_start": "__SHADOW_ASSET_audio/harpsichord_level_start.wav__",
    "harsh_thud": "__SHADOW_ASSET_audio/harsh_thud.wav__",
    "hit_muffled": "__SHADOW_ASSET_audio/hit_muffled.wav__",
    "hit_muffled_2": "__SHADOW_ASSET_audio/hit_muffled_2.wav__",
    "impact_heavy_dull": "__SHADOW_ASSET_audio/impact_heavy_dull.wav__",
    "impact_heavy_dull_2": "__SHADOW_ASSET_audio/impact_heavy_dull_2.wav__",
    "impact_wet": "__SHADOW_ASSET_audio/impact_wet.wav__",
    "impact_wet_big": "__SHADOW_ASSET_audio/impact_wet_big.wav__",
    "kick": "__SHADOW_ASSET_audio/kick.wav__",
    "land_in_dirt": "__SHADOW_ASSET_audio/land_in_dirt.wav__",
    "land_in_grass": "__SHADOW_ASSET_audio/land_in_grass.wav__",
    "metal_blunt_tap": "__SHADOW_ASSET_audio/metal_blunt_tap.wav__",
    "metal_clang": "__SHADOW_ASSET_audio/metal_clang.wav__",
    "punch_2": "__SHADOW_ASSET_audio/punch_2.wav__",
    "punch_3": "__SHADOW_ASSET_audio/punch_3.wav__",
    "shot_muffled": "__SHADOW_ASSET_audio/shot_muffled.wav__",
    "slap": "__SHADOW_ASSET_audio/slap.wav__",
    "snap": "__SHADOW_ASSET_audio/snap.wav__",
    "stone_on_stone": "__SHADOW_ASSET_audio/stone_on_stone.wav__",
    "stone_rumble": "__SHADOW_ASSET_audio/stone_rumble.wav__",
    "stone_scrape": "__SHADOW_ASSET_audio/stone_scrape.wav__",
    "sweep_quick_1": "__SHADOW_ASSET_audio/sweep_quick_1.wav__",
    "sweep_quick_2": "__SHADOW_ASSET_audio/sweep_quick_2.wav__",
    "sweep_quick_3": "__SHADOW_ASSET_audio/sweep_quick_3.wav__",
    "sweep_slow_1": "__SHADOW_ASSET_audio/sweep_slow_1.wav__",
    "sweep_slow_2": "__SHADOW_ASSET_audio/sweep_slow_2.wav__",
    "swipe": "__SHADOW_ASSET_audio/swipe.wav__",
    "sword_clash": "__SHADOW_ASSET_audio/sword_clash.wav__",
    "sword_clash_2": "__SHADOW_ASSET_audio/sword_clash_2.wav__",
    "sword_light": "__SHADOW_ASSET_audio/sword_light.wav__",
    "sword_slice": "__SHADOW_ASSET_audio/sword_slice.wav__",
    "sword_unsheath": "__SHADOW_ASSET_audio/sword_unsheath.wav__",
    "whoosh_1": "__SHADOW_ASSET_audio/whoosh_1.wav__",
    "whoosh_2": "__SHADOW_ASSET_audio/whoosh_2.wav__",
    "wood_on_stone": "__SHADOW_ASSET_audio/wood_on_stone.wav__",
    "wood_small_hollow": "__SHADOW_ASSET_audio/wood_small_hollow.wav__",
    "xp_original": "__SHADOW_ASSET_audio/xp_original.wav__"
};
var combatEffectsVolume=.65;
function getCombatEffectsVolume(){try{const v=localStorage.getItem('shadow.contact.volume');if(v!==null&&Number.isFinite(Number(v)))combatEffectsVolume=clamp(Number(v),0,1);}catch{}return combatEffectsVolume;}
function setCombatEffectsVolume(value){combatEffectsVolume=clamp(value,0,1);try{localStorage.setItem('shadow.contact.volume',String(combatEffectsVolume));}catch{}}
var EFB_AUDIO_BANKS={"knight":["metal_blunt_tap","metal_clang","harsh_thud"],"warrior":["sword_slice","sword_light","swipe"],"swordsman":["sword_light","sword_slice","swipe"],"rogue":["swipe","whoosh_1","sword_light"],"archer":["elastic_twang","snap"],"gunner":["shot_muffled"],"mage":["fire_lighting","air_burst"],"priest":["air_burst","sweep_quick_2","whoosh_1"],"bard":["sweep_quick_1","sweep_quick_3","whoosh_1"],"heal":["sweep_slow_1","sweep_slow_2"],"steel":["sword_clash","sword_clash_2","metal_clang"],"flesh":["impact_wet","crunch_quick","punch_2","punch_3","impact_wet_big"],"lightHit":["kick","punch_2","slap","hit_muffled"],"heavyHit":["impact_heavy_dull","impact_heavy_dull_2","harsh_thud","hit_muffled_2"],"wall":["stone_on_stone","brick_on_brick","wood_on_stone"],"blast":["air_burst","stone_rumble","impact_heavy_dull_2"],"block":["sword_clash","sword_clash_2","metal_blunt_tap"],"chest":["chest_open"],"levelup":["harpsichord_level_start"],"dash":["whoosh_1","whoosh_2"],"deploy":["land_in_dirt","land_in_grass","grass_shuffle"],"rejoin":["clothing_1","clothing_2"],"down":["clothing_thud","drop_muffled"],"revive":["clothing_1","sweep_slow_1"],"skill_knight":["stone_on_stone","impact_heavy_dull","bricks_crunchy"],"hold_knight":["stone_rumble","impact_heavy_dull_2","stone_scrape"],"skill_warrior":["sword_slice","whoosh_2","sword_unsheath"],"hold_warrior":["sword_slice","harsh_thud","impact_heavy_dull_2"],"skill_swordsman":["sword_clash_2","sword_slice"],"hold_swordsman":["sword_clash","sword_light"],"skill_rogue":["swipe","whoosh_1"],"hold_rogue":["crunch_quick","sword_light"],"skill_archer":["elastic_twang","snap"],"hold_archer":["wood_small_hollow","elastic_twang"],"skill_mage":["fire_lighting","air_burst"],"hold_mage":["fire_lighting","stone_rumble"],"skill_priest":["air_burst","sweep_slow_2","whoosh_2"],"hold_priest":["sweep_slow_1","air_burst","sweep_slow_2"],"skill_gunner":["shot_muffled"],"hold_gunner":["shot_muffled"],"skill_bard":["sweep_slow_2","whoosh_2"],"hold_bard":["air_burst","sweep_slow_1"],"death":["drop_muffled","clothing_thud"],"wind":["ambient_wind"],"step_dirt_walk":["FSPDirt_Walk_01","FSPDirt_Walk_02","FSPDirt_Walk_03","FSPDirt_Walk_04","FSPDirt_Walk_05","FSPDirt_Walk_06"],"step_dirt_run":["FSPDirt_Run_01","FSPDirt_Run_02","FSPDirt_Run_03","FSPDirt_Run_04","FSPDirt_Run_05","FSPDirt_Run_06"],"step_grass_walk":["FSPGras_Walk_01","FSPGras_Walk_02","FSPGras_Walk_03","FSPGras_Walk_04","FSPGras_Walk_05","FSPGras_Walk_06"],"step_grass_run":["FSPGras_Run_01","FSPGras_Run_02","FSPGras_Run_03","FSPGras_Run_04","FSPGras_Run_05","FSPGras_Run_06"],"step_leaves_walk":["FSPLeav_Walk_01","FSPLeav_Walk_02","FSPLeav_Walk_03","FSPLeav_Walk_04","FSPLeav_Walk_05","FSPLeav_Walk_06"],"step_leaves_run":["FSPLeav_Run_01","FSPLeav_Run_02","FSPLeav_Run_03","FSPLeav_Run_04","FSPLeav_Run_05","FSPLeav_Run_06"],"step_stone_walk":["FSPSton_Walk_01","FSPSton_Walk_02","FSPSton_Walk_03","FSPSton_Walk_04","FSPSton_Walk_05","FSPSton_Walk_06"],"step_stone_run":["FSPSton_Run_01","FSPSton_Run_02","FSPSton_Run_03","FSPSton_Run_04","FSPSton_Run_05","FSPSton_Run_06"],"step_wood_walk":["FSPWood_Walk_01","FSPWood_Walk_02","FSPWood_Walk_03","FSPWood_Walk_04","FSPWood_Walk_05","FSPWood_Walk_06"],"step_wood_run":["FSPWood_Run_01","FSPWood_Run_02","FSPWood_Run_03","FSPWood_Run_04","FSPWood_Run_05","FSPWood_Run_06"],"step_mud_walk":["FSPMudd_Walk_01","FSPMudd_Walk_02","FSPMudd_Walk_03","FSPMudd_Walk_04","FSPMudd_Walk_05","FSPMudd_Walk_06"],"step_mud_run":["FSPMudd_Run_01","FSPMudd_Run_02","FSPMudd_Run_03","FSPMudd_Run_04","FSPMudd_Run_05","FSPMudd_Run_06"],"step_beast_walk":["FSPBeas_Walk_01","FSPBeas_Walk_02","FSPBeas_Walk_03","FSPBeas_Walk_04","FSPBeas_Walk_05","FSPBeas_Walk_06"],"step_beast_run":["FSPBeas_Run_01","FSPBeas_Run_02","FSPBeas_Run_03","FSPBeas_Run_04","FSPBeas_Run_05","FSPBeas_Run_06"],"step_creature_walk":["FSPCrea_Walk_01","FSPCrea_Walk_02","FSPCrea_Walk_03","FSPCrea_Walk_04","FSPCrea_Walk_05","FSPCrea_Walk_06"],"step_creature_run":["FSPCrea_Run_01","FSPCrea_Run_02","FSPCrea_Run_03","FSPCrea_Run_04","FSPCrea_Run_05","FSPCrea_Run_06"],"step_insect_walk":["FSPInsc_Walk_01","FSPInsc_Walk_02","FSPInsc_Walk_03","FSPInsc_Walk_04","FSPInsc_Walk_05","FSPInsc_Walk_06"],"step_insect_run":["FSPInsc_Run_01","FSPInsc_Run_02","FSPInsc_Run_03","FSPInsc_Run_04","FSPInsc_Run_05","FSPInsc_Run_06"],"step_golem_walk":["FSPGole_Walk_01","FSPGole_Walk_02","FSPGole_Walk_03","FSPGole_Walk_04","FSPGole_Walk_05","FSPGole_Walk_06"],"step_golem_run":["FSPGole_Run_01","FSPGole_Run_02","FSPGole_Run_03","FSPGole_Run_04","FSPGole_Run_05","FSPGole_Run_06"],"xp":["xp_original"],"coin":["metal_blunt_tap"],"forge":["metal_clang","sword_clash"],"item":["clothing_1","clothing_2"],"plate":["stone_scrape","stone_on_stone"],"ruins":["stone_rumble","harpsichord_level_start"],"seal":["bricks_crunchy","stone_rumble"],"stat":["sweep_quick_2"],"phoenix":["fire_lighting","air_burst"]};
// RC37.82. Full-length native audio, bank shuffle, reserved polyphony, soft peak protection.
var EFB_AUDIO_CACHE=new WeakMap();
const EFB_AUDIO_MIX={
    categories:{
        combat:{gain:.82,voices:12},impact:{gain:.63,voices:14},
        skill:{gain:.91,voices:10},steps:{gain:.29,voices:9},
        foley:{gain:.54,voices:6},reward:{gain:.82,voices:7},ambient:{gain:.18,voices:1},
    },
    master:.72,
    voiceLimit:52,
    reserveAt:{background:28,ordinary:40},
    limiter:{threshold:-2,knee:2,ratio:12,attack:.002,release:.13},
};
const EFB_SOUND_FIELDS=[
    ['gain','Event gain',0,1.25,1,.01],['pitch','Pitch ratio',.5,2,1,.01],
    ['variation','Pitch variation',-1,.25,-1,.005],
    ['pan','Pan offset',-1,1,0,.05],['spread','Stereo width',0,2,1,.05],
    ['rolloff','Distance rolloff',0,2,1,.05],
];
const soundLabProfile=createLabProfile('combat-audio','efb.combat-audio.v1',value=>{
    const mix=labRecord(value.mix)??{}, categories=labRecord(mix.categories)??{}, banks=labRecord(value.banks)??{};
    const tuning={mix:{master:labNumber(mix.master,0,1,EFB_AUDIO_MIX.master),categories:{}},banks:{}};
    for(const [key,original] of Object.entries(EFB_AUDIO_MIX.categories)){
        tuning.mix.categories[key]=labNumber(categories[key],0,1,original.gain);
    }
    for(const [key,files] of Object.entries(EFB_AUDIO_BANKS)){
        const bank=labRecord(banks[key]);if(!bank)continue;
        const entry={sample:files.includes(bank.sample)?bank.sample:''};
        for(const [field,,min,max,fallback] of EFB_SOUND_FIELDS)entry[field]=labNumber(bank[field],min,max,fallback);
        if(entry.variation<0)entry.variation=-1;
        tuning.banks[key]=entry;
    }
    return tuning;
});
function bindCombatAudio(scene,bus){
    const ctx=scene.sound?.context;if(!ctx?.createBuffer||!ctx?.createDynamicsCompressor)return;
    const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor(),voices=new Set(),recent=new Map(),shuffle=new Map(),steps=new Map();
    const mix=EFB_AUDIO_MIX,channels={},voiceCount={};
    for(const [key,category] of Object.entries(mix.categories)){
        const channel=ctx.createGain();
        channel.gain.value=category.gain;
        channel.connect(master);
        channels[key]=channel;
        voiceCount[key]=0;
    }
    getCombatEffectsVolume();
    let lastProfile=soundLabProfile.current();
    const syncMix=()=>{
        const profile=soundLabProfile.current();
        if(lastProfile===profile&&volume===combatEffectsVolume)return;
        volume=combatEffectsVolume;lastProfile=profile;
        master.gain.setTargetAtTime(volume*profile.mix.master,ctx.currentTime,.025);
        for(const [key,channel] of Object.entries(channels))channel.gain.setTargetAtTime(profile.mix.categories[key],ctx.currentTime,.025);
    };
    master.connect(limiter);
    for(const [key,value] of Object.entries(mix.limiter))limiter[key].value=value;
    limiter.connect(ctx.destination);
    let cache=EFB_AUDIO_CACHE.get(ctx);if(!cache){cache=new Map();EFB_AUDIO_CACHE.set(ctx,cache);}
    let volume=combatEffectsVolume,closed=false,suspended=false,serial=0,lastXp=-Infinity,lastWind=-Infinity,lastClock=null;
    master.gain.value=volume*lastProfile.mix.master;
    for(const [key,channel] of Object.entries(channels))channel.gain.value=lastProfile.mix.categories[key];
    const buffers=new Map();
    const load=name=>{if(!cache.has(name)){const p=Promise.resolve().then(()=>{const uri=COMBAT_AUDIO_FILES[name];if(!uri)throw new Error('Missing audio '+name);const b64=uri.slice(uri.indexOf(',')+1);const str=atob(b64),raw=new Uint8Array(str.length);for(let i=0;i<str.length;i++)raw[i]=str.charCodeAt(i);return ctx.decodeAudioData(raw.buffer);});cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name).then(b=>{if(!closed)buffers.set(name,b);});};
    const eager=[...new Set(Object.entries(EFB_AUDIO_BANKS).filter(([k])=>!k.startsWith('step_')||/step_(dirt|grass|stone|beast)_/.test(k)).flatMap(([,a])=>a)),...Object.keys(COMBAT_AUDIO_FILES)];let next=0;const queue=[...new Set(eager)];for(let i=0;i<4;i++)(async()=>{while(!closed&&next<queue.length){try{await load(queue[next++]);}catch{}}})();
    const choose=key=>{const bank=EFB_AUDIO_BANKS[key];if(!bank)return null;let state=shuffle.get(key);if(!state||!state.deck.length){const deck=bank.slice();for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}if(deck.length>1&&deck[deck.length-1]===state?.last)[deck[0],deck[deck.length-1]]=[deck[deck.length-1],deck[0]];state={deck,last:state?.last};shuffle.set(key,state);}let n=state.deck.pop();if(!buffers.has(n)){const ready=bank.filter(x=>buffers.has(x)&&x!==state.last);if(ready.length)n=ready[Math.floor(Math.random()*ready.length)];else if(!buffers.has(n)){n=bank.find(x=>buffers.has(x));if(!n)return null;}}state.last=n;return n;};
    const play=(key,e,weight=1,category='combat',priority=1,interval=.065,preview=null)=>{
        if(closed||(suspended&&!preview)||ctx.state!=='running'||combatEffectsVolume===0)return false;
        const x=e?.x,y=e?.y;if(!Number.isFinite(x)||!Number.isFinite(y))return false;
        const cam=scene.cameras.main.worldView,dx=x-cam.centerX,dy=y-cam.centerY,d=Math.hypot(dx/(cam.width*.55||1),dy/(cam.height*.55||1));if(category!=='reward'&&d>1.55)return false;
        const now=ctx.currentTime,tag=e.audioGroup??(key+':'+(e.unitId??(Math.floor(x/34)+':'+Math.floor(y/34))));
        if(now-(recent.get(tag)??-Infinity)<interval)return false;
        if(voices.size>=mix.voiceLimit||(priority<2&&voices.size>=mix.reserveAt.ordinary)||(priority===0&&voices.size>=mix.reserveAt.background)||voiceCount[category]>=mix.categories[category].voices)return false;
        syncMix();
        const bank=(preview?.profile??lastProfile).banks[key];
        const name=bank?.sample||choose(key),buffer=buffers.get(name);if(!buffer)return false;
        if(recent.size>512){for(const [k,v] of recent)if(now-v>3)recent.delete(k);if(recent.size>512)recent.clear();}recent.set(tag,now);
        const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();source.buffer=buffer;
        const variation=key==='xp'?.055:category==='steps'?.045:category==='reward'||/priest|bard|heal/.test(key)?.012:.035;
        source.playbackRate.value=(bank?.pitch??1)+(Math.random()*2-1)*(bank?.variation>=0?bank.variation:variation);
        const distance=category==='reward'?1:1/(1+1.8*d*d*(bank?.rolloff??1));
        const previewMix=preview?preview.profile.mix.master*preview.profile.mix.categories[category]*combatEffectsVolume:1;
        gain.gain.value=Math.min(1.25,weight*(bank?.gain??1))*distance*(.94+Math.random()*.12)*previewMix;
        const channel=preview?limiter:channels[category];source.connect(gain);
        if(pan){
            const position=category==='reward'?0:clamp(dx/(cam.width*.75||1),-.72,.72);
            pan.pan.value=clamp(position*(bank?.spread??1)+(bank?.pan??0),-1,1);
            gain.connect(pan);pan.connect(channel);
        }else gain.connect(channel);
        const v={source,gain,pan,category};voices.add(v);voiceCount[category]++;source.onended=()=>{if(voices.delete(v))voiceCount[category]--;source.disconnect();gain.disconnect();pan?.disconnect();};source.start();serial++;return true;
    };
    const off=[
        bus.on('attack',e=>{if(e.kind==='heal'||e.leaderShot)return;play(e.classId,e,e.kind==='melee'?.63:.90,'combat',1,.07);}),
        bus.on('heal',e=>{const q=scene.sim?.squad;const u=q&&[q.leader,...q.aliveUnits()].find(a=>a.id===e.healerId);if(u?.classId==='priest'&&!u.efbHealCast)play('heal',{...e,audioGroup:'heal:'+e.healerId},.48,'skill',2,.30);}),
        bus.on('sweepHit',e=>{if(e.attackerId!=null)play('heavyHit',{...e,audioGroup:'hit:'+e.attackerId},.68,'impact',2,.085);}),
        bus.on('classSkill',e=>play((e.held?'hold_':'skill_')+e.classId,e,e.held?1.12:.9,'skill',2,.12)),
        bus.on('weaponRelease',e=>play('gunner',e,1.15,'skill',2,.08)),
        bus.on('damage',e=>{if(e.kind==='enemy'&&['melee','sweep','ranged','classSkill'].includes(e.source)){const key=e.lethal?'heavyHit':e.classId==='knight'?'heavyHit':e.classId==='rogue'?'lightHit':'flesh';const group=e.attackerId!=null?'hit:'+e.attackerId:'hit:cell:'+Math.floor(e.x/34)+':'+Math.floor(e.y/34);play(key,{...e,audioGroup:group},e.source==='classSkill'?.38:e.lethal?.70:.47,'impact',e.lethal?1:0,.085);}else if(e.kind!=='enemy')play('heavyHit',e,.77,'impact',2,.10);}),
        bus.on('projectileImpact',e=>{if(e.wall)play('wall',e,.64,'impact',1,.10);else if(e.visual==='fire'||e.infused)play('blast',e,.62,'impact',1,.14);}),
        bus.on('meteorImpact',e=>play('blast',e,1.2,'skill',2,.15)),
        bus.on('bossImpact',e=>play(e.kind==='sweep'?'steel':'heavyHit',e,1.2,'skill',3,.12)),
        bus.on('dominoImpact',e=>play(e.kind==='wall'?'wall':e.burning?'blast':'flesh',e,.42,'impact',0,.12)),
        bus.on('blocked',e=>play('block',e,.73,'impact',2,.11)),
        bus.on('abilityStart',e=>{if(e.classId!=='gunner')play('hold_'+e.classId,e,1.0,'skill',2,.14);}),
        bus.on('dash',e=>play('dash',e,.9,'foley',2,.13)),
        bus.on('transfer',e=>{play(e.kind==='rejoin'?'rejoin':'deploy',e,.9,'foley',2,.09);steps.delete('u:'+e.unitId);}),
        bus.on('unitDown',e=>play('down',e,.9,'foley',2,.15)),
        bus.on('unitRevived',e=>play('revive',e,.75,'reward',2,.18)),
        bus.on('enemyDied',e=>{if(ENEMY_DEFS[e.defId]?.bossTier)play('death',e,1.0,'foley',2,.18);}),
        bus.on('chestOpened',e=>play('chest',e,1,'reward',3,.18)),
        bus.on('artifactKick',e=>play('heavyHit',e,.85,'impact',2,.12)),
        bus.on('artifactChestHit',e=>play('flesh',e,.65,'impact',1,.12)),
        bus.on('xpCollected',e=>{const now=ctx.currentTime;if(now-lastXp<.065)return;if(play('xp',e,.64,'reward',2,.03))lastXp=now;}),
        bus.on('goldCollected',e=>play('coin',e,.38,'reward',1,.05)),
        bus.on('goldSpent',e=>play('coin',e,.7,'reward',2,.05)),
        bus.on('itemPicked',e=>play(e.tier==='legendary'||e.tier==='cursed'?'chest':'item',e,.8,'reward',2,.1)),
        bus.on('itemEquipped',e=>play('item',e,.7,'foley',2,.1)),
        bus.on('forge',e=>play('forge',e,.9,'reward',3,.1)),
        bus.on('ruinsPlate',e=>play('plate',e,.9,'reward',2,.3)),
        bus.on('ruinsSolved',e=>play('ruins',e,1,'reward',3,.5)),
        bus.on('chestUnsealed',e=>play('seal',e,1,'reward',3,.4)),
        bus.on('lootPhoenix',e=>play('phoenix',e,1,'skill',3,.3)),
        bus.on('statPoint',e=>play('stat',e,.7,'reward',3,.05)),
        bus.on('masteryUp',()=>{const u=scene.sim?.squad?.leader;if(u)play('levelup',u,.9,'reward',3,.4);})
    ];
    const update=()=>{if(closed||suspended)return;const now=ctx.currentTime;syncMix();const sim=scene.sim,q=sim?.squad;if(!q)return;const clock=sim.time??sim.enemies?.clock;if(clock===lastClock)return;const dt=lastClock===null?.016:Math.max(0,Math.min(.2,clock-lastClock));lastClock=clock;if(!(dt>0))return;const h=q.leader;if(!h||h.dead)return;
        const candidates=[h,...q.chain,...q.groups.flatMap(g=>g.units.filter(u=>u.mode==='travel'))];const mobs=(sim.enemies?.list??[]).filter(e=>!e.dead&&Math.hypot(e.x-h.x,e.y-h.y)<70).sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y)).slice(0,3);
        const alive=new Set();const foot=(u,enemy)=>{const id=(enemy?'e:':'u:')+(u.id??'leader');alive.add(id);let st=steps.get(id);if(!st){steps.set(id,{x:u.x,y:u.y,dist:Math.random()*7,serial:u.transferSerial});return;}const distance=Math.hypot(u.x-st.x,u.y-st.y);st.x=u.x;st.y=u.y;if(st.serial!==u.transferSerial||distance>42){st.serial=u.transferSerial;st.dist=0;return;}if(distance<.04)return;const speed=distance/dt,run=speed>48;st.dist+=distance;const stride=enemy?15:run?17:12;if(st.dist<stride)return;st.dist%=stride;let ground=worldSurfaceAt(sim.arena,u.x,u.y);if(enemy){const def=String(u.defId);ground=/wolf|boar|bear|beast/i.test(def)?'beast':/spider|insect/i.test(def)?'insect':/golem|guardian/i.test(def)?'golem':'creature';}play('step_'+ground+'_'+(run?'run':'walk'),u,enemy?.45:u===h?.85:.56,'steps',0,.14);};
        for(const u of candidates)if(!u.dead&&u.hp>0&&u.mode!=='down'&&u.mode!=='hold')foot(u,false);for(const e of mobs)foot(e,true);for(const id of steps.keys())if(!alive.has(id))steps.delete(id);
        if(now-lastWind>25&&sim.arena?.procedural){if(play('wind',h,.60,'ambient',0,20))lastWind=now;}
    };
    const resume=()=>{if(!closed&&ctx.state==='suspended')ctx.resume().catch(()=>{});};scene.input.on('pointerdown',resume);scene.input.keyboard?.on('keydown',resume);resume();
    const stop=()=>{suspended=true;steps.clear();lastClock=null;if(scene.efbChestPause&&!closed)return;const now=ctx.currentTime;for(const v of voices){try{v.gain.gain.cancelScheduledValues(now);v.gain.gain.setTargetAtTime(0,now,.012);v.source.stop(now+.065);}catch{}}};const unpause=()=>{suspended=false;lastClock=null;};
    scene.events.on('postupdate',update);scene.events.on('pause',stop);scene.events.on('sleep',stop);scene.events.on('resume',unpause);scene.events.on('wake',unpause);
    scene.events.once('shutdown',()=>{closed=true;off.forEach(f=>f());stop();scene.input.off('pointerdown',resume);scene.input.keyboard?.off('keydown',resume);for(const [key,fn] of [['postupdate',update],['pause',stop],['sleep',stop],['resume',unpause],['wake',unpause]])scene.events.off(key,fn);for(const g of Object.values(channels))g.disconnect();master.disconnect();limiter.disconnect();});
    let previewSerial=0;
    const preview=async config=>{
        if(ctx.state!=='running')await ctx.resume().catch(()=>{});
        const cam=scene.cameras.main.worldView;
        let count=0;
        for(let i=0;i<config.count;i++){
            const event={x:cam.centerX,y:cam.centerY+cam.height*.55*config.distance,audioGroup:'lab:'+ ++previewSerial};
            if(play(config.bank,event,1,config.category,config.priority,0,config))count++;
        }
        return count;
    };
    scene.combatAudio={preview,stats:()=>({state:ctx.state,voices:voices.size,buffers:buffers.size,serial,closed,banks:Object.keys(EFB_AUDIO_BANKS).length,limiterReduction:limiter.reduction}),play};
}

function installSoundLab(scene,root){
    const block=document.createElement('section');block.className='sound-dev';block.lang='en';
    let draft=structuredClone(soundLabProfile.current());
    const config={bank:'steel',category:'impact',distance:.25,priority:2,count:1};
    const select=(title,choices,name)=>{
        const label=document.createElement('label'),input=document.createElement('select');
        label.append(title,input);block.append(label);input.name=name;
        for(const value of choices)input.add(new Option(value,value));
        return input;
    };
    const bank=select('Sound bank',Object.keys(EFB_AUDIO_BANKS).sort(),'bank');
    const category=select('Mixer bus',Object.keys(EFB_AUDIO_MIX.categories),'category');
    const sample=select('Sound variant',[],'sample');
    bank.value=config.bank;category.value=config.category;
    const bankValue=()=>draft.banks[config.bank]??(draft.banks[config.bank]={});
    sample.onchange=()=>{bankValue().sample=sample.value;};
    const fields=[];
    const slider=(key,label,min,max,step,get,set)=>{
        const wrap=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
        wrap.append(label,input,out);block.append(wrap);
        Object.assign(input,{type:'range',name:key,min:String(min),max:String(max),step:String(step)});
        const sync=()=>{input.value=String(get());out.textContent=input.value;};fields.push(sync);
        input.oninput=()=>{set(Number(input.value));sync();};
        return input;
    };
    slider('master','Master gain',0,1,.01,()=>draft.mix.master,v=>draft.mix.master=v);
    slider('busGain','Bus gain',0,1,.01,()=>draft.mix.categories[config.category],v=>draft.mix.categories[config.category]=v);
    const varianceLabel=document.createElement('label'),sourceVariance=document.createElement('input');
    sourceVariance.type='checkbox';sourceVariance.name='sourceVariation';
    varianceLabel.append('Source pitch variation',sourceVariance);block.append(varianceLabel);
    for(const [key,label,min,max,fallback,step] of EFB_SOUND_FIELDS){
        const inherit=key==='variation';
        const value=()=>draft.banks[config.bank]?.[key]??fallback;
        const input=slider(key,label,inherit?0:min,max,step,()=>inherit?Math.max(0,value()):value(),v=>bankValue()[key]=v);
        if(inherit){
            const syncVariance=()=>{sourceVariance.checked=value()<0;input.disabled=sourceVariance.checked;};
            sourceVariance.onchange=()=>{bankValue()[key]=sourceVariance.checked?-1:Number(input.value);syncVariance();};
            fields.push(syncVariance);
        }
    }
    for(const [key,label,min,max,step] of [['distance','Preview distance',0,1.5,.05],
        ['priority','Preview priority',0,3,1],['count','Preview voices',1,12,1]]){
        slider(key,label,min,max,step,()=>config[key],v=>config[key]=v);
    }
    const sync=()=>{
        sample.replaceChildren(new Option('Shuffle bank',''));
        for(const key of EFB_AUDIO_BANKS[config.bank])sample.add(new Option(key,key));
        sample.value=draft.banks[config.bank]?.sample??'';
        fields.forEach(update=>update());
    };
    bank.onchange=()=>{config.bank=bank.value;sync();};
    category.onchange=()=>{config.category=category.value;sync();};
    const actions=document.createElement('div');actions.className='lab-actions';block.append(actions);
    const status=document.createElement('output');status.setAttribute('aria-live','polite');
    labAction(actions,'Preview / Play batch',async()=>{
        const audio=scene.combatAudio;
        if(!audio){status.textContent='Web Audio unavailable';return;}
        const request={...config,profile:soundLabProfile.export(draft).settings};
        const count=await audio.preview(request);
        status.textContent=`Started ${count}/${request.count} · ${audio.stats().voices} active`;
    });
    installLabProfileActions(actions,soundLabProfile,'efb-combat-audio.json',()=>draft,value=>{draft=structuredClone(value);sync();});
    block.append(status);root.append(block);sync();
    scene.events.once('shutdown',()=>block.remove());
}
