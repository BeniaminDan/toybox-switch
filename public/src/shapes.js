import { lathe, sphere, capsule, puck, roundedBox, tubeSize } from "./meshes.js";
import { LEVER, LID, FEET, ROUND } from "./machine.js";

const TABLE_RADIUS = 340;
export const ARM_POINTS = 26; // points along each arm tube
export const ARM_SIDES = 10;

// Every shape, sent to the graphics card once. Bodies and plates are made per size, on demand.
export function makeShapes(renderer) {
    const make = (geometry) => renderer.shape(geometry);
    const cache = new Map();
    const sized = (key, build) => {
        if (!cache.has(key)) cache.set(key, make(build()));
        return cache.get(key);
    };
    const tube = () => {
        const size = tubeSize(ARM_POINTS, ARM_SIDES);
        const positions = new Float32Array(size.corners * 3);
        const normals = new Float32Array(size.corners * 3);
        return { shape: renderer.shape({ positions, normals, indices: size.indices }, true), positions, normals };
    };
    const tableEdge = [
        [0, -18],
        [TABLE_RADIUS - 10, -18],
        [TABLE_RADIUS, -8],
        [TABLE_RADIUS, -4],
        [TABLE_RADIUS - 4, 0],
        [TABLE_RADIUS - 4, 0],
        [0, 0],
    ];
    const coneEdge = [
        [0, 0],
        [1, 0],
        [1, 0],
        [0.08, 0.92],
        [0, 1],
    ];
    return {
        table: make(lathe(tableEdge, 72)),
        foot: make(puck(15, FEET + 6, 4)),
        ball: make(sphere()),
        lever: make(capsule(3.4 / LEVER)),
        finger: make(capsule(0.27)),
        brow: make(capsule(0.16)),
        boss: make(puck(7, 5, 2)),
        button: make(puck(10, 10, 2.5)),
        cuff: make(puck(10, 7, 3)),
        cone: make(lathe(coneEdge, 20)),
        sliderKnob: make(roundedBox(22, 12, 8, 2)),
        rocker: make(roundedBox(22, 36, 8, 2.5)),
        cube: make(roundedBox(1, 1, 1, 0.12, 1)),
        door: make(roundedBox(LID.width / 2 - 1, LID.height, 3, 1.5)),
        hole: make(roundedBox(LID.width - 2, LID.height - 2, 1, 0.5)),
        arms: [tube(), tube()],
        tail: tube(),
        body: (spec) => sized(`body ${spec.key}`, () => roundedBox(...spec.size, ROUND, 2)),
        plate: (w, h) => sized(`plate ${w} ${h}`, () => roundedBox(w, h, 6, 2.5)),
    };
}
