# RC22 Handoff — actual verification and limitations

The input is `Shadow-of-the-Hawk-RC22-Performance-full.zip`. Compared 193 runtime, asset, build and localization files byte-for-byte against the input archive; none changed. Localization regeneration produced 476 player strings, 172 fixed Russian strings, 180 reaction lines, 882 total export records. The 144 owner-reviewed changes remain in the exact RC22 catalog. All three rebuilt HTML hashes equal the delivered RC22 HTML hashes. The handoff changes documentation, repository hygiene and test infrastructure only.

## Fresh results

| Check | Result |
|---|---|
| Regression | 381 passed, 6 invalid-start skips, 0 failed/runner errors |
| Non-strict static JS | 41 source files; 0 diagnostics and 0 duplicate members |
| Chromium smoke | Balanced/Horde/Tactical all pass, no page errors |
| Dossier/encyclopedia | 5/5 scenarios pass |
| Live reactions | Pass: unique names, right-side leader, low HP, queued downed, recruit, scatter |
| Localization | 6 languages and Polish low-HP reaction pass, no page errors (storage shim; not real reload) |
| Pickup momentum | 3/3 profiles pass; next-step speed 93; no page errors |
| Independent reproducibility | 3/3 byte-identical to original RC22, frozen inputs unchanged |
| Full HP HUD browser script | **Incomplete.** First run stalled after collection and was terminated; rerun without diagnostic screenshots returned from damage/HUD update, but then stalled and hit the 35 s external timeout. The full scenario and later scene checks cannot be counted as passed. |
| Full sequential release gate | **Not passed.** Stopped at HP HUD; remaining browser checks and repro run independently. |

Raw current reports are included in `docs/evidence/handoff/` (and `verification/` in the full ZIP). `release-gate.json` is the failed sequential attempt, not an all-green certification. The HP retry log and its exit status are preserved. The cause of the HP browser stall is not established; no gameplay modifications were made to hide it. Do not disable the HP test to obtain a green release. The test still checks the original assertions; screenshot capture is optional via `SHADOW_TEST_SCREENSHOTS=1`. Browser executables now respect CHROMIUM_PATH, fall back to system Chromium if available, otherwise use Playwright's installed browser. Release gate subprocess timeout is 180 s rather than 900 s; failures still block the gate.

## Remaining work

Run a fresh `npm ci` and the release gate in the actual target repository/CI, investigate HP browser stall, run manual playtest and actual save/language reload checks. Remote GitHub Actions has not been executed here. Dependencies used locally: Node 22.16.0, installed TypeScript 5.8.3, Chromium and Playwright. No clean network installation was executed. No access to the existing repository or remote was assumed. Git snapshot is independent; see migration guide to preserve original history. No strict TypeScript/ESM conversion or new gameplay features are part of this migration.
