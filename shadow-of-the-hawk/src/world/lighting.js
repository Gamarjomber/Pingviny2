// Authored light positions affect local surfaces and actor tints only.
const WORLD_LIGHT_CELL=96;
const WORLD_GROUND_TINT=0xd0d8df;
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
        gradient.addColorStop(.30,'rgba(255,255,255,.72)');
        gradient.addColorStop(.68,'rgba(255,255,255,.18)');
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
    const strength=scene.worldLabGrade?.light??1;
    if(strength===0)return undefined;
    const cell=WORLD_LIGHT_CELL;
    const bucket=scene.worldLightGrid.get(Math.floor(x/cell)*8192+Math.floor(y/cell));
    let nearest=null,influence=.13;
    for(const light of bucket??[]){
        const dx=x-light.x,dy=y-light.y,weight=1-(dx*dx+dy*dy)/light.radius2;
        if(weight>influence){nearest=light;influence=weight;}
    }
    if(!nearest)return undefined;
    const mix=Math.round(influence*5)*.045*strength;
    const channel=shift=>255-Math.round((255-(nearest.color>>shift&255))*mix);
    return channel(16)<<16|channel(8)<<8|channel(0);
}

const EFB_GRADE_PRESETS={
    RAW:{exposure:0,contrast:1,saturation:1,temperature:0,depth:0,shadow:'#151a20',light:0,contact:1},
    NATURAL:{exposure:0,contrast:1,saturation:1,temperature:0,depth:0,shadow:'#151a20',light:1,contact:1},
    CHIAROSCURO:{exposure:.24,contrast:1.03,saturation:1.04,temperature:-.13,depth:.06,shadow:'#41566a',light:1.31,contact:1.06},
};
const EFB_GRADE_FIELDS=[
    ['exposure','Exposure (EV)',-.65,.65,.01],['contrast','Contrast',.75,1.3,.01],
    ['saturation','Saturation',0,1.4,.01],['temperature','Temperature',-1,1,.01],
    ['depth','Shadow depth',0,.6,.01],['light','Local light',0,2,.01],['contact','Contact shadows',0,2,.01],
];
const worldGradeProfile=createLabProfile('world-grade','efb.world-grade.v1',value=>{
    const grade={...EFB_GRADE_PRESETS.CHIAROSCURO};
    for(const [key,,min,max] of EFB_GRADE_FIELDS)grade[key]=labNumber(value[key],min,max,grade[key]);
    if(typeof value.shadow==='string'&&/^#[0-9a-f]{6}$/i.test(value.shadow))grade.shadow=value.shadow;
    return grade;
}, value=>[...EFB_GRADE_FIELDS.map(([key])=>key),'shadow'].some(key=>Object.hasOwn(value,key)));

function installWorldGrade(scene){
    const canvas=scene.game.canvas;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.style.cssText='position:absolute;width:0;height:0';
    svg.innerHTML='<filter id="efb-grade" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="table"/><feFuncG type="table"/><feFuncB type="table"/></feComponentTransfer></filter>';
    document.body.append(svg);
    const channels=[...svg.querySelectorAll('feComponentTransfer > *')];
    const render=grade=>{
        const g=scene.worldGradeEnabled?grade:EFB_GRADE_PRESETS.NATURAL;
        scene.worldLabGrade=g;
        const tint=parseInt(g.shadow.slice(1),16);
        channels.forEach((fn,i)=>{
            const color=(tint>>((2-i)*8)&255)/255, warmth=(1-i)*g.temperature*.17;
            const dark=clamp((1-g.depth*.55+warmth)/3+color*g.depth*.12,0,1);
            fn.setAttribute('tableValues',`0 ${dark} ${clamp(2/3+warmth*.5,0,1)} 1`);
        });
        const chroma=g.temperature!==0||g.depth!==0?' url(#efb-grade)':'';
        canvas.style.filter=g.exposure===0&&g.contrast===1&&g.saturation===1&&!chroma?'none':`brightness(${2**g.exposure}) contrast(${g.contrast}) saturate(${g.saturation})${chroma}`;
        for(const light of scene.worldLabLights??[])light.setAlpha(WORLD_LIGHT_STRENGTH*g.light);
        for(const shadow of scene.worldLabShadows??[])shadow.setAlpha(Math.min(1,.58*g.contact));
    };
    scene.renderWorldGrade=render;
    const restore=()=>render(worldGradeProfile.current());
    restore();
    scene.events.on('wake',restore);
    scene.events.once('shutdown',()=>{
        scene.events.off('wake',restore);
        svg.remove();canvas.style.filter='';scene.renderWorldGrade=null;scene.worldLabGrade=null;
        scene.worldLabLights=null;scene.worldLabShadows=null;
    });
}
function installWorldFilterLab(scene,root){
    let grade={...worldGradeProfile.current()},raw=false;
    const block=document.createElement('section');block.className='filter-dev';block.lang='en';
    const row=document.createElement('div');row.className='lab-actions';block.append(row);
    const inputs=new Map();
    const render=()=>scene.renderWorldGrade?.(raw?EFB_GRADE_PRESETS.RAW:grade);
    const sync=value=>{
        raw=false;compare.setAttribute('aria-pressed','false');grade={...value};
        for(const [key,{input,output}] of inputs){input.value=String(grade[key]);output.textContent=input.value;}
        render();
    };
    for(const [name,value] of Object.entries(EFB_GRADE_PRESETS))labAction(row,name,()=>sync(value));
    const compare=labAction(row,'A/B RAW',()=>{raw=!raw;compare.setAttribute('aria-pressed',String(raw));render();});
    const actions=document.createElement('div');actions.className='lab-actions';block.append(actions);
    installLabProfileActions(actions,worldGradeProfile,'efb-world-grade.json',()=>grade,sync);
    for(const [key,label,min,max,step] of [...EFB_GRADE_FIELDS,['shadow','Shadow color',0,0,0]]){
        const wrap=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
        wrap.append(String(label),input,output);block.append(wrap);inputs.set(key,{input,output});input.name=String(key);
        input.type=key==='shadow'?'color':'range';if(input.type==='range'){input.min=String(min);input.max=String(max);input.step=String(step);}
        input.oninput=()=>{grade[key]=key==='shadow'?input.value:Number(input.value);output.textContent=input.value;render();};
    }
    const observer=new MutationObserver(()=>{
        if(block.hidden||root.classList.contains('hidden'))scene.renderWorldGrade?.(worldGradeProfile.current());
        else render();
    });
    observer.observe(root,{attributes:true,attributeFilter:['class']});
    observer.observe(block,{attributes:true,attributeFilter:['hidden']});
    root.append(block);sync(grade);
    scene.events.once('shutdown',()=>{observer.disconnect();block.remove();});
}
