> Актуальные отделённые формы RC34 и изменения старого контракта: [RC34_DEPLOYED.md](RC34_DEPLOYED.md). Ниже исторический контекст; при расхождениях использовать RC34 и исходники.

> RC30 supersedes RC23 adjacency and parity bonuses. See RC30_BASICS.md.

# RC23 Formation — implementation guide

Source: owner document, mechanics sections 6, 7, 11, 12 only; class roster and existing leader ability from RC22 retained. Values below are experimental.

| Class | Signature / cooldown | Preferred third | Detached form |
|---|---|---|---|
| Knight | Shield Bash / 7s | front | hits up to 8, shield 20; guard gives leader shield 24 |
| Warrior | War Cry / 6s | front | radial impact, 3s local rally; no leader crescent |
| Samurai | Cross Cut / 7s | front | 6 targets, self heal 6, attack-rate bonus |
| Rogue | Shadow Strike / 6s | rear | up to 5 targets, shield 10; bodyguard variant rallies nearby allies |
| Archer | Snaring Volley / 8s | rear | slow field for 6s, ignition synergy |
| Mage | Fireburst / 8s | rear | AoE blast and 5s burning field |
| Priest | Sanctuary / 8s | middle | heal pulse and 5s healing field |
| Gunner | Piercing Shot / 7s | rear | up to 6 targets in line, stronger slow/hold shots |
| Bard | Battle Hymn / 9s | middle | 6s rally field |

Preferred third reduces skill CD by 12%. Rally: damage ×1.22, attack rate ×1.15 for followers; leader damage ×1.22. Rally refreshes rather than stacks; RC30 removed late recall. Skill timers use simulation seconds; pause freezes them. All skills probe every 0.25s when ready; persistent fields pulse every 0.5s. Effects max 48, one field per owner/type, use existing enemy spatial grid and shared Phaser graphics. Shields use existing absorption.

Dossier shows base cooldown, current cooldown, actual zone, attack multipliers and class-specific leader F. Localized names/descriptions use TSV.

Out of scope: new enemy archetypes, bosses, campaign/Sites generation, social memory, additional manual skill hotkeys, newly painted attack sprites. Need manual playtesting for final tuning.
