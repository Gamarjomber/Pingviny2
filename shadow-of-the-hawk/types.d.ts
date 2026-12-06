// The bundled Phaser runtime is a prebuilt external dependency. Type its integration boundary.
declare const r: any;
interface Window {
    __game: any;
    __alphaVersion: string;
    __alphaReport: () => object | null;
    __saveAlphaReport: () => boolean;
    __formationDebug: () => object | null;
    __v4Test: object;
    __antiStackTest: object;
    __rosterVisual: object;
    __combatClasses: object;
}

// The supplied reaction engine also runs unchanged in CommonJS tests.
declare const module: { exports: any };
