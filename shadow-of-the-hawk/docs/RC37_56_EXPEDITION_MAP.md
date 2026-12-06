# RC37.56 — Expedition Map

Base: RC37.55. Windows x64, Balanced profile.

- 4000 × 2400 procedural arena with 8 POIs; legacy Wave Laboratory unchanged.
- Curved 5-point roads, additional connections, collision-safe forest clearings, irregular vegetation. Terrain rendered in 512px chunks using recolored supplied Pixel Art Top Down - Basic v1.2.3 art (24 derived PNG textures). Original pack contained no explicit license text; confirm distribution rights before public release. Landmarks are currently decorative, not new interactive buildings.
- Conservative route estimate computed using shortest road graph and all-POI itinerary ending at Ancient Tree; 500 seeds: 158.50–236.26 seconds at 45 units/s; median 194.22. This is geometric route cost, not a real combat playthrough or guarantee for every seed.
- 600 active simulation seconds deadline; final-minute HUD warning, then hard defeat. Mastery pause does not consume simulation time. Current deadline is provisional, not a catastrophe animation or enemy onslaught.
- One automated encounter per named nonfriendly territory, four wild encounters per run. Existing boss selection and combat stats retained. Visit and boss defeat counters are separate from quest/item tracking. Full quest, loot, and successful expedition extraction remain unimplemented.
- Fresh checks: 106/106 RC37.55 geometry/encounter cases, 5/5 RC37.56 expedition cases, static check and browser smoke with repeat seed and Wave Lab. Native Windows launch not tested on Linux; cross-compiled EXE embeds Balanced HTML.
