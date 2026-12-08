# Changelog

## Production Value · Combat readability

- Replace generic warnings with bordered ground cues for committed charges, shots, sweeps, stomps and hex fields. The fill follows the attack's preparation.
- Reduce large weapon and projectile effects and add compact elite and boss markers.
- Pulse critical health on the affected hero only and show a brief readiness cue at the end of cooldowns.

## Production Value · World lighting

- Use the revised Chiaroscuro preset for new profiles. Preserve saved world grading profiles.
- Concentrate warm pools around their sources and make actor lighting follow the local light setting.

## Production Value · Event Direction

- Add localized titles for expedition starts, first visits to territories, boss arrivals and falls, and final hero losses.
- Show the squad's fall before the existing results and keep world titles independent of combat numbers and progression.

## Production Value · Combat Numbers

- Show ordinary weapon damage alongside critical hits and scale the presentation relative to the attacker's class. Keep an independent cap for combat numbers in dense fights.
- Distinguish light and severe damage to heroes with directional reactions. Present healing with the health actually restored and a brief tint on the hero model.
- Show confirmed squad level, ability rank and attribute changes within the existing progression interface.
- Fit full-body portraits inside the existing squad frame with a common foot line and clearance from the opaque trim.

## Alpha 0.85 UI finalization

- Fit the existing full-body portraits to the visible figures and align the selected heroes at their feet. Use face portraits for roster navigation in the campaign and encyclopedia.
- Show the gameplay sprite, destination slot, replacement and attribute changes when assigning a reward. Preserve item ownership if the destination is blocked.
- Mark critical health on the combat HUD, remove unavailable controls from Settings and display the current build version on the main menu.
- Project modular object shadows from their ground supports. Release shared developer panels when jumping between scenes.

## Alpha 0.85 UX and Combat Feel

- Distinguish weapon contacts with short sprite flashes, contact effects, localized pose holds and directional recovery.
- Recompose hero selection and encyclopedia navigation. Preserve portrait proportions and show equipment attribute differences against the replacement target.
- Anchor shadows to object supports and lift scene detail in Chiaroscuro.
- Open the three existing labs from Pause in developer mode and return to the same run.
- Edit player-facing language across the supported locales and remove empty encyclopedia counters.

## Alpha 0.84.3 Integration readiness

- Keep world grading inside the world canvas and migrate saved settings to the supported fields.
- Add draft preview, runtime application, local persistence, JSON exchange and reset to the three developer laboratories.
- Route sound profiles through the combat mixer and animation profiles through hero and VFX rendering, preserving simulation timing.

## Alpha 0.84.2 Master polish

- Add Filter Lab with live world grading, three presets, A/B comparison, saved settings and JSON export.
- Distinguish light and heavy directional hits and shorten the visual delay between opening a chest and revealing loot.
- Add peripheral HUD cues for healing, readiness, style rank and currency. Unify interaction states and support keyboard navigation of encyclopedia tabs.
- Add Sound Lab for the existing combat mixer and expand Animation Lab with frame timing, pivot, attachment and contact-effect previews.

## Alpha 0.84.1 Final polish

- Complete the three-layer dialogue bezel and update the full-body Warrior art.
- Anchor loot notifications above the combat controls, expire them on the simulation clock and improve tooltip placement, localized cooldowns and stat legibility.
- Raise forest surface visibility, keep the color treatment in the world layer and sharpen contact shadows and local warm light.
- Distinguish damage and transfer on the squad silhouettes. Document the audio mix and asset integration without changing existing sound levels.

## Alpha 0.84 Expedition pacing

- Layer dialogue portraits between a solid base and the existing decorative frame with opaque corners.
- Lighten the forest floor and add local landmarks with the existing modular atlas across all thirteen themes.
- Stage territorial encounters beyond the camera, with short recoveries, a limited number of road patrols and planned local elites.

## Alpha 0.83.1 Modular Level Generation

- Assemble all 13 Dark Forest themes from individual atlas objects, tiled surfaces and per-object collision footprints.
- Use the same blueprints in the expedition and campaign. Rebuild the city backdrop with independent props while retaining its map and navigation.
- Preserve the five-zone layout and ten-minute expedition. Derive variations from each object's anchor so blueprint edits leave neighboring objects intact.

## Alpha 0.83 Dark Forest

- Generate five spaced landmarks in an open, seeded forest. Preserve the village, both events and the final arena.
- Group sparse trees around clearings, connect roads to entrances and reuse the collision and lighting of each themed arena.
- Validate reproducibility, geometry, landmark reachability, encounter entry points and the ten-minute time limit.

## Alpha 0.83 Display

- Align the interface, pointer input and fixed 1920 × 1080 render surface to the same scaled canvas bounds.
- Add windowed and fullscreen controls. Restore the selected browser mode on the first input after a restart.

## Alpha 0.82.2 Game Feel Polish

- Replaced the forest screen overlays and pulsing lights with shaded terrain, local light at existing sources and warm tints on nearby units.
- Kept burning and slow cues visible together and guarded the boss telegraph when the attack has no lunge phase.
- Reduced repeat work in the effect pool, combat audio and the HUD while retaining live item cooldowns.

## Alpha 0.82.2 Final UI Corrections

- Reorganized the character view around full-body artwork, current vitals, stats and learned abilities.
- Refined pause controls, tooltip placement and town dialogs. The Animation Lab remains in the developer scene selector.

## Alpha 0.82.2 Game Feel Foundation

- The camera follows the interpolated leader within the map bounds and uses a stable zoom.
- Reserved local contact poses for stronger hits, added brief sprite feedback and reduced routine combat numbers.
- Added event-bound visual cues, a shared surface lookup, world-grade comparison and restrained XP feedback.
- Preserved reserve heroes in the existing campaign checkpoint when a location ends.

## Alpha 0.82.2 UI finalization

- Restored the separate bottom HUD groups and connected the equipped Phoenix effect to the owner’s live cooldown.
- Added framed, clipped portraits to the squad, encyclopedia, dialogue and treasure views.
- Refined the city, recruitment and trading dialogs, campaign rewards, defeat actions and treasure reveal.
- Updated player-facing copy and the Even Falcons Bleed title.

## Alpha 0.82.2 UI art direction

- Removed the outer combat HUD frame and contained health fills in the squad rows.
- Updated the campaign intro, leader selection, squad and expedition prep, city, journey, results and ending with shared leather panels, steel controls and aged oak bases.
- Updated the menu, settings, encyclopedia, shops, treasure reveal, defeat and animation lab surfaces. Item icons and character art retain their existing files.

## Alpha 0.82.2 UI acceptance fixes

- Moved loot notifications clear of the Style Meter and moved the class and level tag next to the hero name in L.
- Aligned the displayed style gauge with the exact rank thresholds.

## Alpha 0.82.2 UI recomposition

- Reorganized L around the roster, selected equipment and bag, character portrait and stats, and compact ability cards with live rank changes.
- Consolidated bottom HUD controls and item indicators, integrated the L shortcut, and resized live dialogue.
- Reworked upgrade card hierarchy and highlighted the parameters that change with the next rank.

## Alpha 0.82.2 UI final corrections

- Expanded the L ability cards, split the stat table into current, gear and next-level values, and added item and ability tooltips.
- Standardized the bottom HUD, offer frames and item icon rendering. The collection shows real primary stats and base values across possible rarities.

## Alpha 0.82.2 UI final polish

- Combined squad, inventory and upgrade actions in L and removed the standalone I screen.
- Restored the reference offer layout and keyboard selection. The HUD renders learned perk icons and separates command, leader ability and dash readiness.
- Rejoined the portrait frame cuts, tiled the original leather, and restored the settings slider handle and class stat cards.

## Alpha 0.82.2 UI port

- Ported the supplied EFB menu, settings, pause, five encyclopedia tabs and combat HUD.
- Restored the live D–SSS style meter using the original rank badges and progress frame. Style scoring and decay run independently of legacy recovery bonuses.
- Styled the squad dossier, live inventory and upgrade cards using the supplied UI frames. Item interactions use the existing loot commands.
- Embedded the supplied frame artwork, type and cursor into the offline HTML build.
- See the [UI implementation and verification notes](docs/UI-PORT-ALPHA-0.82.2.md).
