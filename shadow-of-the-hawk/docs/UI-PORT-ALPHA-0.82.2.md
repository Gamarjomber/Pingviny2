# Alpha 0.82.2 UI port

Base `bfdaa97`, branch `ui/alpha-0.82.2`. Build with `npm run build` in the game directory. Open `dist/Shadow-of-the-Hawk-Alpha-0.82.2.html`. The HTML includes all fonts and UI images for offline use.

## Interface

- Menu and settings reuse the layout and component styles from `Even Falcons Bleed · UI.zip/index.html`. Settings use the live effects volume, hints preference and existing language change. Changing language reloads the game, so the pause settings leave the language controls disabled.
- The pause button opens the original four-action composition. Existing game rules determine when the confirmed return to the main menu is available. Escape opens the pause menu during combat. Its squad action and L open the same squad view. Escape backs out of an offer, then closes the squad view.
- The encyclopedia has five tabs. Classes use current dossiers and perks. The runs tab reads the existing campaign checkpoint. The items tab reads the game catalog. The history, chronicle, discovery counts and bestiary slots have no stored entries on this base and use empty states.
- L combines the current roster, fallen heroes, shared bag, portrait, item details, equipped slots, stats, learned perks and upgrades. Standalone inventory and I were removed. Both universal slots use the existing loot commands. Drag and right-click share the game’s curse and starter-item restrictions. Unaffordable or unavailable offers cannot be purchased. Number keys select the offer, Enter confirms, and R uses the current reroll policy.
- The HUD uses the game's squad, XP, gold, equipped items and cooldowns. The style meter displays live Battle Trance scoring, rank D–SSS and decay. The legacy flag still controls combat recovery bonuses and defaults to off. HUD portraits show only perks with a learned rank above zero. Command readiness sits at bottom left and F and dash stay on the right. Alpha scenes with no reference screen retain their existing layouts and actions.

## Artwork provenance

`assets/ui/efb-port` contains the reference archive's castle, title marks and UI components, and PT Serif with its SIL Open Font License. `cursor.png` was scaled from 62×70 to the existing 28×32 cursor size using the supplied `Dark Fantasy 9-Slice Frame Set.zip` artwork and retains the current hotspot. `f_spike_joined.png` is a derivative of the prototype frame with the transparent cut strips removed. The outer art is retained, and CSS repeats the original leather tile within large panels.

## Verification

The unmodified base was built and run first. Chrome at 1920×1080 confirmed the title and main menu, entry through the standard Endless setup and live inventory. The port was checked with `npm run check`, built with `npm run build`, and checked using the repository's loot and Hunter perk suites (26 and 25 tests). The acceptance browser ran in an isolated profile. Its controlled item and XP fixtures exercised the actual game APIs. The original HTML was captured separately. F2 scene captures verify rendering and do not substitute for a full campaign playthrough.

The style-meter follow-up passed `npm run check`, `npm run build`, and all 31 cases in `rc3770_trance.cjs` and `rc3740_trance.cjs`. An isolated Chrome run in Belarusian at 1920×1080 tested live scoring from the standard damage and defeat path, decay, all seven badge images, neutral cooldown multipliers at every rank, scaling at 1280×720 and cleanup on return to the main menu. D–SSS badge coverage used controlled rank gains in the browser test only.

## Final polish verification

`npm run check` and `npm run build` passed on the final sources. Targeted Node suites passed 26 loot, 25 Hunter perk, and 15 tactical style cases. In an isolated Chrome session, `verify-polish.py` checked the normal Endless entry, the L and pause entry points, removal of I, slot-to-slot drag, right-click return, locked cursed slots, item uniqueness, selection of a fallen hero, no merchant input while L is open, numeric offer selection with Enter confirmation, learned-only HUD indicators, 1280×720 scaling, and cleanup on return to the main menu. The browser test inserts real game-generated items and awards XP through the game API. `verify-style-meter.py` checked live scoring and decay, D–SSS art, neutral cooldown multipliers, scaling and cleanup. The acceptance gallery compares eleven approved 1920×1080 views in Belarusian with the original HTML. Empty displays for unavailable Alpha data remain intentional.
