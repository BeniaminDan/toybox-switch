import { test } from "node:test";
import assert from "node:assert/strict";
import { Player } from "../public/src/player.js";

const run = (player, seconds, step = 1 / 60) => {
    for (let t = 0; t < seconds; t += step) player.update(step);
};

test("eases numbers on whichever target has them", () => {
    const pose = { reach: 0 };
    const face = { lids: 1 };
    const player = new Player(pose, face);
    player.play(
        (function* () {
            yield { to: { reach: 1, lids: 0.5 }, time: 0.5 };
        })(),
    );
    run(player, 0.6);
    assert.equal(pose.reach, 1);
    assert.equal(face.lids, 0.5);
    assert.equal(player.busy, false);
});

test("a long way takes at least as long as `least` says", () => {
    const pose = { reach: 0 };
    const player = new Player(pose);
    player.least = () => 2;
    player.play(
        (function* () {
            yield { to: { reach: 1 }, time: 0.5 };
        })(),
    );
    run(player, 1);
    assert.ok(pose.reach < 1 && player.busy);
    run(player, 1.1);
    assert.equal(pose.reach, 1);
});

test("waits until something happens, or gives up", () => {
    const player = new Player({});
    let done = false;
    let after = false;
    player.play(
        (function* () {
            yield { until: () => done, most: 3 };
            after = true;
        })(),
    );
    run(player, 1);
    assert.equal(after, false);
    done = true;
    run(player, 0.1);
    assert.equal(after, true);
});

test("stopping runs the trick's tidy-up", () => {
    const player = new Player({});
    let tidied = false;
    player.play(
        (function* () {
            try {
                yield { wait: 5 };
            } finally {
                tidied = true;
            }
        })(),
    );
    player.stop();
    assert.equal(tidied, true);
    assert.equal(player.busy, false);
});
