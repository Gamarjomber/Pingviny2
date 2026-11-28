'use strict';
// A compact navigation index for developers and agents; regenerated from the actual AST.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const {root,readSources} = require('./project.cjs');
let lines=['# Source symbol index','', 'Generated with `npm run index`. Line numbers are navigation aids, not a public API.',''];
for(const {file,text} of readSources()) {
    const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
    const at=n=>ast.getLineAndCharacterOfPosition(n.getStart(ast)).line+1;
    lines.push(`## \`src/${file}\``,'');
    for(const st of ast.statements) {
        if(ts.isFunctionDeclaration(st)&&st.name) lines.push(`- \`${st.name.text}()\` — L${at(st)}`);
        if(ts.isVariableStatement(st)) for(const d of st.declarationList.declarations) {
            lines.push(`- \`${d.name.getText(ast)}\` — L${at(d)}`);
            if(d.initializer&&ts.isClassExpression(d.initializer)) for(const member of d.initializer.members) {
                if(ts.isMethodDeclaration(member)||ts.isConstructorDeclaration(member)||ts.isGetAccessorDeclaration(member)||ts.isSetAccessorDeclaration(member)) lines.push(`  - \`${member.name?.getText(ast)??'constructor'}\` — L${at(member)}`);
            }
        }
    }
    lines.push('');
}
fs.writeFileSync(path.join(root,'docs/SOURCE_INDEX.md'),lines.join('\n').trimEnd()+'\n');
