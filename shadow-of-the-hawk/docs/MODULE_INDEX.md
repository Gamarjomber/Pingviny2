# Module index · artistic integration

See [build and runtime architecture](ARCHITECTURE.md) and [Alpha 0.84.3 integration guide](ALPHA_0.84.3_INTEGRATION.md). [source-order.json](../source-order.json) lists the fragments in bundle order.

| Task | Configuration and registry | Runtime entry point |
|---|---|---|
| World grading | `worldGradeProfile` and `EFB_GRADE_PRESETS` in [lighting.js](../src/world/lighting.js) | `drawArena` in [castle.js](../src/world/castle.js) initializes the world filter. The game HUD lives in its existing DOM layer. |
| Combat sound | `soundLabProfile`, `EFB_AUDIO_BANKS` and `EFB_AUDIO_MIX` in [combat-audio.js](../src/rendering/combat-audio.js) | `bindCombatAudio` handles gameplay events, the Web Audio mix and live preview. |
| Hero animation and VFX | `animationLabProfile` in [animation-presentation.js](../src/data/animation-presentation.js). Asset IDs live in [bootstrap-assets.js](../src/engine/bootstrap-assets.js) and [pixellab-clips.js](../src/data/pixellab-clips.js). | [squad-view.js](../src/rendering/squad-view.js), [formation-effects.js](../src/rendering/formation-effects.js) |
| Developer controls | [lab-profile.js](../src/data/lab-profile.js) handles JSON and browser storage. | [dev-panel.js](../src/ui/dev-panel.js), [animation-lab.js](../src/scenes/animation-lab.js) |
| Focused verification | [browser-lab-profiles.py](../tests/browser-lab-profiles.py) | Launch the generated HTML in a clean Chrome profile at 1920 × 1080. |
