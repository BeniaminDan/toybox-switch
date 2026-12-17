import { vec, add, scale, cross, unit, length, UP } from "./vec.js";
import { basis, chain, translation, scaling, rotationZ, IDENTITY } from "./matrix.js";
import { fillTube } from "./meshes.js";
import { pointAlong } from "./route.js";
import { COLOURS } from "./colour.js";
import { ARM_POINTS, ARM_SIDES } from "./shapes.js";

const ARM_WIDTH = 6.6;

// Turns a pair of directions round each other by `angle`.
function turn(a, b, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [add(scale(a, c), scale(b, s)), add(scale(b, c), scale(a, -s))];
}

// A hand at the end of its arm, in the shape the trick asks for.
export function addHand(p, shapes, arm, hand, colours) {
    const reached = hand.arm();
    if (!reached) return;
    const { path, reach } = reached;
    const points = [];
    for (let i = 0; i < ARM_POINTS; i++) points.push(pointAlong(path, (reach * i) / (ARM_POINTS - 1)).at);
    fillTube(points, ARM_WIDTH, ARM_SIDES, arm.positions, arm.normals);
    p.renderer.update(arm.shape, arm.positions, arm.normals);
    p.add(arm.shape, IDENTITY, colours.sleeve);

    const end = points.at(-1);
    let ahead = pointAlong(path, Math.max(0.5, reach)).ahead;
    let side = cross(ahead, UP);
    side = length(side) < 0.1 ? vec(1, 0, 0) : unit(side);
    let up = cross(side, ahead);
    // the trick's spin turns the hand round its arm; a wag swings it side to side
    [side, up] = turn(side, up, hand.pose.spin);
    [ahead, side] = turn(ahead, side, hand.pose.wag * Math.sin(hand.machine.time * 13));
    const kind = hand.machine.spec.hand;
    const size = kind === "small" ? 0.8 : kind === "mitten" ? 1.1 : 1;
    const palm = chain(basis(side, up, ahead, add(end, scale(ahead, 8 * size))), scaling(size));
    const along = chain(basis(side, ahead, up, add(end, scale(ahead, 10 * size))), scaling(size));
    const skin =
        kind === "paw"
            ? colours.paw
            : kind === "claw"
              ? COLOURS.metal
              : kind === "mitten"
                ? colours.mitten
                : COLOURS.glove;
    const cuff = chain(basis(side, ahead, cross(side, ahead), end), translation(0, -4, 0), scaling(size));
    p.add(shapes.cuff, cuff, kind === "claw" ? colours.sleeve : COLOURS.glove);

    if (kind === "claw") {
        p.add(shapes.ball, chain(palm, scaling(11, 9, 10)), COLOURS.metal);
        const pinch = hand.shape === "point" ? 0.18 : 0.45;
        for (const way of [-1, 1]) {
            p.add(
                shapes.finger,
                chain(along, rotationZ(way * pinch), translation(way * 4, 0, 0), scaling(4, 19, 4)),
                COLOURS.metal,
            );
        }
        return;
    }
    const shape = kind === "paw" ? "paw" : hand.shape;
    p.add(shapes.ball, chain(palm, scaling(13.5, shape === "open" ? 6 : 11.5, shape === "fist" ? 13 : 14)), skin);
    if (shape === "point") {
        p.add(shapes.finger, chain(along, scaling(kind === "mitten" ? 15 : 17)), skin);
        p.add(shapes.ball, chain(palm, translation(10.5, 1.5, 1), scaling(5.8)), skin);
    } else if (shape === "thumb") {
        p.add(shapes.finger, chain(palm, translation(0, 4, 0), scaling(14)), skin);
    } else if (shape === "open") {
        for (const [i, spread] of [-0.42, -0.14, 0.14, 0.42].entries()) {
            p.add(
                shapes.finger,
                chain(along, translation((i - 1.5) * 5, 4, 0), rotationZ(-spread), scaling(i % 3 === 0 ? 12 : 14)),
                skin,
            );
        }
        p.add(shapes.finger, chain(along, translation(9, -4, 0), rotationZ(-1.2), scaling(10)), skin);
    } else if (shape === "fist") {
        p.add(shapes.ball, chain(palm, translation(9, 3, 4), scaling(5.5)), skin);
    } else if (shape === "paw") {
        for (const i of [-1, 0, 1])
            p.add(shapes.ball, chain(palm, translation(i * 6, 3.5, 11), scaling(3.6, 3, 2.4)), COLOURS.bean, false);
        p.add(shapes.ball, chain(palm, translation(0, -2, 12.5), scaling(5.5, 4.5, 2)), COLOURS.bean, false);
    }
}
