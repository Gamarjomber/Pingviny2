> RC37.20: current report and scope: [Code Cleanup](RC37_20_CODE_CLEANUP.md). Browser tests use `tests/build_path.py` (same package version as build.cjs); historical assertions may not match later intentional gameplay/animation changes. Current impact and crowd tests: `tests/browser-rc3719-impact.py`, `tests/browser-rc3719-crowd.py`.

# Testing and verification — RC29 Tactical Formation

RC28: `docs/RC28_WING.md`. Four-slot Endless setup, weighted aggro, crossfire and guard bounce follow-up. `npm run verify:wing`.

| Command | Scope |
|---|---|
| `npm run build` | All 3 standalone profiles; source manifest and asset integrity |
| `npm run check` | TypeScript checkJs, non-strict; duplicate members, syntax and type diagnostics |
| `npm run verify` | Fresh build, static check, 14 regression suites per profile (quick alias is identical) |
| `npm run verify:release` | Sequential regression, smoke, dossier, HP HUD, reactions, localization, momentum, reproducibility; requires Python Playwright and Chromium |
| `npm run verify:repro` | Independent rebuild of all 3 profiles; SHA-256 and frozen inputs |
| `npm run verify:baseline` | Historical RC16 frozen comparison only; intentional RC21 momentum makes it unsuitable as a current RC22 acceptance oracle |
| `npm run locale:sync` | Validate placeholders and regenerate catalog and exports from editable TSV inputs |
| `npm run index` | Regenerate AST source navigation index |

The regression runner removes old output before each subprocess and verifies return codes and result schemas. Skips are not passes. The release runner clears its expected reports, fails on failed/missing steps, and writes `verification/release-gate.json` only for the current attempt. See the actual fresh report; never reuse a historical report as a successful new run. `verification/` and `dist/` are generated and ignored by Git. The archived RC22 evidence is under `docs/evidence/rc22/`, and older RC16-era evidence under `docs/history/`.

## Prior RC22 evidence (before handoff)

- 381 passes, 6 invalid-start skips, no failures or runner errors (`summary.json`); static analysis non-strict, 41 source files.
- RC21-to-RC22 deterministic CPU comparisons: all state hashes match; 320 enemies / 48 obstacles, median 1858 → 725 ms over 360 steps. Short browser benchmark around 59 FPS for both builds. These are not hardware guarantees.
- All three momentum browser checks and independent rebuilds passed; original 144 owner translation changes retained.
- Historical reports and benchmark inputs are not to be altered to force a pass. For performance comparison against RC21, obtain the actual RC21 build separately as described in README. No old executable builds or generated cores are required for ordinary current tests.

## Environment / limits

Node.js 22+, TypeScript 5.8.3 pinned in package-lock; Python Playwright 1.57.0 pinned. Browser tests choose CHROMIUM_PATH, system Chromium, or installed Playwright Chromium. Use `npm ci` on a connected machine. The migration package does not install dependencies globally or configure remotes. Neither non-strict static checks nor browser smoke tests prove complete correctness. Long manual playtests, full campaign across six languages, real hardware performance, and strict TS/ESM migration remain separate work. No new gameplay changes are authorized by this handoff.

Current migration verification: see `docs/HANDOFF_STATUS.md`, and, in the full ZIP, `verification/`. CI runs the same release gate after dependency installation; remote execution is not claimed.

RC23 adds `tests/rc23_formation.cjs` to the regression suite and `npm run verify:formation` to the browser/release checks. Combat deliberately differs from RC22; the historical equivalence benchmark is not applicable. `tests/formation-load.cjs` measures comparable initial crowd load, not equal final state or FPS.

RC27 adds `tests/rc27_deployment.cjs` (32 checks per profile; repeated layout cases within those checks) and `npm run verify:deployment` (Phaser keyboard/scene and transfer integration). Both are wired into the release gate.

RC29 adds `tests/rc29_zones.cjs` to the regression suite. Checks fixed class preferences, permutation invariance, peripheral placement, and compact extent.

RC37: `tests/rc37_mastery.cjs` runs across all profiles via `npm run verify`; `npm run verify:rc37` covers actual browser choice, pause, HUD and restart.
