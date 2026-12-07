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
