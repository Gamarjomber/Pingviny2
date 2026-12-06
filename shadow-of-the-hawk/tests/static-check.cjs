'use strict';
const ts=require('typescript'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'shadow-static-'));
try {
const sources=require('../tools/project.cjs').readSources();
const code=sources.map(x=>x.text).join('\n');
const file=path.join(tmp,'game.js');fs.writeFileSync(file,code+'\nexport {};');
const p=ts.createProgram([file,path.join(root,'types.d.ts')],{allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ES2022,skipLibCheck:true,strict:false,lib:['lib.es2022.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts']});
const f=p.getSourceFile(file), diagnostics=ts.getPreEmitDiagnostics(p);let duplicates=[];
function walk(n){if(ts.isClassLike(n)||ts.isObjectLiteralExpression(n)){let names=new Set;for(const m of n.members??n.properties){if(!m.name||ts.isComputedPropertyName(m.name))continue;const k=m.name.getText(f).replace(/^['"]|['"]$/g,'');if(names.has(k))duplicates.push(k);names.add(k)}}ts.forEachChild(n,walk)}walk(f);
const errors=diagnostics.map(d=>({code:d.code,line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:null,message:ts.flattenDiagnosticMessageText(d.messageText,' ')}));
const report={pass:errors.length===0&&duplicates.length===0,diagnostics:errors,duplicateMembers:duplicates,sourceLines:code.split('\n').length,sourceFiles:sources.length,strictMode:false};
console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
