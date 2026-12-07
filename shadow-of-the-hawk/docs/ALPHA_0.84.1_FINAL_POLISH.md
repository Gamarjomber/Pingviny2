# Alpha 0.84.1 · Final polish

## Presentation

The dialogue HUD uses a solid base, rectangular cropped portrait and opaque bezel. Notification rows follow the left combat controls, use the same scale as the HUD and expire after six active seconds. The feed shows the last three active notices. Light text carries the message, and the colored edge carries its rarity or event color. Standard controls and screen composition carry over.

The forest uses a brighter cool ground palette and slightly lighter existing surfaces. Authored lights add warm illumination at world coordinates. Contact shadows are compact and retain separation from the lit surfaces. The world uses its existing renderer and nearest pixel-art sampling. The HUD renders separately. The comparison uses the same scene, camera and seed.

A damaged hero shows a brief local luminance pulse. Deployment and return use a short vertical cue. Reduced-motion mode retains the damage cue with no translation. The camera, motion and local hitstop keep their previous behavior. The short battle recording operates the normal controls in a repeatable encounter fixture.

## Combat audio integration

Use the existing assets/audio library and src/rendering/combat-audio.js. Register the incoming WAV by its path and SHA-256 in assets/manifest.json, then map its stable key to the asset token in COMBAT_AUDIO_FILES. Keep variants together in EFB_AUDIO_BANKS. Add them to the intended bank in playback order only when the sequence actually matters. Standard one-shot variants use the bank shuffle and avoid immediate repetition. The existing library is unchanged.

| Category | Linear gain | Voice cap | Existing event examples |
|---|---:|---:|---|
| combat | .82 | 12 | attack |
| impact | .63 | 14 | damage, sweepHit, blocked |
| skill | .91 | 10 | classSkill, abilityStart, bossImpact |
| steps | .29 | 9 | ground samples from movement |
| foley | .54 | 6 | dash, transfer, unitDown |
| reward | .82 | 7 | chestOpened, xpCollected, itemPicked, masteryUp |
| ambient | .18 | 1 | wind during exploration |

EFB_AUDIO_MIX sets category levels and limits, master gain, voice reserves and limiter. Existing calls specify an event, volume weight, category, priority and the minimum interval before a repeated call in that event group. The spatial path uses world coordinates, camera-relative pan and distance attenuation. Rewards play centered. Background sounds begin yielding at 28 active voices, ordinary sounds at 40, and all categories share a 52-voice limit. The final compressor uses a −2 dB threshold, 2 dB knee and 12:1 ratio. Use a short in-game capture to inspect balance and sample the post-compressor signal before adjusting the mix.

## Verification and artistic dependencies

The release passes npm run check and npm run build. Ten existing suites cover 229 checks for camera, impact, domino reactions, bosses, loot, deployment, terrain, expedition time, event zones and perks. Chrome checks at 1920 × 1080 cover the HUD, notification expiry, Russian cooldown units, item tooltip position, Phoenix, dash and the leader ability. Campaign verification completes a location, chooses its reward and writes the existing save with a reserve hero. The portrait sheet captures every class at 400%.

In the 1920 × 1080 load fixture on Radeon RX 6700 XT, the sampled post-compressor peak was 0.386 with 15 observed voices and 170 decoded buffers in the final mix. The capture window was 3.2 seconds. That sample is valid for this fixture. New assets still need a mix and listening pass with varied combat situations. The clip contains screen capture without an audio track.

Artist assets still needed:

- Separate sounds for weapon contacts by material and weight, hostile telegraphs and short movement and surface Foley variations. Existing banks and events accept the supplied samples.
- Capture, release, smear frames and individual follow-through for class attacks, plus weight-specific reactions and fall poses.
- Contact splashes, chips, leaves and dust by surface, with individual state cues for burn, poison and stagger. Use the existing asset manifest and event attachment contract.
