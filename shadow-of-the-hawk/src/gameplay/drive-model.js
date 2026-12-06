var DEGREES_PER_RADIAN = 180 / Math.PI;
var RADIANS_PER_DEGREE = Math.PI / 180;
var DriveModel = class DriveModel {
    dir = 0;
    arc = 0;
    arcTime = 0;
    idle = 0;
    counterT = 0;
    counterDir = 0;
    counterArc = 0;
    counterBonus = 1;
    counterLock = 0;
    longAcc = 0;
    bank = 0;
    realTurnRate = 0;
    slRate = 0;
    phase = ``;
    reset() {
        Object.assign(this, new DriveModel);
    }
    cap(config, abilitySpeed = 0) {
        return abilitySpeed || config.leaderSpeed;
    }
    begin(dt,input,state,config){
        const pickupBonus=!state.dashing&&!state.abilitySpeed&&(state.bounceLeft??0)<=0?(state.pickupBonus??0):0;
        const speed=(this.cap(config,state.abilitySpeed)+pickupBonus)*state.speedMult*(state.dashing?config.dashSpeedMult:1);
        const maxTurn=Math.PI*2;
        const delta=input.slowTime?0:input.targetAngle!=null?wrapAngle(input.targetAngle-state.heading):clamp(input.turnAxis??0,-1,1)*720*RADIANS_PER_DEGREE*dt;
        this.dir=Math.sign(delta);this.bank=0;this.counterT=0;this.counterBonus=1;this.longAcc=0;
        this.slRate=Math.abs(delta)/Math.max(dt,1e-6);this.phase='Direct';
        return {delta,speed,maxTurn};
    }
    end(dt,state,config){this.realTurnRate=this.slRate*DEGREES_PER_RADIAN;return state.speed;}
};
