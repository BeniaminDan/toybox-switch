import { FACES, hop, lidPoint, seen, touch, topHeight } from "./machine.js";
import { RISE } from "./route.js";
import { vec, add, sub, scale, unit } from "./vec.js";
import { pick } from "./random.js";

const MOST_SWEEP = 6; // switches one hand turns off in a row before going back in

// The building blocks every trick is made of: open the lid, climb out, reach for a switch,
// press it, go back in. Each is a generator of steps for the Player, so tricks can string them
// together with `yield*` and add their own steps in between.
export class Moves {
    constructor(world, hand, target) {
        this.world = world;
        this.hand = hand;
        this.s = target;
        this.machine = world.machine;
        this.spec = world.machine.spec;
        this.sound = world.sound;
        this.random = world.random;
    }

    // A line of the given kind ("thanks", "again"...), never the same one twice in a row.
    line(kind) {
        const lines = this.spec.lines[kind] ?? [kind];
        const last = this.world.said[kind];
        const line = pick(lines.length > 1 ? lines.filter((l) => l !== last) : lines, this.random);
        this.world.said[kind] = line;
        return line;
    }

    // Says a line: a kind of line from the machine's own words, or exact words.
    say(kindOrWords, seconds) {
        const words = this.spec.lines[kindOrWords] ? this.line(kindOrWords) : kindOrWords;
        this.world.speech.say(words, seconds);
        this.sound.speak(words, this.spec.voice);
        return words;
    }

    // Whether you can see a switch from where the camera is.
    watched(s = this.s) {
        return seen(this.machine, s.side, this.world.camera.eye);
    }

    chance(p) {
        return this.random() < p;
    }

    *face(name, time = 0.15) {
        yield { to: { ...FACES[name] }, time, ease: "out" };
    }

    *wait(seconds) {
        yield { wait: seconds };
    }

    *until(done, most) {
        yield { until: done, most };
    }

    *open(time = 0.3, amount = 1) {
        this.sound.lid();
        yield { to: { door: amount }, time, ease: "back" };
    }

    *close(time = 0.22, strength = 0.6) {
        yield { to: { door: 0 }, time, ease: "in" };
        this.sound.thump(strength);
        hop(this.machine, strength * 0.35);
    }

    *slam(words = "slam") {
        yield { to: { door: 0 }, time: 0.07, ease: "in", exact: true };
        this.sound.thump(1.5);
        hop(this.machine, 0.9);
        this.machine.shake = 1;
        navigator.vibrate?.(25);
        if (words) this.say(words);
    }

    *rise(time = 0.4, shape = this.hand.shape) {
        this.hand.shape = shape;
        yield { to: { rise: 1 }, time, ease: "out" };
    }

    // Points the hand at a switch, pulling back to the top of its climb first if it's out.
    *aim(s) {
        if (this.hand.pose.reach > 0.04) yield { to: { reach: 0, hover: 0, wag: 0 }, time: 0.3, ease: "inOut" };
        this.hand.aimAt(s);
        this.world.look(s);
    }

    // Points the hand at somewhere in the air, given as () => { at, from }.
    *aimAir(goal) {
        if (this.hand.pose.reach > 0.04) yield { to: { reach: 0, hover: 0, wag: 0 }, time: 0.3, ease: "inOut" };
        this.hand.goal = goal;
        this.hand.target = null;
    }

    *reach(time = 0.8, amount = 1, ease = "inOut") {
        this.sound.whirr(time * this.hand.player.pace);
        yield { to: { reach: amount }, time, ease };
    }

    // Turns a switch off, if it's still on.
    flip(s = this.s) {
        if (!s.on) return false;
        s.on = false;
        this.sound.flip("box");
        this.world.turnedOff(s);
        return true;
    }

    // From hovering over the switch, in and press.
    *press(s = this.s, time = 0.14) {
        yield { to: { hover: 0, reach: 1 }, time, ease: "in" };
        this.flip(s);
    }

    // Any other switch of this hand's that's on gets turned off too, one after another.
    *sweep() {
        for (let i = 0; i < MOST_SWEEP; i++) {
            const next = this.hand.switches.find((s) => s.on && s.held <= 0);
            if (!next) return;
            yield* this.aim(next);
            yield* this.reach(0.55);
            this.flip(next);
            yield { wait: 0.1 };
        }
    }

    *back(time = 0.55) {
        yield { to: { reach: 0, hover: 0, wag: 0, spin: 0 }, time, ease: "inOut" };
    }

    *home(time = 0.35) {
        if (this.hand.pose.reach > 0.01) yield* this.back();
        yield { to: { rise: 0, wag: 0, spin: 0 }, time, ease: "in" };
        this.hand.goal = null;
        this.hand.target = null;
        this.world.look(null);
    }

    // The plain way: open, climb, reach, press, and back in. `times` slows or speeds each part.
    *job({ open = 0.3, rise = 0.4, reach = 0.8, back = 0.55, sweep = true } = {}) {
        yield* this.aim(this.s);
        if (this.hand.pose.door < 0.9) yield* this.open(open);
        if (this.hand.pose.rise < 0.99) yield* this.rise(rise, this.spec.hand === "paw" ? "paw" : "point");
        yield* this.reach(reach);
        this.flip();
        yield { wait: 0.12 };
        if (sweep) yield* this.sweep();
        yield* this.back(back);
    }

    *hop(strength = 0.6) {
        hop(this.machine, strength);
        this.sound.hop(strength);
        yield { wait: 0.05 };
    }

    // Somewhere in the air above the lid, the fingertip pointing at you.
    atYou(lift = 40, out = 34) {
        return () => {
            const above = add(lidPoint(this.machine, this.hand.lid), vec(0, RISE + lift, 0));
            const eye = this.world.camera.eye;
            const toYou = unit(vec(eye.x - above.x, 0, eye.z - above.z));
            const at = add(above, scale(toYou, out));
            return { at, from: unit(sub(above, at)) };
        };
    }

    // Hovering in the air over the top, near a spot (for drumming fingers and the like).
    onTop(across = 0, along = 0) {
        return () => {
            const lid = lidPoint(this.machine, this.hand.lid);
            const at = vec(lid.x + across, topHeight(this.machine) + 2, lid.z - along);
            return { at, from: vec(0, 1, 0) };
        };
    }

    // Straight at a switch, from where it's pressed.
    toward(s) {
        return () => touch(this.machine, s);
    }

    // A switch of this hand's that's off, on the same side and close by: for getting it wrong.
    neighbour() {
        const s = this.s;
        if (!s) return null;
        const near = this.hand.switches.filter((x) => x !== s && !x.on && x.side === s.side);
        near.sort((p, q) => Math.hypot(p.a - s.a, p.c - s.c) - Math.hypot(q.a - s.a, q.c - s.c));
        return near[0] ?? null;
    }
}
