import { test } from "node:test";
import assert from "node:assert/strict";
import { loadProgress, saveProgress } from "../public/src/saved.js";

const memory = (value) => {
    const store = new Map(value === undefined ? [] : [["switch:progress", value]]);
    return { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), store };
};

test("progress comes back as it was saved", () => {
    const storage = memory();
    saveProgress({ found: new Set(["plain", "peek"]), flips: { grump: 12 }, friends: new Set(["cat"]) }, storage);
    const back = loadProgress(storage);
    assert.deepEqual([...back.found], ["plain", "peek"]);
    assert.deepEqual(back.flips, { grump: 12 });
    assert.deepEqual([...back.friends], ["cat"]);
});

test("junk in storage loads as a fresh start", () => {
    for (const junk of ["{", "42", "null", '"x"', "[]", '{"found":"plain","flips":[1],"friends":{}}']) {
        const back = loadProgress(memory(junk));
        assert.equal(back.found.size, 0, junk);
        assert.deepEqual(back.flips, {}, junk);
    }
});

test("unknown tricks and odd counts are dropped", () => {
    const raw = JSON.stringify({ found: ["plain", "nope", 3], flips: { grump: -1, cat: 2.5, shy: 4 } });
    const back = loadProgress(memory(raw), new Set(["plain"]));
    assert.deepEqual([...back.found], ["plain"]);
    assert.deepEqual(back.flips, { shy: 4 });
});

test("a storage that refuses doesn't break anything", () => {
    const broken = {
        getItem() {
            throw new Error("denied");
        },
        setItem() {
            throw new Error("denied");
        },
    };
    assert.equal(loadProgress(broken).found.size, 0);
    assert.doesNotThrow(() => saveProgress({ found: new Set(), flips: {}, friends: new Set() }, broken));
});
