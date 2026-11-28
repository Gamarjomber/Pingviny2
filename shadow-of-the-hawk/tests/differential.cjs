'use strict';
// Compare the currently built core against a frozen, extracted RC16 core.
// Only serializable simulation state is compared; rendering and browser input are separate tests.
const fs = require('node:fs');
const before = require(process.argv[2]);
const after = require(process.argv[3]);
const classes = ['warrior','swordsman','rogue','archer','mage','priest','gunner','bard'];
const dt = 1 / 120;
function init(core, seed, speed, natural, castle) {
    const arena = castle ? core.mn() : {width:12000,height:12000,solids:[],spawn:{x:2500,y:2500,heading:0}};
    const sim = new core.Fn({...core.en,leaderSpeed:speed,naturalMode:natural,unitSpacing:20.5,turnRateDeg:440,minTurnRadiusBase:3.4,holdDuration:30},arena,seed);
    classes.forEach(classId => sim.squad.addUnit(classId));
    return sim;
}
function snapshot(sim, deep = false) {
    const squad = sim.squad;
    // Values are serialized, including internal cooldowns and movement state;
    // no rounding is applied to positions, timers or HP.
    const {handlers, ...bus} = sim.bus;
    return JSON.stringify({
        time:sim.time, gameOver:sim.gameOver, spawnAcc:sim.spawnAcc, waveClock:sim.waveClock,
        leader:squad.leader, chain:squad.chain, groups:squad.groups, fallen:squad.fallen,
        route:deep ? squad.route : [squad.route.length,squad.route[0],squad.route.at(-1)], drive:squad.drive, biteCooldownLeft:squad.biteCooldownLeft,
        bounceLeft:squad.bounceLeft, biteNeedsExit:squad.biteNeedsExit, reverseBite:squad.reverseBite,
        transfers:squad.transferEffects, enemies:sim.enemies.list,
        projectiles:sim.combat.projectiles, waves:sim.warrior.waves, sweeps:sim.warrior.sweeps,
        ability:sim.warrior.abilityTimeLeft, abilityCooldown:sim.warrior.abilityCooldownLeft,
        trance:sim.trance.snapshot(), events:sim.alphaEvents, bus,
    }, (_, value) => value instanceof Set ? [...value] : value instanceof Map ? [...value.entries()] : value);
}
const results = [];
const duration = Number(process.env.SHADOW_DIFF_SECONDS ?? 5);
if (!Number.isFinite(duration) || duration <= 0) throw Error("Invalid differential duration");
for (let seed = 1; seed <= 6; seed++) {
    const speed = [40,63,150][seed%3], natural = seed%2, castle = seed%2===0;
    const oldSim = init(before,seed,speed,natural,castle), newSim = init(after,seed,speed,natural,castle);
    const random = new before.ye(seed+900);
    let angle = 0, divergence = null, steps = 0;
    for (let i=0; i<120*duration; i++) {
        if (i%180===0) angle = random.range(-Math.PI,Math.PI);
        const input = {targetAngle:angle,turnAxis:0,brake:i%360>330,dash:i%720===30,ability:i%600===20};
        oldSim.update(dt,input);
        newSim.update(dt,input);
        steps++;
        const deep = i % 120 === 0 || i === Math.ceil(120*duration)-1;
        if (snapshot(oldSim,deep)!==snapshot(newSim,deep)) { divergence = i; break; }
    }
    results.push({name:`seed ${seed}, speed ${speed}, natural ${natural}, castle ${castle}`,pass:divergence===null,steps,divergence});
}
fs.writeFileSync(process.argv[4],JSON.stringify(results,null,2)+'\n');
console.log(results);
if(results.some(row=>!row.pass))process.exitCode=1;
