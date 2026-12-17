import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseTrick, tricksFor } from "../public/src/choose.js";
import { MACHINES } from "../public/src/machines.js";
import { seeded } from "../public/src/random.js";

// A stand-in for the moves a trick gets, enough for the `when` checks.
const moves = (watched = true) => ({
    s: { kind: "toggle", held: 0 },
    watched: () => watched,
    neighbour: () => null,
    world: { onCount: () => 1, idleHand: () => null },
});

test("a machine only ever picks shared tricks and its own", () => {
    const allowed = new Set(tricksFor(MACHINES.cat).map((t) => t.id));
    const random = seeded(4);
    for (let i = 0; i < 300; i++) {
        const trick = chooseTrick({
            spec: MACHINES.cat,
            t: moves(),
            mood: random(),
            recent: [],
            found: new Set(),
            random,
        });
        assert.ok(allowed.has(trick.id), trick.id);
        assert.ok(!["swat", "ignore", "purr"].includes(trick.id) || MACHINES.cat.own.includes(trick.id));
    }
});

test("tricks that can't happen now are left out", () => {
    const random = seeded(9);
    for (let i = 0; i < 300; i++) {
        const trick = chooseTrick({
            spec: MACHINES.grump,
            t: moves(),
            mood: 0.5,
            recent: [],
            found: new Set(),
            random,
        });
        assert.notEqual(trick.id, "stomp"); // needs three switches on
        assert.notEqual(trick.id, "double"); // needs a free hand
        assert.notEqual(trick.id, "panic");
    }
});

test("the last few tricks rarely come straight back", () => {
    const random = seeded(2);
    let repeats = 0;
    for (let i = 0; i < 400; i++) {
        const trick = chooseTrick({
            spec: MACHINES.robot,
            t: moves(),
            mood: 0.3,
            recent: ["plain"],
            found: new Set(),
            random,
        });
        if (trick.id === "plain") repeats++;
    }
    assert.ok(repeats < 8, `${repeats} repeats`);
});
