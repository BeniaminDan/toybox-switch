import { test } from "node:test";
import assert from "node:assert/strict";
import { Mood } from "../public/src/mood.js";

test("flips wind a box up, quick ones more", () => {
    const slow = new Mood(0.1);
    slow.flip();
    slow.update(3);
    slow.flip();
    const quick = new Mood(0.1);
    quick.flip();
    quick.update(0.5);
    quick.flip();
    assert.ok(quick.level > slow.level);
});

test("leaving it alone calms it down, never below calm", () => {
    const mood = new Mood(0.5);
    mood.flip();
    mood.update(5);
    assert.ok(mood.level < 0.5);
    mood.update(1000);
    assert.equal(mood.level, 0);
});

test("friends never get very cross", () => {
    const mood = new Mood(0.3, true);
    for (let i = 0; i < 20; i++) mood.flip();
    assert.ok(mood.level <= 0.3);
});
