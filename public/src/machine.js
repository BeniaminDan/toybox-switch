import { vec, add, scale, dot, sub, unit } from "./vec.js";

export const FEET = 12; // height of the feet the body stands on
export const ROUND = 5; // how rounded the body's edges are
export const LEVER = 24; // length of a toggle's lever
export const LID = { width: 64, height: 42 };
const TILT = 0.55; // radians a toggle leans each way
const ROCK = 0.2; // radians a rocker tips each way
const SLIDE = 13; // how far a slider's knob travels each way from the middle
const HOP_PULL = 900; // gravity on the machine's hops

// Each side: `out` points away from the body, `up` is up on that side, `right` to its right.
export const SIDES = {
    top: { out: vec(0, 1, 0), up: vec(0, 0, -1), right: vec(1, 0, 0) },
    front: { out: vec(0, 0, 1), up: vec(0, 1, 0), right: vec(1, 0, 0) },
    back: { out: vec(0, 0, -1), up: vec(0, 1, 0), right: vec(-1, 0, 0) },
    right: { out: vec(1, 0, 0), up: vec(0, 1, 0), right: vec(0, 0, -1) },
    left: { out: vec(-1, 0, 0), up: vec(0, 1, 0), right: vec(0, 0, 1) },
};

// The face: numbers the tricks ease between.
export const FACES = {
    calm: { lids: 1, pupils: 1, cross: 0, worry: 0, blush: 0 },
    happy: { lids: 0.75, pupils: 1, cross: 0, worry: 0.4, blush: 0.3 },
    focus: { lids: 0.7, pupils: 0.9, cross: 0.35, worry: 0, blush: 0 },
    annoyed: { lids: 0.6, pupils: 0.9, cross: 0.6, worry: 0, blush: 0 },
    angry: { lids: 0.75, pupils: 0.8, cross: 1, worry: 0, blush: 0 },
    shocked: { lids: 1.15, pupils: 0.6, cross: 0, worry: 0.8, blush: 0 },
    sleepy: { lids: 0.35, pupils: 1, cross: 0, worry: 0, blush: 0 },
    asleep: { lids: 0.05, pupils: 1, cross: 0, worry: 0, blush: 0 },
    shy: { lids: 0.8, pupils: 1, cross: 0, worry: 0.6, blush: 1 },
    smug: { lids: 0.5, pupils: 1, cross: 0.2, worry: 0.3, blush: 0 },
    sad: { lids: 0.7, pupils: 1.1, cross: 0, worry: 1, blush: 0 },
};

export function makeMachine(spec) {
    const [width, height, depth] = spec.size;
    return {
        spec,
        size: { width, height, depth },
        lift: 0,
        rise: 0,
        squash: 0,
        lean: 0,
        shake: 0,
        jitter: 0,
        time: 0,
        face: { ...FACES.calm },
        look: null, // a point the eyes stare at instead of the camera
        switches: spec.switches.map(([side, a, c, kind]) => ({ side, a, c, kind, on: false, v: 0, speed: 0, held: 0 })),
        lids: spec.lids.map(([a, c]) => ({ a, c, open: 0 })),
        feet: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * (width / 2 - 28), sz * (depth / 2 - 24)])),
    };
}

export const middle = (machine) => vec(machine.jitter, FEET + machine.size.height / 2 + machine.lift, 0);
const halfAlong = (machine, d) =>
    (Math.abs(d.x) * machine.size.width + Math.abs(d.y) * machine.size.height + Math.abs(d.z) * machine.size.depth) / 2;
export const topHeight = (machine) => FEET + machine.size.height + machine.lift;

// A point on a side: `a` across, `c` up and `h` out from its surface.
export function sidePoint(machine, side, a, c, h = 0) {
    const s = SIDES[side];
    const centre = add(middle(machine), scale(s.out, halfAlong(machine, s.out) + h));
    return add(add(centre, scale(s.right, a)), scale(s.up, c));
}

export const lidPoint = (machine, lid, h = 0) => sidePoint(machine, "top", lid.a, lid.c, h);

// Which lid looks after a switch: the nearest one.
export function lidFor(machine, s) {
    const p = sidePoint(machine, s.side, s.a, s.c);
    const away = (lid) => {
        const q = lidPoint(machine, lid);
        return Math.hypot(p.x - q.x, p.z - q.z);
    };
    let best = 0;
    machine.lids.forEach((lid, i) => {
        if (away(lid) < away(machine.lids[best])) best = i;
    });
    return best;
}

const toggleAngle = (s) => (s.v * 2 - 1) * TILT;
export const rockerAngle = (s) => (s.v * 2 - 1) * ROCK;
export const sliderOffset = (s) => (s.v * 2 - 1) * SLIDE;

// The middle of the part you press: a toggle's knob, a button's top, a slider's knob, the
// raised end of a rocker.
export function grip(machine, s) {
    const side = SIDES[s.side];
    if (s.kind === "toggle") {
        const t = toggleAngle(s);
        const along = add(scale(side.out, Math.cos(t)), scale(side.up, Math.sin(t)));
        return add(sidePoint(machine, s.side, s.a, s.c, 5), scale(along, LEVER));
    }
    if (s.kind === "button") return sidePoint(machine, s.side, s.a, s.c, 14 - 8 * (1 - s.v));
    if (s.kind === "slider") return sidePoint(machine, s.side, s.a, s.c + sliderOffset(s), 7);
    const t = rockerAngle(s);
    return sidePoint(
        machine,
        s.side,
        s.a,
        s.c + 9 * Math.cos(t) - 4 * Math.sin(t),
        4 + 9 * Math.sin(t) + 4 * Math.cos(t),
    );
}

// Where the fingertip touches to turn a switch off, and the way the finger comes in from: from
// above for a lever, slanting down onto a slider, straight in for a button or rocker.
export function touch(machine, s) {
    const side = SIDES[s.side];
    const at = grip(machine, s);
    if (s.kind === "toggle") return { at: add(at, scale(side.up, 7.5)), from: side.up };
    if (s.kind === "slider") return { at: add(at, scale(side.up, 6)), from: unit(add(side.up, scale(side.out, 1.2))) };
    return { at, from: side.out };
}

// Whether a side can be seen from `eye`.
export const seen = (machine, side, eye) =>
    dot(SIDES[side].out, sub(eye, middle(machine))) > halfAlong(machine, SIDES[side].out) + 4;

// Switches spring to where they're set, a little past it and back; the body hops and settles.
export function settle(machine, seconds) {
    for (const s of machine.switches) {
        s.speed += ((s.on ? 1 : 0) - s.v) * 900 * seconds - s.speed * 30 * seconds;
        s.v = Math.min(1.15, Math.max(-0.15, s.v + s.speed * seconds));
    }
    machine.rise -= HOP_PULL * seconds;
    machine.lift = Math.max(0, machine.lift + machine.rise * seconds);
    if (machine.lift === 0 && machine.rise < 0) machine.rise = 0;
    machine.shake = Math.max(0, machine.shake - seconds * 2.5);
    machine.time += seconds;
    machine.jitter = machine.shake * Math.sin(machine.time * 70) * 4;
    // a squash makes it shorter and fatter, and everything on it moves with it
    const [width, height, depth] = machine.spec.size;
    machine.size.height = height * (1 - machine.squash);
    machine.size.width = width * (1 + machine.squash * 0.4);
    machine.size.depth = depth * (1 + machine.squash * 0.4);
}

// Sleepy's nightcap sits on the back of the top, between the lids, and flops over the back edge,
// out of the hands' way. Here rather than in the drawing so a test can keep the arms clear of it.
export const CAP = { radius: 30, height: 70, lean: 0.55, flop: 2.2, droop: 50, bend: 0.6 };

export function capPoints(machine) {
    const base = sidePoint(machine, "top", 0, machine.size.depth / 2 - 56, -4);
    const bend = add(base, scale(vec(0, Math.cos(CAP.lean), -Math.sin(CAP.lean)), CAP.height * CAP.bend));
    const tip = add(bend, scale(vec(0, Math.cos(CAP.flop), -Math.sin(CAP.flop)), CAP.droop));
    return { base, bend, tip };
}

export function hop(machine, strength) {
    machine.rise = Math.min(machine.rise + 180 * strength, 320);
}
