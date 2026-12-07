# Alpha 0.82.2 UI port

Base `bfdaa97`, branch `ui/alpha-0.82.2`. Build with `npm run build` in the game directory. Open `dist/Shadow-of-the-Hawk-Alpha-0.82.2.html`. The HTML includes all fonts and UI images for offline use.

## Interface

- Menu and settings reuse the layout and component styles from `Even Falcons Bleed · UI.zip/index.html`. Settings use the live effects volume, hints preference and existing language change. Changing language reloads the game, so the pause settings leave the language controls disabled.
- The pause button opens the original four-action composition. Existing game rules determine when the confirmed return to the main menu is available. Escape opens the pause menu during combat. Its squad action and L open the same squad view. Escape backs out of an offer, then closes the squad view.
- The encyclopedia has five tabs. Classes use current dossiers and perks. The runs tab reads the existing campaign checkpoint. The items tab reads the game catalog. The history, chronicle, discovery counts and bestiary slots have no stored entries on this base and use empty states.
- L combines the current roster, fallen heroes, shared bag, portrait, item details, equipped slots, stats, learned perks and upgrades. Standalone inventory and I were removed. Both universal slots use the existing loot commands. Drag and right-click share the game’s curse and starter-item restrictions. Unaffordable or unavailable offers cannot be purchased. Number keys select the offer, Enter confirms, and R uses the current reroll policy.
- The HUD uses the game's squad, XP, gold, equipped items and cooldowns. The style meter displays live Battle Trance scoring, rank D–SSS and decay. The legacy flag still controls combat recovery bonuses and defaults to off. HUD portraits show only perks with a learned rank above zero. Command readiness sits on the left of the bottom strip and F and dash stay on the right. Alpha scenes with no reference screen retain their existing layouts and actions.

## Artwork provenance

`assets/ui/efb-port` contains the reference archive's castle, title marks and UI components, and PT Serif with its SIL Open Font License. `cursor.png` was scaled from 62×70 to the existing 28×32 cursor size using the supplied `Dark Fantasy 9-Slice Frame Set.zip` artwork and retains the current hotspot. `f_spike_joined.png` is a derivative of the prototype frame with the transparent cut strips removed. The outer art is retained, and CSS repeats the original leather tile within large panels.

## Verification

The unmodified base was built and run first. Chrome at 1920×1080 confirmed the title and main menu, entry through the standard Endless setup and live inventory. The port was checked with `npm run check`, built with `npm run build`, and checked using the repository's loot and Hunter perk suites (26 and 25 tests). The acceptance browser ran in an isolated profile. Its controlled item and XP fixtures exercised the actual game APIs. The original HTML was captured separately. F2 scene captures verify rendering and do not substitute for a full campaign playthrough.

The style-meter follow-up passed `npm run check`, `npm run build`, and all 31 cases in `rc3770_trance.cjs` and `rc3740_trance.cjs`. An isolated Chrome run in Belarusian at 1920×1080 tested live scoring from the standard damage and defeat path, decay, all seven badge images, neutral cooldown multipliers at every rank, scaling at 1280×720 and cleanup on return to the main menu. D–SSS badge coverage used controlled rank gains in the browser test only.

## Final polish verification

`npm run check` and `npm run build` passed on the final sources. Targeted Node suites passed 26 loot, 25 Hunter perk, and 15 tactical style cases. In an isolated Chrome session, `verify-polish.py` checked the normal Endless entry, the L and pause entry points, removal of I, slot-to-slot drag, right-click return, locked cursed slots, item uniqueness, selection of a fallen hero, no merchant input while L is open, numeric offer selection with Enter confirmation, learned-only HUD indicators, 1280×720 scaling, and cleanup on return to the main menu. The browser test inserts real game-generated items and awards XP through the game API. `verify-style-meter.py` checked live scoring and decay, D–SSS art, neutral cooldown multipliers, scaling and cleanup. The acceptance gallery compares eleven approved 1920×1080 views in Belarusian with the original HTML. Empty displays for unavailable Alpha data remain intentional.

## Final corrections

The L view distinguishes learned cards and the current eligible card pool by category. Card details and tooltips share the same localized rank, tags and current and next values. The character table shows effective current values, direct gear contributions and the game's fixed growth per level in separate columns. The item collection reads the primary stat and level-one rarity values from the actual loot definitions. Rolled secondary stats, curses and passives are shown from actual item instances.

The shared item icon resolver accepts future approved per-item art. Its current fallback uses the supplied stat symbols. Item slots, the collection, the combat HUD and loot cards use this resolver. The ability and item tooltips support pointer and keyboard focus. The upgrade card keeps one frame with consistent 9-slice insets across selection states. The bottom HUD scales as one anchored layout.


## UI recomposition

The original HTML serves as an art reference. The L screen groups the roster, selected equipment and bag in the left column, the portrait and stat purchases in the middle, and abilities on the right. Each list scrolls within its own column. Ability descriptions render once with localized old and new values highlighted in place. The same renderer supplies upgrade cards and tooltips.

The lower HUD presents the deploy command, equipment, XP, the L shortcut, the leader ability and dash in one strip. The timer and Style Meter keep their existing positions and behavior. The dialogue preserves its original speaker anchor and gives lines more width.

An isolated Chrome run through Endless captured all changed views at 1920 × 1080 in Belarusian. The capture staged combat through the existing enemy and damage handlers and opened actual boss treasure. Browser verification also exercised inventory transfers and cursed slot restrictions, keyboard offer confirmation, independently scrolling abilities, the integrated L button, 1280 × 720 scaling and cleanup on return to the menu.

## Acceptance fixes

Loot notifications anchor at the lower left. In L the class and level tag sits beside the hero name, outside the portrait. The style gauge uses the integer part of the current style value, so it displays a threshold only after the actual value reaches it. The score is a cumulative total. The current rank multiplier applies to newly earned points, while rank depends on the live style value and can decay.

## UI art direction

The combat HUD uses individual controls and a short XP rail without a frame around the whole group. L uses inset health tracks so that full and partial fills stay within the roster cards. Campaign preparation, the city and the results screens use the same live Phaser controls and data as before. Route cards leave space for full names, district panels remain attached to their existing interaction zones, and the loot dialogs use larger text and a consistent footer. The reward reveal keeps its existing inputs and item actions.

The existing PT Serif fonts, steel 9-slice frames, leather tile, item icons and portraits were reused. The campaign uses a 52% raster derivative of the supplied steel panel (insets 25 px on each side), so Phaser renders a thinner frame while retaining the source corners and alpha. The built-in ImageGen produced the opaque wood texture at `assets/ui/efb-port/ui/campaign-oak.png`. The output was cropped and resampled to 1920 × 288 pixels for tiled campaign bases. Existing leather and timber supplied the visual reference.

ImageGen prompt:

> Generate a texture asset for the existing Even Falcons Bleed dark-fantasy game interface. A seamless horizontally tileable strip of aged dark oak, an orthographic flat front-on material sample, landscape aspect ratio. Closely match the provided original dark matte leather and aged timber reference in low contrast and warmth while preserving recognizable fine horizontal wood grain and two or three irregular long subtle board seams. Muted charcoal brown #2c231c to #46372b, desaturated, matte, fine restrained irregular wear, no directional lighting, bevel, gradients, gloss, borders, iron parts, lettering, objects, characters, shadows or atmosphere. Fill the image edge to edge, intended to be cropped to a narrow strip and repeated under large interface structures. The reference is solely for the existing game's material palette and texture temperament, not composition.

HUD reference review used the public gameplay screenshots for [Hades II](https://store.steampowered.com/app/1145350/HADES_II/) and [Dead Cells](https://store.steampowered.com/app/588650/Dead_Cells/). Their combat views informed the amount of space reserved for the HUD. EFB uses its own materials and component layout.

Browser captures use an isolated Chrome session in Belarusian at 1920 × 1080. The gallery includes campaign scenes opened through the built-in navigation and real in-game rewards from staged combat. The targeted checks cover offer selection, transferring items and cursed-slot restrictions, city dialogs, squad selection, choosing a zone and choosing a location reward. Scene navigation exercises the screens independently; it is not a full campaign playthrough.

## UI finalization

The combat HUD shows only equipped effects with an actual activation cooldown. Phoenix currently supplies the only such clock. The indicator reads that hero’s `phoenixReadyAt` and the existing cooldown definition, including when both slots share the same owner clock. The city backdrop reuses the supplied village ground artwork. Defeat provides buttons for the existing restart, same map and main-menu actions. Campaign rewards and treasure retain their existing selection rules.

## Final UI Corrections

The character view puts full-body artwork in the tall left frame. The center column keeps the selected hero’s vitals, complete stat table and learned abilities. Party selection, gear and bag share the right column. Ability offers remain in level-up. Portrait thumbnails and dialogue still crop to their steel frames. Pause supports arrows, Home, End, Enter and Escape. Animation Lab remains reachable through the F2 developer scene selector.
