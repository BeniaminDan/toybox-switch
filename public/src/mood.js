import { clamp } from "./maths.js";

const COOL = 0.022; // grumpiness lost per second of peace
const QUICK = 1.4; // seconds: a flip this soon after the last one counts extra
const QUICK_BOOST = 1.7;
const FRIENDLY = 0.3; // the most a box gets cross once you're friends

// How grumpy a box is, from 0 (calm) to 1 (furious). Every flip winds it up; leaving it alone
// calms it down. Once friends, it never gets very cross again.
export class Mood {
    level = 0;
    #since = Infinity;

    constructor(temper, friends = false) {
        this.temper = temper;
        this.friends = friends;
    }

    flip() {
        const quick = this.#since < QUICK;
        this.level = clamp(this.level + this.temper * (quick ? QUICK_BOOST : 1), 0, this.friends ? FRIENDLY : 1);
        this.#since = 0;
        return quick;
    }

    update(seconds) {
        this.#since += seconds;
        this.level = Math.max(0, this.level - COOL * seconds);
    }

    befriend() {
        this.friends = true;
        this.level = 0;
    }
}
