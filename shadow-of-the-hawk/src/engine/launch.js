document.getElementById("gameover").innerHTML = tr("hud.gameover");
var gameInstance = new PhaserEngine.Game({
    type: PhaserEngine.AUTO, parent: `game`, width: SCREEN_WIDTH, height: SCREEN_HEIGHT, backgroundColor: `#0b0710`, pixelArt: true, roundPixels: false, antialias: false, scale: { mode: PhaserEngine.Scale.FIT, autoCenter: PhaserEngine.Scale.CENTER_BOTH }, scene: [
        BootScene, MainMenuScene, SettingsScene, CreditsScene, NewGameScene, LocationScene, KingHallScene, PrepSquadScene, PrepCityScene, JourneyScene, Prep2Scene, LocationCompleteScene, EndingScene, SnakeDemoScene, EndlessWingScene, EndlessScene, AnimationLabScene, DebugNavScene
    ]
});
window.addEventListener(`keydown`, e => {
    e.key === `F2` && (e.preventDefault(), gameInstance.scene.isActive(`DebugNav`) ? gameInstance.scene.stop(`DebugNav`) : gameInstance.scene.start(`DebugNav`));
});
window.__game = gameInstance;
const displayModeKey='efb.display.mode';
function preferredDisplayMode(){
    try{return localStorage.getItem(displayModeKey)==='fullscreen'?'fullscreen':'windowed';}
    catch{return 'windowed';}
}
async function setGameDisplayMode(mode){
    try{
        if(mode==='fullscreen'&&!document.fullscreenElement){
            if(!document.fullscreenEnabled)return;
            await document.documentElement.requestFullscreen();
        }else if(mode==='windowed'&&document.fullscreenElement){
            await document.exitFullscreen();
        }
        localStorage.setItem(displayModeKey,mode);
    }catch{}
}
document.addEventListener('fullscreenchange',()=>gameInstance.scale.refresh());
// A browser requires a trusted input before restoring fullscreen after reload.
function restoreGameDisplayMode(event){
    if(!navigator.userActivation.isActive)return;
    document.removeEventListener('click',restoreGameDisplayMode,true);
    document.removeEventListener('keydown',restoreGameDisplayMode,true);
    if(event.target instanceof Element&&event.target.closest('[data-display]'))return;
    if(preferredDisplayMode()==='fullscreen')void setGameDisplayMode('fullscreen');
}
document.addEventListener('click',restoreGameDisplayMode,true);
document.addEventListener('keydown',restoreGameDisplayMode,true);

window.__alphaVersion = "0.84.3-alpha";
window.__alphaReport = () => {
    const scene = gameInstance.scene.getScenes(true).find(s => s.sim?.squad);
    if (!scene)
        return null;
    return {
        version: window.__alphaVersion, forest: scene.sim.director?{seed:scene.sim.arena.seed,territory:scene.sim.director.territory,phase:scene.sim.director.phase,encounters:scene.sim.director.sequence,peak:scene.sim.director.peak,history:scene.sim.director.history,boss:scene.sim.forestBossVariant}:null, trance: scene.sim.trance.snapshot(), formation: window.__formationDebug(), events: scene.sim.alphaEvents ?? [], time: scene.sim.time, config: { ...scene.sim.cfg }, spawn: { ...spawnConfig }, combatProfile: alphaProfile, projectiles: scene.sim.combat.projectiles.length, fallen: scene.sim.squad.fallen.map(u => ({
            id: u.id, hp: u.hp, x: u.x, y: u.y, time: u.downTimeLeft
        }))
    };
};
window.__saveAlphaReport = () => {
    const report = window.__alphaReport();
    if (!report)
        return false;
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: `application/json` }));
    const a = document.createElement(`a`);
    a.href = url;
    a.download = `shadow-alpha-debug.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
};
window.addEventListener(`keydown`, e => {
    if (e.code === `F8`) {
        e.preventDefault();
        window.__saveAlphaReport();
    }
});
window.__formationDebug = () => {
    const sc = gameInstance.scene.getScenes(true).find(s => s.sim?.squad);
    if (!sc)
        return null;
    const q = sc.sim.squad, a = q.route, h = a[a.length - 1]?.s ?? 0;
    return {
        head: {
            x: q.leader.x, y: q.leader.y, speed: q.leader.speed, blocked: q.headBlockedTime ?? 0
        }, chain: q.chain.map((u, i) => ({
            id: u.id, cls: u.classId, joining: !!u.unsettled, stuck: u.stuckTime ?? 0, routeLag: Number.isFinite(u.routeS) ? Math.max(0, h - (i + 1) * q.baseSpacing() - u.routeS) : null, headPass: !!u.headPass, position: [u.x, u.y]
        })), groups: q.groups.map(g => ({ id: g.id, age: g.age, count: g.units.length })), enemies: sc.sim.enemies.list.length
    };
};
window.__v4Test = {
    Sim: Simulation, EnemySystem: EnemySystem, defs: ENEMY_DEFS, spawn: spawnConfig
};
window.__antiStackTest = {
    Squad: Squad, config: DEFAULT_SQUAD_CONFIG, Bus: EventBus, Rng: SeededRandom, View: SquadView, Rig: CameraRig
};
window.__rosterVisual = rosterVisual;
window.__combatClasses = HERO_CLASSES;
