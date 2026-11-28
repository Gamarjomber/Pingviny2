'use strict';
// One-time lexical rename of recovered minified bindings. Do not rerun on normal builds.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(path.join(root,'src')).filter(x=>x.endsWith('.js')).map(x=>path.join(root,'src',x));
const program = ts.createProgram(files,{allowJs:true,checkJs:false,noEmit:true,target:ts.ScriptTarget.ES2022});
const checker=program.getTypeChecker();
const specs={
  'Simulation.constructor': ['config','arena','seed'],
  'Simulation.setViewport': ['viewport'],
  'Squad.constructor': ['config','world','eventBus','random','spawn'],
  'Squad.addUnit': ['classId','maxHealth'],
  'Squad.damageUnit': ['unit','damage'],
  'Squad.damageLeader': ['damage','attackerX','attackerY'],
  'Squad.healUnit': ['unit','amount'],
  'Squad.healLeader': ['amount'],
  'Squad.knockDown': ['unit'],
  'Squad.updateFallen': ['dt'],
  'Squad.update': ['dt','input'],
  'Squad.updateAbilities': ['dt','input'],
  'Squad.holdLeaderInRing': ['group','dt','input'],
  'Squad.moveLeader': ['dt','input'],
  'Squad.accumulateSpiral': ['turnDelta','maxTurn','dt'],
  'Squad.updatePen': ['dt'],
  'Squad.segmentClear': ['fromX','fromY','toX','toY'],
  'Squad.startRingGroup': ['center','spacing'],
  'Squad.markRejoined': ['units'],
  'Squad.returnToChain': ['group'],
  'Squad.updateGroups': ['dt'],
  'EnemySystem.constructor': ['squad','world','eventBus','random'],
  'EnemySystem.spawn': ['defId','x','y'],
  'EnemySystem.slow': ['enemy','multiplier','duration'],
  'EnemySystem.hurt': ['enemy','damage','sourceX','sourceY','knockback'],
  'EnemySystem.pickTarget': ['enemy'],
  'EnemySystem.targetPos': ['enemy'],
  'EnemySystem.step': ['enemyIndex','dt'],
  'WarriorSystem.constructor': ['squad','enemies','eventBus','random'],
  'WarriorSystem.setEnabled': ['enabled'],
  'WarriorSystem.update': ['dt','input'],
  'WarriorSystem.updateAbility': ['dt','input'],
  'WarriorSystem.updateSlash': ['dt'],
  'WarriorSystem.moveWaves': ['dt'],
  'WarriorSystem.updateRing': ['dt'],
  'CombatSystem.constructor': ['squad','enemies','world','eventBus','random'],
  'CombatSystem.update': ['dt'],
  'CombatSystem.updateUnit': ['unit','dt'],
  'CombatSystem.nearestEnemies': ['x','y','range','maxTargets'],
  'CombatSystem.tryHeal': ['healer','range','amount'],
  'EventBus.on': ['event','handler'],
  'EventBus.emit': ['event','payload'],
  'Modifiers.set': ['source','modifier','multiplier'],
  'Modifiers.clear': ['source'],
  'Modifiers.get': ['modifier'],
  'Trail.seedStraight': ['x','y','heading','length','step'],
  'Trail.setPen': ['x','y','step'],
  'Trail.place': ['headX','headY','count','spacing','outX','outY','outHeading'],
  'Trail.trimTo': ['length'],
  'Trail.extendBack': ['count'],
  'DriveModel.cap': ['config'],
  'DriveModel.loseRhythm': ['reason'],
  'DriveModel.begin': ['dt','input','state','config'],
  'DriveModel.end': ['dt','state','config'],
  'InputController.constructor': ['scene','getLeaderPos','deadzone'],
  'CameraRig.constructor': ['camera','config','origin'],
  'CameraRig.update': ['dt','leader','cursor','unitCount'],
  'CameraRig.shake': ['duration','intensity'],
  'SpatialGrid.constructor': ['cellSize'],
  'SpatialGrid.key': ['cellX','cellY'],
  'SpatialGrid.insert': ['entityIndex','x','y'],
  'SpatialGrid.query': ['x','y','radius','visit'],
  'circleRectContact': ['rect','x','y','radius'],
  'circleCircleContact': ['circle','x','y','radius'],
  'solidContact': ['solids','x','y','radius'],
  'segmentIntersection': ['from','to','segmentStart','segmentEnd'],
  'formationSlots': ['count','spacing'],
  'assignSlots': ['units','slots','centerX','centerY'],
  'rollDamage': ['baseDamage','squad','random'],
  'wavePoints': ['wave','segments'],
  'waveHitsCircle': ['wave','x','y','radius'],
  'wrapAngle': ['angle'],
  'preloadSprites': ['scene'],
  'countSpriteFrames': ['scene','classId'],
  'resolveSpriteVariant': ['classId','direction'],
};
// Additional local bindings in selected methods. Only rename a binding if it is
// declared directly in that function body. Shadowed names in nested scopes are not touched.
const locals={
 'Squad.addUnit':{n:'initialHealth',r:'unit',i:'chainIndex'},
 'Squad.damageLeader':{r:'leader',i:'bodyguard'},
 'Squad.healUnit':{n:'previousHealth'},
 'Squad.healLeader':{t:'leader',n:'previousHealth'},
 'Squad.knockDown':{t:'chainIndex',n:'downDuration'},
 'Squad.updateFallen':{t:'leader',n:'pickupRadius'},
 'Squad.update':{n:'leaderRing'},
 'Squad.updateAbilities':{n:'leader'},
 'Squad.minTurnRadius':{e:'config',t:'nearbyCount',n:'spiralTurns'},
 'Squad.holdLeaderInRing':{r:'leader',i:'config',a:'maxTurn',o:'slot'},
 'Squad.moveLeader':{n:'leader',r:'config',i:'leaderRing',a:'isDashing',o:'driveStep',s:'travelDistance',c:'substeps'},
 'EnemySystem.spawn':{r:'definition',i:'enemy'},
 'EnemySystem.hurt':{a:'offsetX',o:'offsetY',s:'distance'},
 'EnemySystem.pickTarget':{t:'closestUnit',n:'bestDistanceSquared'},
 'EnemySystem.step':{n:'enemy',r:'definition',i:'slowMultiplier',a:'target',o:'directionX',s:'directionY',c:'distance',l:'velocityX',u:'velocityY'},
 'WarriorSystem.updateAbility':{r:'config',i:'leader',a:'enemyList',o:'radius'},
 'CombatSystem.updateUnit':{n:'definition',r:'attack',i:'targets'},
 'CombatSystem.nearestEnemies':{i:'candidates',a:'enemyList'},
 'CombatSystem.tryHeal':{r:'target',i:'lowestHealthRatio',a:'leader',o:'leaderHealthRatio'},
 'Modifiers.set':{r:'sourceModifiers'},
 'Modifiers.get':{t:'product'},
 'DriveModel.begin':{i:'headingError',a:'turnSign',o:'braking',s:'dashing',c:'bouncing',l:'counterSteering'},
 'DriveModel.end':{r:'dashing',i:'bouncing',a:'speed',s:'turnedAngle'},
 'formationSlots':{n:'radius',r:'slots'},
 'assignSlots':{i:'count',a:'bestCost',o:'assignment'},
 'circleRectContact':{i:'closestX',a:'closestY',o:'offsetX',s:'offsetY',c:'distanceSquared',l:'left',u:'right',d:'top',f:'bottom',p:'minDepth'},
 'circleCircleContact':{i:'offsetX',a:'offsetY',o:'distance',s:'combinedRadius'},
 'solidContact':{i:'deepestContact'},
 'wrapAngle':{t:'wrapped'},
};
let changed=0, skipped=[];const changes={};
for(const filename of files){
 const sf=program.getSourceFile(filename), edits=[], owners=new Map();
 function visit(node,owner){
   if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.initializer&&ts.isClassExpression(node.initializer)) owner=node.name.text;
   let key=ts.isFunctionDeclaration(node)&&node.name?node.name.text:ts.isConstructorDeclaration(node)?`${owner}.constructor`:ts.isMethodDeclaration(node)&&node.name?`${owner}.${node.name.getText(sf)}`:null;
   if(key&&(specs[key]||locals[key])){
     const candidates=[]; (specs[key]??[]).forEach((name,i)=>{const p=node.parameters?.[i]; if(p&&ts.isIdentifier(p.name)) candidates.push([p.name,name]);});
     for(const st of node.body?.statements??[])if(ts.isVariableStatement(st))for(const d of st.declarationList.declarations)if(ts.isIdentifier(d.name)&&locals[key]?.[d.name.text]) candidates.push([d.name,locals[key][d.name.text]]);
     const existing=new Set();function collect(n){if(ts.isIdentifier(n))existing.add(n.text);ts.forEachChild(n,collect);}collect(node);
     for(const [id,name] of candidates){
       if(id.text===name)continue;
       // Conservatively avoid capturing any existing lexical reference or declaration.
       // Property-only identifiers need not prevent a rename, but conservatism is safe.
       const symbol=checker.getSymbolAtLocation(id);if(!symbol)continue;
       let conflict=false;
       function check(n){if(ts.isIdentifier(n)&&n.text===name){const p=n.parent;const prop=(ts.isPropertyAccessExpression(p)&&p.name===n)||(ts.isPropertyAssignment(p)&&p.name===n)||(ts.isMethodDeclaration(p)&&p.name===n);if(!prop)conflict=true;}ts.forEachChild(n,check);}check(node);
       if(conflict){skipped.push(`${key}.${id.text}->${name}`);continue;}
       if(owners.has(symbol))continue;owners.set(symbol,name);changed++;(changes[key]??=[]).push(`${id.text} → ${name}`);
     }
   }
   ts.forEachChild(node,n=>visit(n,owner));
 }
 visit(sf,null);
 function replace(node){
   if(ts.isIdentifier(node)){
     const p=node.parent;
     if(ts.isShorthandPropertyAssignment(p)&&p.name===node){const sym=checker.getShorthandAssignmentValueSymbol(p);if(owners.has(sym))edits.push([node.getStart(sf),node.end,`${node.text}: ${owners.get(sym)}`]);}
     else if(!(ts.isPropertyAccessExpression(p)&&p.name===node)&&!(ts.isPropertyAssignment(p)&&p.name===node)&&!(ts.isBindingElement(p)&&p.propertyName===node)){
       const symbol=checker.getSymbolAtLocation(node);if(owners.has(symbol))edits.push([node.getStart(sf),node.end,owners.get(symbol)]);
     }
   }
   ts.forEachChild(node,replace);
 }
 replace(sf);let code=sf.text;for(const [a,b,t] of edits.sort((a,b)=>b[0]-a[0]))code=code.slice(0,a)+t+code.slice(b);fs.writeFileSync(filename,code);
}
fs.writeFileSync(path.join(root,'verification','lexical-refactor.json'),JSON.stringify({changed,skipped,changes},null,2)+'\n');console.log({changed,skipped});
