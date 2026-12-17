import { test } from "node:test";
import assert from "node:assert/strict";
import { MACHINES, MACHINE_NAMES } from "../public/src/machines.js";
import { TRICKS } from "../public/src/tricks.js";
import { THINGS_TO_TRY } from "../public/src/things-to-try.js";
import { OWN_TRICKS } from "../public/src/own-tricks.js";
import { makeMachine, sidePoint, middle, FACES } from "../public/src/machine.js";

test("every machine has its own key, and every key is a single letter", () => {
    const letters = MACHINE_NAMES.map((name) => MACHINES[name].letter);
    assert.equal(new Set(letters).size, letters.length);
    for (const letter of letters) assert.match(letter, /^[a-z]$/);
});

test("trick ids are all different", () => {
    const ids = [...TRICKS, ...OWN_TRICKS, ...THINGS_TO_TRY].map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
});

for (const name of MACHINE_NAMES) {
    const spec = MACHINES[name];

    test(`${name}: its own tricks exist and each has a name and a hint`, () => {
        for (const id of spec.own) {
            const trick = OWN_TRICKS.find((t) => t.id === id);
            assert.ok(trick, id);
            assert.ok(trick.name && trick.hint, id);
        }
    });

    test(`${name}: every switch sits on the body, clear of its edges`, () => {
        const machine = makeMachine(spec);
        const half = { x: machine.size.width / 2, y: machine.size.height / 2, z: machine.size.depth / 2 };
        for (const s of machine.switches) {
            const p = sidePoint(machine, s.side, s.a, s.c);
            const c = middle(machine);
            for (const key of ["x", "y", "z"]) {
                assert.ok(Math.abs(p[key] - c[key]) <= half[key] + 0.01, `${s.side} ${s.a},${s.c} is off the ${key}`);
            }
        }
    });

    test(`${name}: says something for every moment`, () => {
        for (const kind of ["thanks", "again", "no", "knock", "poked", "tempt", "wake", "win"]) {
            assert.ok(spec.lines[kind]?.length, kind);
        }
    });
}

test("every face has the same numbers", () => {
    const keys = Object.keys(FACES.calm).sort().join();
    for (const face of Object.values(FACES)) assert.equal(Object.keys(face).sort().join(), keys);
});
