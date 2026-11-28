var Trail = class {
    xs = [];
    ys = [];
    seedStraight(x, y, heading, length, step) {
        this.xs.length = 0;
        this.ys.length = 0;
        let a = Math.cos(heading), o = Math.sin(heading);
        for (let n = Math.ceil(length / step) * step; n > 0; n -= step)
            {
                this.xs.push(x - a * n);
                this.ys.push(y - o * n);
            }
        this.xs.push(x);
        this.ys.push(y);
    }
    setPen(x, y, step) {
        let r = this.xs.length;
        r >= 2 && Math.hypot(x - this.xs[r - 2], y - this.ys[r - 2]) < step ? (this.xs[r - 1] = x, this.ys[r - 1] = y) : (this.xs.push(x), this.ys.push(y));
    }
    points() {
        return { xs: this.xs, ys: this.ys };
    }
    place(headX, headY, count, spacing, outX, outY, outHeading) {
        if (outX.length = count, outY.length = count, outHeading.length = count, this.xs.length === 0) {
            for (let r = 0; r < count; r++)
                {
                    outX[r] = headX;
                    outY[r] = headY;
                    outHeading[r] = 0;
                }
            return;
        }
        let s = this.xs.length - 1, c = headX, l = headY, u = this.xs[s], d = this.ys[s];
        for (let e = 0; e < count; e++) {
            let t = spacing;
            for (;;) {
                let n = u - c, r = d - l, f = Math.hypot(n, r);
                if (f >= t && f > 1e-9) {
                    c += n / f * t;
                    l += r / f * t;
                    outX[e] = c;
                    outY[e] = l;
                    outHeading[e] = Math.atan2(-r, -n);
                    break;
                }
                t -= f;
                c = u;
                l = d;
                s--;
                s < 0 && (this.extendBack(200), s += 200);
                u = this.xs[s];
                d = this.ys[s];
            }
        }
    }
    trimTo(length) {
        let t = 0;
        for (let n = this.xs.length - 1; n > 0; n--)
            if (t += Math.hypot(this.xs[n] - this.xs[n - 1], this.ys[n] - this.ys[n - 1]), t >= length) {
                n - 1 > 0 && (this.xs.splice(0, n - 1), this.ys.splice(0, n - 1));
                return;
            }
    }
    extendBack(count) {
        let t = this.xs[0] - (this.xs[1] ?? this.xs[0] + 1), n = this.ys[0] - (this.ys[1] ?? this.ys[0]), r = Math.hypot(t, n) || 1;
        t /= r;
        n /= r;
        let i = [], a = [];
        for (let r = count; r >= 1; r--)
            {
                i.push(this.xs[0] + t * r * 2);
                a.push(this.ys[0] + n * r * 2);
            }
        this.xs.unshift(...i);
        this.ys.unshift(...a);
    }
};
