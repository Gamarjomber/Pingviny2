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
    begin(dt, input, state, config) {
        let headingError = input.targetAngle === null ? Number(input.turnAxis || 0) : wrapAngle(input.targetAngle - state.heading), turnSign = Math.abs(headingError) < .013 ? 0 : Math.sign(headingError), braking = !!input.brake, dashing = state.dashing, bouncing = state.bounceLeft > 0;
        this.counterLock = Math.max(0, this.counterLock - dt);
        if (turnSign && this.dir && turnSign !== this.dir && !bouncing && !dashing) {
            const arcDegrees = this.arc * DEGREES_PER_RADIAN;
            const arcDuration = this.arcTime;
            const continuous = this.idle <= .12;
            const validCounter = continuous && !braking && arcDegrees >= 5 && arcDegrees <= 40 && arcDuration >= .024 && arcDuration <= .53 && this.counterLock <= 0;
            if (validCounter) {
                this.counterT = .82;
                this.counterDir = turnSign;
                this.counterArc = 0;
                this.counterLock = .93;
                this.phase = turnSign < 0 ? tr("317") : tr("318");
            } else {
                this.counterT = 0;
            }
            this.dir = turnSign;
            this.arc = 0;
            this.arcTime = 0;
            this.idle = 0;
        }
        if (turnSign && !this.dir) {
            this.dir = turnSign;
            this.arc = 0;
            this.arcTime = 0;
            this.idle = 0;
        }
        if (turnSign) {
            this.idle = 0;
        } else {
            this.idle += dt;
            if (this.idle > .12) {

                this.dir = 0;
                this.arc = 0;
                this.arcTime = 0;
            }
        }
        if (this.counterT > 0 && (turnSign !== this.counterDir || braking || dashing || bouncing)) {
            this.counterT = 0;
        }
        let counterSteering = this.counterT > 0 && turnSign === this.counterDir;
        this.counterBonus = counterSteering ? config.veloCounterTurn : 1;
        // Speed follows the present steering demand, never the accumulated turn arc.
        const pickupBonus = !state.dashing && !bouncing && !braking ? (state.pickupBonus ?? 0) : 0;
        const cruise = (this.cap(config, state.abilitySpeed) + pickupBonus) * state.speedMult;
        const demand = input.targetAngle === null ? Math.abs(clamp(input.turnAxis, -1, 1)) * Math.PI : Math.abs(wrapAngle(input.targetAngle - state.heading));
        const sharpness = clamp((demand - 15 * RADIANS_PER_DEGREE) / (135 * RADIANS_PER_DEGREE), 0, 1);
        this.bank = sharpness * sharpness * (3 - 2 * sharpness);
        const loss = clamp(config.turnSpeedLoss, 0, .95);
        const floor = Math.min(cruise, config.veloMinSpeed);
        const target = state.dashing ? cruise * config.dashSpeedMult : Math.max(floor, cruise * (1 - loss * this.bank)) * (braking ? config.brakeSpeedMult : 1);
        const speed = Math.max(0, state.speed);
        // Independent response to braking/acceleration; no lingering negative acceleration.
        const response = target >= speed ? Math.max(.035, config.speedResponseTime) : .065;
        const rate = (target >= speed ? config.speedAcceleration : config.speedDeceleration) * Math.max(1, cruise / 63);
        const change = clamp((target - speed) * (1 - Math.exp(-dt / response)), -rate * dt, rate * dt);
        // Dash is a velocity override, not an acceleration ramp. Ordinary steering keeps its response curve.
        const pickupKick = state.pickupImpulse && pickupBonus > 0 && target > speed;
        const next = bouncing && !braking ? Math.max(speed, state.dashing ? target : 0) : state.dashing || pickupKick ? target : Math.max(0, speed + change);
        this.longAcc = (next - speed) / Math.max(dt, 1e-6);
        const turnCap = config.turnRateDeg * RADIANS_PER_DEGREE * (counterSteering ? config.veloCounterTurn : 1);
        // At running speed the minimum turn radius is larger. Braking unlocks tight turns.
        const ratio = clamp(next / Math.max(cruise, 1e-6), 0, 1.5);
        const radius = state.minRadius * (counterSteering ? config.veloCounterRadius : 1) * (1 + 1.5 * ratio * ratio);
        const maxTurn = Math.min(turnCap, next / Math.max(1e-6, radius)) * state.turnMult * dt;
        const steering = bouncing && !braking ? clamp(1 - state.bounceLeft / .18, 0, 1) : 1;
        const delta = (input.targetAngle === null ? clamp(input.turnAxis, -1, 1) * maxTurn : clamp(wrapAngle(input.targetAngle - state.heading), -maxTurn, maxTurn)) * steering;
        this.slRate = Math.abs(delta) / Math.max(dt, 1e-6);
        return { delta, speed: next, maxTurn };
    }
    end(dt, state, config) {
        let dashing = state.dashing, bouncing = state.bounceLeft > 0, speed = state.speed;
        let turnedAngle = Math.max(0, this.slRate * dt);
        this.realTurnRate = this.slRate * DEGREES_PER_RADIAN;
        if (bouncing || dashing) {

            this.dir = 0;
            this.arc = 0;
            this.arcTime = 0;
            this.idle = 0;
            this.counterT = 0;
            this.counterBonus = 1;
            if (bouncing) this.phase = tr("323");
            return speed;
        }
        if (this.dir && turnedAngle > 1e-5) {
            this.arc = Math.min(Math.PI * 1.5, this.arc + turnedAngle);
            this.arcTime += dt;
            if (this.counterT > 0 && this.counterBonus > 1) {
                this.counterArc += turnedAngle;
                if (this.counterArc >= 300 * RADIANS_PER_DEGREE) this.counterT = 0;
            } else if (this.counterT <= 0) {
                const arcDegrees = Math.round(this.arc * DEGREES_PER_RADIAN);
                this.phase = arcDegrees <= 30 ? tr("324", arcDegrees) : tr("325", arcDegrees);
            }
        }
        this.counterT = Math.max(0, this.counterT - dt);
        return speed;
    }
};
