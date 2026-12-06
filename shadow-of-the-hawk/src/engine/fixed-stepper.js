var FixedStepper = class {
    step;
    maxStepsPerFrame;
    acc = 0;
    constructor(stepSeconds, maxStepsPerFrame = 8) {
        this.step = stepSeconds;
        this.maxStepsPerFrame = maxStepsPerFrame;
    }
    advance(frameSeconds, simulateStep) {
        if (!Number.isFinite(frameSeconds) || frameSeconds <= 0) return;
        this.acc += Math.min(frameSeconds, .25);
        let steps = 0;
        while (this.acc >= this.step && steps < this.maxStepsPerFrame) {
            simulateStep(this.step);
            this.acc -= this.step;
            steps++;
        }
        // Discard backlog at the cap, matching the approved RC16 timing policy.
        if (steps === this.maxStepsPerFrame) this.acc = 0;
    }
};
