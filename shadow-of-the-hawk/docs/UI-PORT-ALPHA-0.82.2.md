# Alpha 0.82.2 UI port

Base `bfdaa97`, branch `ui/alpha-0.82.2`. Build with `npm run build` in the game directory. Open `dist/Shadow-of-the-Hawk-Alpha-0.82.2.html`. The HTML includes all fonts and UI images for offline use.

## Interface

- Menu and settings reuse the layout and component styles from `Even Falcons Bleed · UI.zip/index.html`. Settings use the live effects volume, hints preference and existing language change. Changing language reloads the game, so the pause settings leave the language controls disabled.
- The pause button opens the original four-action composition. Existing game rules determine when the confirmed return to the main menu is available. The combat Escape shortcut still opens the squad dossier. Escape closes an open upgrade panel or inventory before it can open the dossier.
- The encyclopedia has five tabs. Classes use current dossiers and perks. The runs tab reads the existing campaign checkpoint. The items tab reads the game catalog. The history, chronicle, discovery counts and bestiary slots have no stored entries on this base and use empty states.
- The inventory keeps two slots per hero and uses the existing loot system for all equips and removals. Drag targets and the context menu use the same curse and starter-item restrictions. The upgrade view uses current offers, affordability, rerolls, banish rules and stat points.
- The HUD uses the game's squad, XP, gold, equipped items and cooldowns. The style meter displays live Battle Trance scoring, rank D–SSS and decay. The legacy flag still controls combat recovery bonuses and defaults to off. The additional Alpha screens keep their existing scene actions and use the shared steel button artwork and typography where they render through the shared campaign components.

## Artwork provenance

`assets/ui/efb-port` contains the reference archive's castle, title marks and UI components, and PT Serif with its SIL Open Font License. `cursor.png` was scaled from 62×70 to the existing 28×32 cursor size using the supplied `Dark Fantasy 9-Slice Frame Set.zip` artwork and retains the current hotspot.

## Verification

The unmodified base was built and run first. Chrome at 1920×1080 confirmed the title and main menu, entry through the standard Endless setup and live inventory. The port was checked with `npm run check`, built with `npm run build`, and checked using the repository's loot and Hunter perk suites (26 and 25 tests). The acceptance browser ran in an isolated profile. Its controlled item and XP fixtures exercised the actual game APIs. The original HTML was captured separately. F2 scene captures verify rendering and do not substitute for a full campaign playthrough.

The style-meter follow-up passed `npm run check`, `npm run build`, and all 31 cases in `rc3770_trance.cjs` and `rc3740_trance.cjs`. An isolated Chrome run in Belarusian at 1920×1080 tested live scoring from the standard damage and defeat path, decay, all seven badge images, neutral cooldown multipliers at every rank, scaling at 1280×720 and cleanup on return to the main menu. D–SSS badge coverage used controlled rank gains in the browser test only.
