import { vec, add, sub, dot, unit } from "./vec.js";
import { basis, chain, translation, scaling, rotationX, rotationY, rotationZ, multiply, IDENTITY } from "./matrix.js";
import { fillTube } from "./meshes.js";
import { ARM_POINTS, ARM_SIDES } from "./shapes.js";
import { addHand } from "./hand-art.js";
import {
    CAP,
    capPoints,
    SIDES,
    LEVER,
    LID,
    FEET,
    middle,
    sidePoint,
    grip,
    rockerAngle,
    sliderOffset,
    topHeight,
} from "./machine.js";
import { COLOURS, coloursFor } from "./colour.js";

const LIGHT = unit(vec(-0.45, 0.85, 0.5)); // where the light comes from, for the shading
const SHADOW_FROM = unit(vec(-0.28, 1, -0.3)); // and for the flat shadows on the table
const PLATE_TALL = { toggle: 40, button: 34, slider: 52, rocker: 46 };
const PLATE_WIDE = { toggle: 26, button: 34, slider: 26, rocker: 30 };
const DOOR_SWING = 1.75; // radians each trapdoor half opens

// Squashes anything flat onto the table, along the shadow light.
function shadowMatrix(height) {
    const kx = SHADOW_FROM.x / SHADOW_FROM.y;
    const kz = SHADOW_FROM.z / SHADOW_FROM.y;
    return new Float32Array([1, 0, 0, 0, -kx, 0, -kz, 0, 0, 0, 1, 0, kx * height, height, kz * height, 1]);
}
const ON_TABLE = shadowMatrix(0.3);

// A side's frame: x across, y up and z out, with its origin at a spot on that side.
const frame = (machine, side, a, c, h = 0) => {
    const s = SIDES[side];
    return basis(s.right, s.up, s.out, sidePoint(machine, side, a, c, h));
};
const at = (p) => translation(p.x, p.y, p.z);

// Collects every part, and the flat shadows of the ones that cast them, then draws them.
class Painter {
    shadows = [];
    parts = [];

    constructor(renderer) {
        this.renderer = renderer;
    }

    add(shape, model, colour, shadow = true) {
        this.parts.push([shape, model, colour]);
        if (shadow) this.shadows.push([shape, model]);
    }

    paint() {
        const renderer = this.renderer;
        renderer.flat(true);
        for (const [shape, model] of this.shadows) renderer.draw(shape, multiply(ON_TABLE, model), COLOURS.shadow);
        renderer.flat(false);
        for (const [shape, model, colour] of this.parts) renderer.draw(shape, model, colour);
    }
}

function addSwitch(p, shapes, machine, s) {
    const on = (h = 0) => frame(machine, s.side, s.a, s.c, h);
    const lamp = chain(frame(machine, s.side, s.a, s.c + PLATE_TALL[s.kind] / 2 + 8, 0.5), scaling(5, 5, 3));
    p.add(shapes.ball, lamp, s.on ? COLOURS.lampOn : COLOURS.lampOff, false);
    p.add(shapes.plate(PLATE_WIDE[s.kind], PLATE_TALL[s.kind]), on(1), COLOURS.plate, false);
    if (s.kind === "toggle") {
        p.add(shapes.boss, chain(on(3), rotationX(Math.PI / 2)), COLOURS.slot, false);
        const t = (s.v * 2 - 1) * 0.55;
        p.add(shapes.lever, chain(on(5), rotationX(Math.PI / 2 - t), scaling(LEVER)), COLOURS.lever);
        p.add(shapes.ball, chain(at(grip(machine, s)), scaling(7.5)), COLOURS.knob);
    } else if (s.kind === "button") {
        p.add(shapes.button, chain(on(4 - 8 * (1 - s.v)), rotationX(Math.PI / 2)), COLOURS.knob, false);
    } else if (s.kind === "slider") {
        p.add(shapes.cube, chain(on(4.2), scaling(5, 34, 1)), COLOURS.slot, false);
        const knob = chain(on(6), translation(0, sliderOffset(s), 0));
        p.add(shapes.sliderKnob, knob, COLOURS.lever, false);
        p.add(shapes.cube, chain(knob, translation(0, 0, 4.2), scaling(14, 3, 1)), COLOURS.knob, false);
    } else {
        const body = chain(on(4), rotationX(rockerAngle(s)));
        p.add(shapes.rocker, body, s.v > 0.5 ? COLOURS.knob : COLOURS.rocker, false);
        p.add(
            shapes.cube,
            chain(body, translation(0, 9, 4.2), scaling(3, 10, 1.2)),
            s.v > 0.5 ? COLOURS.lever : COLOURS.knob,
            false,
        );
    }
}

// A trapdoor in two halves that swing up to the sides, so the arm comes straight out between.
function addLid(p, shapes, machine, lid, colours) {
    const swing = lid.open * DOOR_SWING;
    if (lid.open > 0.01) p.add(shapes.hole, frame(machine, "top", lid.a, lid.c, 0.4), COLOURS.slot, false);
    for (const way of [-1, 1]) {
        const hinge = frame(machine, "top", lid.a + (way * LID.width) / 2, lid.c, 1.2);
        const door = chain(hinge, rotationY(way * swing), translation((-way * LID.width) / 4, 0, 0));
        p.add(shapes.door, door, colours.lid, lid.open > 0.05);
        p.add(shapes.cube, chain(door, translation(way * 3, 0, 1.6), scaling(3, 12, 1.4)), colours.trim, false);
    }
}

function addFace(p, shapes, machine, look, blink) {
    const { up, across, size } = machine.spec.eyes;
    const f = machine.face;
    const s = SIDES.front;
    const open = blink ? 0.1 : Math.max(0.05, f.lids);
    const blush = Math.max(f.blush, machine.spec.extras.includes("blush") ? 0.35 : 0);
    for (const way of [-1, 1]) {
        const spot = sidePoint(machine, "front", way * across, up, 0);
        const to = unit(sub(look, spot));
        const ox = dot(to, s.right) * size * 0.42;
        const oy = dot(to, s.up) * size * 0.42;
        const eye = frame(machine, "front", way * across, up, 0);
        p.add(shapes.ball, chain(eye, scaling(size, size * open, 3.6)), COLOURS.eye, false);
        const pupil = size * 0.5 * f.pupils;
        const pupilModel = chain(
            eye,
            translation(ox, oy * open, 2.6),
            scaling(pupil, pupil * Math.min(1, open * 1.2), 2.6),
        );
        p.add(shapes.ball, pupilModel, COLOURS.ink, false);
        // brows: cross pulls the inner ends down, worry lifts them
        const tilt = (f.cross - f.worry) * 0.5;
        if (Math.abs(f.cross) + Math.abs(f.worry) > 0.12) {
            const lift = size * open + 5 - f.cross * 2 + f.worry * 2;
            const brow = chain(eye, translation(way * 1.5, lift, 1.5), rotationZ(-way * tilt), rotationZ(Math.PI / 2));
            p.add(
                shapes.brow,
                chain(brow, translation(0, -size * 0.75, 0), scaling(size * 1.5, size * 1.5, 8)),
                COLOURS.ink,
                false,
            );
        }
        if (blush > 0.05) {
            const cheek = chain(
                eye,
                translation(way * size * 0.5, -size * 1.25, 0.2),
                scaling(size * 0.7 * blush, size * 0.42 * blush, 1.2),
            );
            p.add(shapes.ball, cheek, COLOURS.blush, false);
        }
    }
}

// The machine's extra bits: ears, a tail, a nightcap, an antenna.
function addExtras(p, shapes, machine, colours) {
    const { width, depth } = machine.size;
    const top = topHeight(machine);
    const x = machine.jitter;
    for (const extra of machine.spec.extras) {
        if (extra === "ears") {
            for (const way of [-1, 1]) {
                const base = vec(x + way * (width / 2 - 34), top - 4, depth / 2 - 40);
                p.add(shapes.cone, chain(at(base), rotationZ(-way * 0.18), scaling(26, 44, 18)), colours.body);
                p.add(
                    shapes.cone,
                    chain(at(add(base, vec(0, 3, 6))), rotationZ(-way * 0.18), scaling(15, 30, 10)),
                    COLOURS.bean,
                    false,
                );
            }
        } else if (extra === "antenna") {
            const base = vec(x + width / 2 - 26, top, -depth / 2 + 26);
            const wobble = Math.sin(machine.time * 3) * 0.12 + machine.shake * Math.sin(machine.time * 40) * 0.4;
            p.add(shapes.lever, chain(at(base), rotationZ(wobble), scaling(2.4, 58, 2.4)), COLOURS.metal);
            p.add(shapes.ball, chain(at(base), rotationZ(wobble), translation(0, 58, 0), scaling(9)), COLOURS.knob);
        } else if (extra === "nightcap") {
            const { base, bend, tip } = capPoints(machine);
            const r = CAP.radius;
            const lower = chain(at(base), rotationX(-CAP.lean));
            p.add(shapes.cone, chain(lower, scaling(r, CAP.height, r)), COLOURS.cap);
            p.add(
                shapes.cone,
                chain(at(bend), rotationX(-CAP.flop), scaling(r * 0.42, CAP.droop, r * 0.42)),
                COLOURS.cap,
            );
            p.add(shapes.cuff, chain(lower, scaling((r + 3) / 10, 1.5, (r + 3) / 10)), "#ffffff");
            p.add(shapes.ball, chain(at(tip), scaling(10)), "#ffffff");
        } else if (extra === "tail") {
            const start = vec(x + width / 4, FEET + 40 + machine.lift, -depth / 2 + 4);
            const sway = Math.sin(machine.time * 2.2) * 30;
            const points = [];
            for (let i = 0; i < ARM_POINTS; i++) {
                const t = i / (ARM_POINTS - 1);
                points.push(add(start, vec(sway * t * t + 30 * t, Math.sin(t * Math.PI) * 50 + t * 70, -60 * t)));
            }
            fillTube(points, (t) => 9 - t * 3, ARM_SIDES, shapes.tail.positions, shapes.tail.normals);
            p.renderer.update(shapes.tail.shape, shapes.tail.positions, shapes.tail.normals);
            p.add(shapes.tail.shape, IDENTITY, colours.body);
        }
    }
}

export function drawScene(renderer, shapes, view, state) {
    const { machine, hands, look, blink } = state;
    const colours = coloursFor(machine.spec);
    renderer.begin(view.width, view.height, COLOURS.sky, view.matrix, LIGHT);
    renderer.draw(shapes.table, IDENTITY, COLOURS.table);
    const p = new Painter(renderer);
    const [width, height, depth] = machine.spec.size;
    const squash = scaling(machine.size.width / width, machine.size.height / height, machine.size.depth / depth);
    p.add(shapes.body(machine.spec), chain(at(middle(machine)), squash), colours.body);
    for (const [x, z] of machine.feet)
        p.add(shapes.foot, translation(x + machine.jitter, machine.lift, z), COLOURS.plate);
    for (const s of machine.switches) addSwitch(p, shapes, machine, s);
    for (const lid of machine.lids) addLid(p, shapes, machine, lid, colours);
    addFace(p, shapes, machine, look, blink);
    addExtras(p, shapes, machine, colours);
    hands.forEach((hand, i) => addHand(p, shapes, shapes.arms[i], hand, colours));
    p.paint();
}
