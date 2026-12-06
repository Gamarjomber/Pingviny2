# RC37.64 — Animation Lab

Built on RC37.63 Tactical Mastery. Content freeze remains in effect. No modifications to combat simulation or art assets.

Open **Animation Lab** from Main Menu (or F2 Debug Navigator). The default view displays all nine classes. Each card selects any registered clip; Compare switches all cards to the same type of motion, using explicitly named fallback art where available. All character clips view lists every registered standing, walk, legacy attack, deployed, leader and native PixelLab clip (including grave art). VFX view lists all 70 animated clips. Class filters for VFX are convenience groupings, not a complete list of every gameplay event that may use each effect.

Pause / play, previous / next frame, per-card frame slider, speed 0.25×–2×, face left/right, scale and background selection. No resampling of original source files or tint. Nearest-neighbor for character frames and source smoothness flag for VFX. Fit cap avoids clipping the art at large preview scales. Original transparency preserved. Contact frame labels shown for registered contact-bearing PixelLab clips. This inspector uses original loaded game textures with inspection timing and nominal VFX dimensions, not live combat, so timing/placement of actual casts must be tested separately in Wave Laboratory. Return via Esc or Back to menu.

Checks: node tests/static-check.cjs; node verify.cjs; python tests/browser-animation-lab.py. Windows x64 packaging via desktop/build-desktop.py.
