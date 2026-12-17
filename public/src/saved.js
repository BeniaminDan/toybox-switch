const KEY = "switch:progress";

// What's kept between visits: the tricks found, and how many times each box was flipped and
// whether you made friends. Anything odd in storage is ignored rather than trusted.
export function loadProgress(storage = globalThis.localStorage, known = new Set()) {
    const empty = { found: new Set(), flips: {}, friends: new Set() };
    try {
        const raw = JSON.parse(storage?.getItem(KEY) ?? "null");
        if (!raw || typeof raw !== "object") return empty;
        const ids = (list) =>
            Array.isArray(list) ? list.filter((id) => typeof id === "string" && (!known.size || known.has(id))) : [];
        const flips = {};
        const counts = raw.flips && typeof raw.flips === "object" && !Array.isArray(raw.flips) ? raw.flips : {};
        for (const [name, count] of Object.entries(counts)) {
            if (Number.isInteger(count) && count >= 0) flips[name] = Math.min(count, 1e6);
        }
        return { found: new Set(ids(raw.found)), flips, friends: new Set(ids(raw.friends)) };
    } catch {
        return empty;
    }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
    try {
        storage?.setItem(
            KEY,
            JSON.stringify({ found: [...progress.found], flips: progress.flips, friends: [...progress.friends] }),
        );
    } catch {
        // Private browsing can refuse; the toy still works, it just won't remember.
    }
}
