var HERO_CLASSES = {
    knight: {
        id: `knight`, sprite: `knight`, name: tr("73"), color: 0x4785d8, role: `melee`, maxHp: 160, attack: {
            kind: `melee`, range: 24, damage: 10, interval: .8, maxTargets: 1
        }
    }, swordsman: {
        id: `swordsman`, sprite: `swordsman`, name: tr("74"), color: 0x48a6a5, role: `melee`, maxHp: 110, attack: {
            kind: `melee`, range: 24, damage: 9, interval: .45, maxTargets: 3
        }
    }, rogue: {
        id: `rogue`, sprite: `rogue`, name: tr("75"), color: 0xa16ac8, role: `melee`, maxHp: 75, attack: {
            kind: `melee`, range: 36, damage: 7, interval: .3, maxTargets: 1
        }
    }, archer: {
        id: `archer`, sprite: `archer`, name: tr("76"), color: 0x7eab4f, role: `ranged`, maxHp: 70, attack: {
            kind: `projectile`, range: 140, damage: 8, interval: .8, projectileSpeed: 260, pierce: 0, color: 0xd8bc79, visual: `arrow`
        }
    }, mage: {
        id: `mage`, sprite: `mage`, name: tr("77"), color: 0xf1843e, role: `mystic`, maxHp: 60, attack: {
            kind: `projectile`, range: 120, damage: 16, interval: 1.5, projectileSpeed: 150, pierce: 0, color: 0xff813e, visual: `fire`
        }
    }, priest: {
        id: `priest`, sprite: `priest`, name: tr("78"), color: 0xf1e9d9, role: `mystic`, maxHp: 80, attack: {
            kind: `heal`, range: 70, damage: 0, interval: 1.5, healAttack: .5, healMaxHp: .01
        }, offense: {
            kind: `projectile`, range: 115, damage: 5, interval: 1.4, projectileSpeed: 165, pierce: 0, color: 0xffedb0, visual: `holy`
        }
    }, warrior: {
        id: `warrior`, sprite: `warrior`, name: tr("79"), color: 0xc94d55, role: `melee`, maxHp: 125, attack: {
            kind: `melee`, range: 24, damage: 12, interval: .7, maxTargets: 2
        }
    }, gunner: {
        id: `gunner`, sprite: `gunner`, name: tr("80"), color: 0x606870, role: `ranged`, maxHp: 70, attack: {
            kind: `projectile`, range: 175, damage: 14, interval: 1.1, projectileSpeed: 400, pierce: 0, color: 0xf6d8a5, visual: `bullet`
        }
    }, bard: {
        id: `bard`, sprite: `bard`, name: tr("81"), color: 0xe58b81, role: `ranged`, maxHp: 85, attack: {
            kind: `projectile`, range: 125, damage: 6, interval: .85, projectileSpeed: 145, pierce: 0, color: 0xffa7b9, visual: `note`
        }
    }
};
