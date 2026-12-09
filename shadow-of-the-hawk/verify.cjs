'use strict';
// Every verification starts with fresh results. No cached success can hide a failed subprocess.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {root, profiles, buildName} = require('./tools/project.cjs');
const dist = path.join(root, 'dist');
const reports = path.join(root, 'verification');
const summary = {passed: 0, failed: 0, skipped: 0, errors: [], suites: {}};
const suites = [
    'rc3799_mage_vfx', 'rc3798_huddle', 'rc3797_skald_perks', 'rc3796_hunter_perks', 'rc3795_event_zones', 'rc3794_warrior_perks', 'rc3793_deploy_skills', 'rc3792_gunner_perks', 'rc3791_arenas', 'rc3790_loot', 'rc3785_priest_perks', 'rc3782_crit_assets', 'rc3781_rogue_perks', 'rc3780_samurai_perks', 'rc3779_skill_tuning', 'rc3778_knight_perks', 'rc3777_mage_perks', 'rc3776_stats', 'rc3775_passives', 'rc3774_leader', 'rc3773_perks', 'rc3772_boss_hunt', 'rc3771_crowd', 'rc3770_trance', 'rc3769_domino', 'rc3768_tactical_impact', 'rc3767_combat_polish', 'rc3766_skill_rework', 'rc3763_tactics', 'rc3762_defense', 'rc3761_contact', 'rc3760_impact', 'rc3758_polish', 'rc3757_vfx', 'rc3756_expedition', 'rc3755_forest', 'rc3749_action_cycles', 'rc3742_camera', 'rc3740_trance', 'rc3734_command', 'rc3732_xp', 'rc3729_sustain', 'rc3728_ranged', 'rc3727_fixes', 'rc37_mastery', 'rc36_catalysts', 'rc35_roles', 'rc34_deployed', 'rc31_tactics', 'rc30_basics', 'rc29_unjam', 'rc29_zones', 'rc28_wing', 'rc27_deployment', 'rc23_formation', 'edge-cases', 'rc13_scatter', 'rc13_enemy_pace', 'rc14_trance',
    'rc15_pinball', 'rc21_pickup', 'rc16_style_bounce', 'rc7_movement', 'rc6_audit', 'rc4_target_multi',
];
fs.mkdirSync(reports, {recursive: true});
fs.rmSync(path.join(reports, 'summary.json'), {force: true});
function run(script, args = [], resultFile, captureStdout = false) {
    if (resultFile) fs.rmSync(resultFile, {force: true});
    const result = spawnSync(process.execPath, [path.join(root, script), ...args], {
        cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 180_000,
        env: {...process.env, SHADOW_RESUME: ''},
    });
    if (captureStdout && resultFile && result.stdout) fs.writeFileSync(resultFile, result.stdout);
    if (result.status !== 0 || result.error) {
        summary.errors.push({script, args, status: result.status, error: result.stderr || result.error?.message || 'Nonzero exit'});
        console.error(script, result.stderr || result.error || result.status);
        return false;
    }
    return true;
}
function recordSuite(name, file) {
    try {
        const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!Array.isArray(rows) || !rows.length || rows.some(row => !row || typeof row.pass !== 'boolean')) throw new Error('Invalid or empty test result');
        let passed = 0, failed = 0, skipped = 0;
        for (const row of rows) {
            if (row.skipped) skipped++;
            else if (row.pass) passed++;
            else failed++;
        }
        summary.passed += passed;
        summary.failed += failed;
        summary.skipped += skipped;
        summary.suites[name] = {passed, failed, skipped, results: rows};
        console.log(`${name}: ${passed} passed, ${failed} failed, ${skipped} skipped`);
    } catch (error) {
        summary.errors.push({suite: name, error: String(error)});
    }
}
if (run('build.cjs', [dist])) {
    run('tests/static-check.cjs', [], path.join(reports, 'static.json'), true);
    for (const profile of Object.keys(profiles)) {
        const html = path.join(dist, buildName(profile));
        const core = path.join(reports, `core-${profile}.cjs`);
        if (!run('tests/extract-core.cjs', [html, core], core)) continue;
        for (const suite of suites) {
            const resultFile = path.join(reports, `${profile}-${suite}.json`);
            run(`tests/${suite}.cjs`, [core, resultFile], resultFile);
            recordSuite(`${profile}/${suite}`, resultFile);
        }
    }
}
summary.passedAll = summary.errors.length === 0 && summary.failed === 0 && Object.keys(summary.suites).length === suites.length * Object.keys(profiles).length;
fs.writeFileSync(path.join(reports, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({passed: summary.passed, failed: summary.failed, skipped: summary.skipped, errors: summary.errors.length}, null, 2));
if (!summary.passedAll) process.exitCode = 1;
