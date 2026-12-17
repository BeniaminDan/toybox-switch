// The palette, and the colours each machine gets from its own body colour.
export const COLOURS = {
    sky: "#f3e9d6",
    table: "#e8d9bb",
    shadow: "#dcc9a6",
    plate: "#3a3346",
    slot: "#211b29",
    lever: "#f6f2ea",
    knob: "#e4573d",
    rocker: "#efe9df",
    glove: "#fbf8f2",
    eye: "#ffffff",
    ink: "#2b2433",
    blush: "#ff8fa3",
    lampOn: "#ffd166",
    lampOff: "#4a4157",
    metal: "#c9d3da",
    bean: "#ff9fb0",
    cap: "#6c8ef5",
};

// Mixes two "#rrggbb" colours: `amount` 0 is all `from`, 1 is all `to`.
export function mixColour(from, to, amount) {
    const a = parseInt(from.slice(1), 16);
    const b = parseInt(to.slice(1), 16);
    let out = "#";
    for (const shift of [16, 8, 0]) {
        const x = (a >> shift) & 255;
        const y = (b >> shift) & 255;
        out += Math.round(x + (y - x) * amount)
            .toString(16)
            .padStart(2, "0");
    }
    return out;
}

// Colours that follow from the machine's own colour.
const colourCache = new Map();
export function coloursFor(spec) {
    if (!colourCache.has(spec.key)) {
        colourCache.set(spec.key, {
            body: spec.colour,
            lid: mixColour(spec.colour, "#ffffff", 0.18),
            trim: mixColour(spec.colour, COLOURS.ink, 0.35),
            sleeve: mixColour(spec.colour, COLOURS.ink, 0.45),
            paw: mixColour(spec.colour, "#ffffff", 0.35),
            mitten: mixColour(spec.colour, "#ffffff", 0.6),
        });
    }
    return colourCache.get(spec.key);
}
