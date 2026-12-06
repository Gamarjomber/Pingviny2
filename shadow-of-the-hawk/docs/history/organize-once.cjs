const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),src=path.join(root,'src');
const plan=[
 ['01-bootstrap-assets.js',[['engine/bootstrap-assets.js',null]]],
 ['02-campaign.js',[['campaign/progression.js',null]]],
 ['03-campaign-ui.js',[['campaign/save-store.js',null],['data/hero-classes.js','var HERO_CLASSES ='],['ui/campaign-components.js','var UI_COLORS ='],['scenes/campaign-entry.js','var BootScene =']]],
 ['04-enemy-config.js',[['scenes/location-complete.js',null],['engine/fixed-stepper.js','var FixedStepper ='],['data/enemy-config.js','var CAMERA_CONFIG =']]],
 ['05-input-geometry.js',[['engine/input-and-geometry.js',null]]],
 ['06-enemy-system.js',[['gameplay/enemy-system.js',null]]],
 ['07-warrior-combat.js',[['gameplay/warrior-system.js',null],['rendering/combat-view.js','var EnemyView =']]],
 ['08-squad-config.js',[['data/squad-config.js',null]]],
 ['09-rendering-map.js',[['rendering/squad-view.js',null],['world/castle.js','var CASTLE_BASE_WIDTH =']]],
 ['10-combat-and-movement.js',[['engine/event-bus.js',null],['gameplay/combat-system.js','var CombatSystem ='],['gameplay/modifiers-and-ring.js','var Modifiers ='],['gameplay/trail.js','var Trail ='],['gameplay/drive-model.js','var DEGREES_PER_RADIAN =']]],
 ['11-squad-physics.js',[['gameplay/squad.js',null]]],
 ['11z-battle-trance.js',[['gameplay/battle-trance.js',null],['ui/trance-hud.js','function createTranceHud(']]],
 ['12-simulation.js',[['gameplay/simulation.js',null]]],
 ['13-location-generation.js',[['world/location-generator.js',null]]],
 ['14-presets-ui.js',[['ui/chain-bar.js',null],['data/movement-presets.js','var PRESET_DEFAULTS =']]],
 ['15-game-scenes.js',[['ui/settings-panel.js',null],['scenes/location.js','var tutorialHints ='],['scenes/menu-and-campaign.js','var MainMenuScene ='],['scenes/sandbox.js','var SANDBOX_BORDER =']]],
 ['16-endless-bootstrap.js',[['scenes/endless.js',null],['engine/launch.js','var gameInstance =']]],
];
const manifest=[];let lines=0;
for(const [old,parts] of plan){const code=fs.readFileSync(path.join(src,old),'utf8');const starts=parts.map(([,anchor])=>anchor?code.indexOf(anchor):0);if(starts.some(i=>i<0)||starts.some((v,i)=>i&&v<=starts[i-1]))throw Error(old);parts.forEach(([name],i)=>{const text=code.slice(starts[i],starts[i+1]??code.length);let file=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);if(file.parseDiagnostics.length)throw Error(name);const edits=[];function walk(n){if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.ExclamationToken&&ts.isNumericLiteral(n.operand)&&['0','1'].includes(n.operand.text))edits.push([n.getStart(file),n.end,n.operand.text==='0'?'true':'false']);ts.forEachChild(n,walk)}walk(file);let revised=text;for(const [a,b,v] of edits.sort((a,b)=>b[0]-a[0]))revised=revised.slice(0,a)+v+revised.slice(b);file=ts.createSourceFile(name,revised,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);const printed=ts.createPrinter({newLine:ts.NewLineKind.LineFeed}).printFile(file);const output=path.join(src,name);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,printed);manifest.push(name);lines+=printed.split('\n').length;});fs.unlinkSync(path.join(src,old));}
fs.writeFileSync(path.join(root,'source-order.json'),JSON.stringify(manifest,null,2)+'\n');console.log(manifest.length,lines);
