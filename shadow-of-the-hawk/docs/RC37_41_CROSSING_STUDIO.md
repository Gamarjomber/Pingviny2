# RC37.41 — Crossing Travel & Studio Splash

## Scope
- Fix tactical-command travel deadlock when two detached cats cross paths on the way to their commanded spots.
- Add a studio ident before the existing main menu intro.
- Keep the studio ident at the same low embedded intro resolution as the menu sequence.

## Gameplay / command fix
- Traveling cats no longer treat other *traveling* cats as hard blockers.
- Only deployed / stationary command groups block a traveling cat.
- Repathing during travel also ignores other transit groups.
- Result: intersecting travel trajectories no longer cause both cats to collide and idle forever.

## Intro / presentation
- First interaction on the title now starts a short studio ident.
- The studio image stays black initially and fades in rapidly at ~45% of the studio audio track.
- When the audio finishes, the existing main intro video starts automatically.
- Pressing input during the studio ident or main intro still skips to the menu.
- The studio image is embedded at 960×540, matching the intro/menu presentation resolution.

## Assets added
- `assets/intro/studio.png`
- `assets/intro/studio.wav`

## Source changes
- `src/gameplay/squad.js`
- `src/scenes/menu-and-campaign.js`
- `build.cjs`
- `tests/rc3734_command.cjs`
- `tests/browser-intro.py`

## Verification target
- `npm run verify`
- `python tests/browser-intro.py`
