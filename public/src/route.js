import { vec, add, sub, scale, unit, length, mix } from "./vec.js";
import { lidPoint, middle, topHeight } from "./machine.js";

export const RISE = 64; // how high the hand comes up out of the lid before it heads off
export const FINGER = 27; // from the wrist to the fingertip
const DEEP = 34; // where the arm starts, down inside the lid
const CLEAR = 36; // room kept round the body's edges
const APPROACH = 44; // the hand lines up this far back before moving in
const STEPS = 12; // curve points between two waypoints

// The arm's path from inside the lid to the wrist, for a goal { at, from }: the fingertip
// touches `at`, coming in along `from`. It goes straight up out of the lid first (so it never
// clips the trapdoors), then over the top, round the edge with room to spare, and in.
function waypoints(machine, lid, goal) {
    const base = lidPoint(machine, lid);
    const top = topHeight(machine);
    const wrist = add(goal.at, scale(goal.from, FINGER));
    const approach = add(wrist, scale(goal.from, APPROACH));
    const points = [add(base, vec(0, -DEEP, 0)), add(base, vec(0, RISE, 0))];
    const c = middle(machine);
    const hx = machine.size.width / 2;
    const hz = machine.size.depth / 2;
    // the spot on the top's outline nearest to where the hand is going
    const px = Math.max(c.x - hx, Math.min(c.x + hx, approach.x));
    const pz = Math.max(c.z - hz, Math.min(c.z + hz, approach.z));
    const outside = Math.hypot(approach.x - px, approach.z - pz);
    if (outside > 1 && approach.y < top + CLEAR) {
        const away = unit(vec(approach.x - px, 0, approach.z - pz));
        points.push(add(vec(px, top + CLEAR, pz), scale(away, CLEAR)));
        points.push(add(approach, scale(away, Math.max(0, CLEAR - outside))));
    } else {
        points.push(vec(approach.x, Math.max(approach.y, top + CLEAR * 0.6), approach.z));
    }
    points.push(wrist);
    return points;
}

// A smooth line through the waypoints, as points with the distance along it so far. `split` is
// where the climb out of the lid ends.
export function armPath(machine, lid, goal) {
    const way = waypoints(machine, lid, goal);
    const points = [];
    for (let i = 0; i < way.length - 1; i++) {
        const p0 = way[Math.max(0, i - 1)];
        const p1 = way[i];
        const p2 = way[i + 1];
        const p3 = way[Math.min(way.length - 1, i + 2)];
        const t1 = scale(sub(p2, p0), 0.5);
        const t2 = scale(sub(p3, p1), 0.5);
        // the climb is a straight line
        const steps = i === 0 ? 2 : STEPS;
        for (let k = 0; k < steps; k++) {
            const t = k / steps;
            if (i === 0) points.push(mix(p1, p2, t));
            else points.push(hermite(p1, p2, t1, t2, t));
        }
    }
    points.push(way.at(-1));
    let run = 0;
    const along = points.map((p, i) => (run += i ? length(sub(p, points[i - 1])) : 0));
    return { points, along, split: along[2], total: run };
}

function hermite(p1, p2, t1, t2, t) {
    const tt = t * t;
    const ttt = tt * t;
    const a = 2 * ttt - 3 * tt + 1;
    const b = ttt - 2 * tt + t;
    const c = -2 * ttt + 3 * tt;
    const d = ttt - tt;
    return add(add(scale(p1, a), scale(t1, b)), add(scale(p2, c), scale(t2, d)));
}

// The point `distance` along a path, and which way the path runs there.
export function pointAlong(path, distance) {
    const { points, along } = path;
    const d = Math.max(0, Math.min(path.total, distance));
    let i = 1;
    while (i < points.length - 1 && along[i] < d) i++;
    const span = along[i] - along[i - 1] || 1;
    const t = (d - along[i - 1]) / span;
    return {
        at: mix(points[i - 1], points[i], Math.max(0, Math.min(1, t))),
        ahead: unit(sub(points[i], points[i - 1])),
    };
}

// How far along the arm reaches: `rise` 0..1 climbs out of the lid, then `reach` 0..1 goes the
// rest of the way to the goal.
export const armLength = (path, rise, reach) => path.split * Math.min(1, rise) + (path.total - path.split) * reach;
