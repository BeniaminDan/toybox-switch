import { test } from "node:test";
import assert from "node:assert/strict";
import { MACHINES } from "../public/src/machines.js";
import { makeMachine, middle, topHeight, lidFor, touch, capPoints, CAP, LID } from "../public/src/machine.js";
import { add, sub, scale, dot, length } from "../public/src/vec.js";
import { armPath, FINGER } from "../public/src/route.js";

const ARM = 6.6; // the arm's radius
const GLOVE_ROOM = FINGER + 20; // the glove's own end of the path, checked separately

// How far a point is outside the body (negative inside).
function outside(machine, p) {
    const c = middle(machine);
    const q = [
        Math.abs(p.x - c.x) - machine.size.width / 2,
        Math.abs(p.y - c.y) - machine.size.height / 2,
        Math.abs(p.z - c.z) - machine.size.depth / 2,
    ];
    return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0);
}

for (const [name, spec] of Object.entries(MACHINES)) {
    test(`${name}: arms never pass through the body`, () => {
        const machine = makeMachine(spec);
        for (const on of [0, 1]) {
            for (const s of machine.switches) {
                s.v = on;
                const lid = machine.lids[lidFor(machine, s)];
                const path = armPath(machine, lid, touch(machine, s));
                path.points.forEach((p, i) => {
                    const inHole =
                        Math.abs(p.x - lid.a) < LID.width / 2 &&
                        Math.abs(p.z + lid.c) < LID.height / 2 &&
                        p.y < topHeight(machine) + 12;
                    if (inHole || path.total - path.along[i] < GLOVE_ROOM) return;
                    const gap = outside(machine, p);
                    assert.ok(
                        gap > ARM + 2,
                        `${s.side} ${s.kind} at ${s.a},${s.c}: arm point ${i} only ${gap.toFixed(1)} from the body`,
                    );
                });
            }
        }
    });
}

// Distance from a point to the segment a-b, and how far along it the nearest point is.
function toSegment(p, a, b) {
    const ab = sub(b, a);
    const t = Math.min(1, Math.max(0, dot(sub(p, a), ab) / dot(ab, ab)));
    return { gap: length(sub(p, add(a, scale(ab, t)))), t };
}

for (const [name, spec] of Object.entries(MACHINES).filter(([, spec]) => spec.extras.includes("nightcap"))) {
    test(`${name}: arms never pass through the nightcap`, () => {
        const machine = makeMachine(spec);
        const { base, bend, tip } = capPoints(machine);
        for (const s of machine.switches) {
            for (const on of [0, 1]) {
                s.v = on;
                const lid = machine.lids[lidFor(machine, s)];
                const path = armPath(machine, lid, touch(machine, s));
                for (const p of path.points) {
                    const lower = toSegment(p, base, bend);
                    const upper = toSegment(p, bend, tip);
                    const room = Math.min(
                        lower.gap - CAP.radius * (1 - CAP.bend * lower.t),
                        upper.gap - CAP.radius * 0.42 * (1 - upper.t) - 10,
                    );
                    assert.ok(
                        room > ARM + 4,
                        `${s.side} ${s.kind} at ${s.a},${s.c}: arm ${room.toFixed(1)} from the cap`,
                    );
                }
            }
        }
    });
}
