import { EASE, clamp, lerp } from "./maths.js";

const MOST_STEPS = 8; // short steps that may finish in one frame

// Plays one trick at a time. A trick is a generator that hands back steps:
//   { to: { reach: 1, lids: 0.5 }, time: 0.3, ease: "out" }   ease numbers to new values
//   { wait: 0.5 }                                              do nothing for a while
//   { until: () => done, most: 4 }                             wait for something (at most `most`)
// The numbers live on a few objects (the hand's pose, the face, the body); each key goes to the
// first object that has it. Anything a trick does between steps happens the moment it's reached.
export class Player {
    #steps = null;
    #step = null;
    #time = 0;
    #from = {};
    pace = 1; // stretches every step: 1.5 is a slow machine
    least = null; // (to) => the shortest time a step to those numbers may take, or null
    #shortest = 0;

    constructor(...targets) {
        this.targets = targets;
    }

    get busy() {
        return this.#steps !== null;
    }

    play(trick) {
        this.#steps?.return();
        this.#steps = trick;
        this.#advance();
    }

    // Ends the trick now; its `finally` tidy-up still runs.
    stop() {
        const steps = this.#steps;
        this.#steps = null;
        this.#step = null;
        steps?.return();
    }

    update(seconds) {
        let left = seconds;
        for (let guard = 0; guard < MOST_STEPS && this.#step && left > 0; guard++) left = this.#run(left);
    }

    #owner(key) {
        return this.targets.find((t) => key in t);
    }

    #run(seconds) {
        const step = this.#step;
        this.#time += seconds;
        if (step.until) {
            if (step.until() || this.#time >= (step.most ?? Infinity)) this.#advance();
            return 0;
        }
        const length = Math.max(step.time ?? step.wait ?? 0, this.#shortest) * (step.exact ? 1 : this.pace);
        const done = length <= 0 || this.#time >= length;
        const amount = done ? 1 : EASE[step.ease ?? "inOut"](clamp(this.#time / length, 0, 1));
        if (step.to) {
            for (const key in step.to) {
                const owner = this.#owner(key);
                if (owner) owner[key] = lerp(this.#from[key], step.to[key], amount);
            }
        }
        if (!done) return 0;
        const spare = this.#time - length;
        this.#advance();
        return spare;
    }

    #advance() {
        this.#time = 0;
        const next = this.#steps?.next();
        if (!next || next.done) {
            this.#steps = null;
            this.#step = null;
            return;
        }
        this.#step = next.value ?? { wait: 0 };
        this.#from = {};
        for (const key in this.#step.to ?? {}) this.#from[key] = this.#owner(key)?.[key] ?? 0;
        this.#shortest = this.#step.to && !this.#step.exact && this.least ? this.least(this.#step.to) : 0;
    }
}
