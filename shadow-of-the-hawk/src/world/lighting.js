// Authored light positions affect local surfaces and actor tints only.
const WORLD_LIGHT_CELL=96;
const WORLD_GROUND_TINT=0xc9d2dc;
const WORLD_LIGHT_STRENGTH=.14;
function shadeWorldGround(scene,image,tint=WORLD_GROUND_TINT){
    if(scene.worldGradeEnabled)image.setTint(tint);
    return image;
}
function addWorldLight(scene,x,y,radius,color){
    if(!scene.worldGradeEnabled||!(radius>0))return;
    const key='efb-world-light';
    if(!scene.textures.exists(key)){
        const tex=scene.textures.createCanvas(key,64,64),ctx=tex.getContext();
        const gradient=ctx.createRadialGradient(32,32,1,32,32,32);
        gradient.addColorStop(0,'rgba(255,255,255,1)');
        gradient.addColorStop(.46,'rgba(255,255,255,.54)');
        gradient.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);tex.refresh();
    }
    const point={x,y,radius2:radius*radius,color};
    const cell=WORLD_LIGHT_CELL,grid=scene.worldLightGrid;
    const sprite=scene.add.image(x,y,key).setDepth(.67).setTint(color).setBlendMode(PhaserEngine.BlendModes.ADD).setAlpha(WORLD_LIGHT_STRENGTH).setDisplaySize(radius*2,radius*2);
    (scene.worldLabLights??=new Set()).add(sprite);
    sprite.setAlpha(WORLD_LIGHT_STRENGTH*(scene.worldLabGrade?.light??1));
    const buckets=[];
    const attach=()=>{
        for(let i=Math.floor((point.x-radius)/cell);i<=Math.floor((point.x+radius)/cell);i++){
            for(let j=Math.floor((point.y-radius)/cell);j<=Math.floor((point.y+radius)/cell);j++){
                const id=i*8192+j;
                let nearby=grid.get(id);
                if(!nearby){nearby=[];grid.set(id,nearby);}
                nearby.push(point);buckets.push(id);
            }
        }
    };
    attach();
    return (nextX,nextY)=>{
        if(point.x===nextX&&point.y===nextY)return;
        for(const id of buckets){
            const nearby=grid.get(id);
            nearby.splice(nearby.indexOf(point),1);
            if(!nearby.length)grid.delete(id);
        }
        buckets.length=0;
        point.x=nextX;point.y=nextY;
        sprite.setPosition(nextX,nextY);
        attach();
    };
}
function worldActorTint(scene,x,y){
    if(!scene.worldGradeEnabled)return undefined;
    const cell=WORLD_LIGHT_CELL;
    const bucket=scene.worldLightGrid.get(Math.floor(x/cell)*8192+Math.floor(y/cell));
    let nearest=null,influence=.13;
    for(const light of bucket??[]){
        const dx=x-light.x,dy=y-light.y,weight=1-(dx*dx+dy*dy)/light.radius2;
        if(weight>influence){nearest=light;influence=weight;}
    }
    if(!nearest)return undefined;
    const mix=Math.round(influence*5)*.045;
    const channel=shift=>255-Math.round((255-(nearest.color>>shift&255))*mix);
    return channel(16)<<16|channel(8)<<8|channel(0);
}

const EFB_GRADE_PRESETS={
    RAW:{exposure:0,contrast:1,saturation:1,temperature:0,depth:0,shadow:'#151a20',light:0,contact:1,vignette:0},
    NATURAL:{exposure:0,contrast:1,saturation:1,temperature:0,depth:0,shadow:'#151a20',light:1,contact:1,vignette:0},
    CHIAROSCURO:{exposure:.07,contrast:1.07,saturation:.91,temperature:.1,depth:.18,shadow:'#253044',light:1.25,contact:1.18,vignette:.12},
};
function exportLabSettings(name,value){
    const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function installWorldFilterLab(scene,root){
    const settingsKey='efb.world-grade.v1', canvas=scene.game.canvas;
    const fields=[['exposure','Exposure (EV)',-.65,.65,.01],['contrast','Contrast',.75,1.3,.01],
        ['saturation','Saturation',0,1.4,.01],['temperature','Temperature',-1,1,.01],
        ['depth','Shadow depth',0,.6,.01],['light','Local light',0,2,.01],
        ['contact','Contact shadows',0,2,.01],['vignette','Vignette',0,.28,.01]];
    let saved={};try{saved=JSON.parse(localStorage.getItem(settingsKey))??{};}catch{}
    let grade={...EFB_GRADE_PRESETS.NATURAL};
    for(const [key,,min,max] of fields)if(Number.isFinite(saved[key]))grade[key]=clamp(saved[key],min,max);
    if(/^#[0-9a-f]{6}$/i.test(saved.shadow))grade.shadow=saved.shadow;
    const block=document.createElement('section');block.className='filter-dev';block.lang='en';
    const row=document.createElement('div');row.className='lab-actions';block.append(row);
    const inputs=new Map(),event=new AbortController();let raw=false;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.style.cssText='position:absolute;width:0;height:0';
    svg.innerHTML='<filter id="efb-grade" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="table"/><feFuncG type="table"/><feFuncB type="table"/></feComponentTransfer></filter>';
    document.body.append(svg);
    const vignette=document.createElement('div');vignette.style.cssText='position:fixed;pointer-events:none;z-index:1';document.body.append(vignette);
    const box=()=>{const r=canvas.getBoundingClientRect();Object.assign(vignette.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});};
    const apply=()=>{
        const g=raw?EFB_GRADE_PRESETS.RAW:grade;scene.worldLabGrade=g;
        const tint=parseInt(g.shadow.slice(1),16);
        [...svg.querySelectorAll('feComponentTransfer > *')].forEach((fn,i)=>{
            const color=(tint>>((2-i)*8)&255)/255, warmth=(1-i)*g.temperature*.17;
            const dark=clamp(.24*(1-g.depth*.65+warmth)+color*g.depth*.12,0,1);
            fn.setAttribute('tableValues',`0 ${dark} ${clamp(.54+warmth*.5,0,1)} 1`);
        });
        const chroma=g.temperature!==0||g.depth!==0?' url(#efb-grade)':'';
        canvas.style.filter=raw||(g.exposure===0&&g.contrast===1&&g.saturation===1&&!chroma)?'none':`brightness(${2**g.exposure}) contrast(${g.contrast}) saturate(${g.saturation})${chroma}`;
        vignette.style.background=g.vignette?`radial-gradient(ellipse at center,transparent 58%,rgba(0,0,0,${g.vignette}) 100%)`:'none';box();
        for(const light of scene.worldLabLights??[])light.setAlpha(WORLD_LIGHT_STRENGTH*g.light);
        for(const shadow of scene.worldLabShadows??[])shadow.setAlpha(g.contact);
        for(const view of [scene.view,scene.combatView])view?.shadow?.setAlpha(g.contact);
    };
    const sync=()=>{for(const [key,{input,output}] of inputs){input.value=String(grade[key]);output.textContent=input.value;}apply();};
    const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;row.append(b);return b;};
    for(const name of Object.keys(EFB_GRADE_PRESETS))button(name,()=>{raw=false;compare.setAttribute('aria-pressed','false');grade={...EFB_GRADE_PRESETS[name]};sync();});
    const compare=button('A/B RAW',()=>{raw=!raw;compare.setAttribute('aria-pressed',String(raw));apply();});compare.setAttribute('aria-pressed','false');
    const status=document.createElement('output');status.setAttribute('aria-live','polite');
    button('Save',()=>{try{localStorage.setItem(settingsKey,JSON.stringify(grade));status.textContent='Saved';}catch{status.textContent='Storage unavailable';}});
    button('Export',()=>exportLabSettings('efb-world-grade.json',{version:1,...grade}));row.append(status);
    for(const [key,label,min,max,step] of [...fields,['shadow','Shadow color',0,0,0]]){
        const wrap=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
        wrap.append(String(label),input,output);block.append(wrap);inputs.set(key,{input,output});input.name=String(key);
        input.type=key==='shadow'?'color':'range';if(input.type==='range'){input.min=String(min);input.max=String(max);input.step=String(step);}
        input.oninput=()=>{grade[key]=key==='shadow'?input.value:Number(input.value);output.textContent=input.value;apply();};
    }
    window.addEventListener('resize',box,{signal:event.signal});
    root.append(block);sync();
    scene.events.once('shutdown',()=>{event.abort();block.remove();vignette.remove();svg.remove();canvas.style.filter='';scene.worldLabGrade=null;scene.worldLabLights=null;scene.worldLabShadows=null;});
}
