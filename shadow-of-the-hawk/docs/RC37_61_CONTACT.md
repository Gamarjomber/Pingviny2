# RC37.61 — Contact (P0)

Base: RC37.60 Impact. Content freeze continues. Windows x64 Balanced EXE is the deliverable; other profiles are regression targets, not new modes.

- The fixed-step action cycle enters recovery/contact before invoking the authoritative strike callback, so synchronous damage and attack listeners observe the same contact frame. Reacquired targets update the contact aim before hit events. Existing cooldowns, damage, hitboxes, movement, F priority, map and encounter pacing remain unchanged.
- Projectile launch/impact use different events and carry wall/target metadata. Visual-only mirrored contact anchors are based on the existing weapon art; near the launch position flight presentation converges to the physical path. No projectile physics changes. Moving gunner art already contains its own muzzle flash, so no second external muzzle flash is added there. Gunner recoil is 2 world units at most, rounded, decays over 110 ms and is presentation-only. No rotation or tint added to the hero sprite. Leader F fire state is set before its release event.
- Original procedural WebAudio cues for nine classes and six auxiliary cues; independent firing/contact sounds, stereo attenuation, cached buffers, a compressor, local repetition guard and a 24-voice cap. The existing effects-volume track is functional and persists its value where localStorage is available. Audio scene shutdown removes event subscriptions and stops/disconnects voices. Screen shake remains disabled.
- The warrior sweep uses the existing source VFX phase presentation rather than an arbitrary starting frame. No PNGs modified: CRC comparison against RC37.60 ZIP passed for all 3039 files in assets/ and art-source/.

## Fresh verification
- `node verify.cjs`: 2172 passed, 0 failed, 6 prior skips, 0 subprocess errors; 52 JS sources pass static check. 26 new assertions per profile (synchronous contact, actual projectile hit/wall separation, recoil, PCM bounds and determinism).
- `python tests/browser-rc3761-contact.py`: Balanced Chromium actual simulation release on gunner frame 4; original aspect, color and opacity, 2-world-unit visual recoil; actual enemy hit with independent sound; nine distinct class cues accepted; voice cap 24; all voices ended, prior scene subscriptions inert after restart. 0 page errors. Screenshots are controlled contact diagnostics, not a full playthrough.
- `python desktop/build-desktop.py ... --release RC37.61`: embedded Balanced HTML byte integrity verified by builder. PE32+ x64. Native Windows/WebView2 launch and subjective sound quality not validated here.

## Remaining limitations
Procedural audio is a first-pass sound design, not a licensed professional recording library; an audible manual listening/mix pass is necessary. Missing native priest/held hunter and other class/F art retain existing fallbacks; no art is invented. Existing F animation priority and two-direction sprite projection can still limit visual contact fidelity. Full VFX art direction and manual game-feel playtest are later P0 stages. No claim of release-ready visual or sonic quality.
