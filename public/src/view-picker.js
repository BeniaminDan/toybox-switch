const STYLESHEET = new URL("../controls.css", import.meta.url);
const SVG = "http://www.w3.org/2000/svg";
const SIZE = { width: 208, height: 168 }; // pixels
const RING = { x: 78, y: 58 }; // half-sizes of the path the camera dot runs round
const BODY = 46; // half the length of the machine drawn in the middle, in pixels
const CLOSE = 0.12; // radians: a camera this near a set view counts as on it

// Where each view's button sits round the machine, as seen from above.
const SPOTS = {
    back: { x: 0, y: -1.28 },
    side: { x: 1.22, y: 0 },
    corner: { x: 0.92, y: 0.92 },
    front: { x: 0, y: 1.28 },
    top: { x: 0, y: 0 },
};

// The camera menu: the machine seen from above, a dot for where the camera is now, and a button
// on each side to jump there. `item.camera` is the toy's camera, `item.machine()` gives the machine's
// spec (size and colour) and `item.go(id)` moves the camera.
export function viewPicker(item) {
    const wrap = document.createElement("div");
    wrap.className = "views";
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = STYLESHEET;

    const map = document.createElementNS(SVG, "svg");
    map.setAttribute("viewBox", `${-SIZE.width / 2} ${-SIZE.height / 2} ${SIZE.width} ${SIZE.height}`);
    map.setAttribute("aria-hidden", "true");
    shape(map, "ellipse", { class: "views-ring", rx: RING.x, ry: RING.y });
    const body = shape(map, "rect", { class: "views-body", rx: 4 });
    const beam = shape(map, "line", { class: "views-beam" });
    const dot = shape(map, "circle", { class: "views-dot", r: 6 });

    const buttons = new Map();
    for (const [id, view] of Object.entries(item.views)) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "views-spot";
        button.textContent = view.label;
        button.title = `${view.label} view (${Object.keys(item.views).indexOf(id) + 1})`;
        const spot = SPOTS[id];
        button.style.left = `${SIZE.width / 2 + spot.x * RING.x}px`;
        button.style.top = `${SIZE.height / 2 + spot.y * RING.y}px`;
        button.addEventListener("click", () => item.go(id));
        buttons.set(id, button);
    }
    wrap.append(link, map, ...buttons.values());

    // Follows the camera while the menu is open.
    let frame = 0;
    function follow() {
        frame = 0;
        if (!wrap.isConnected || wrap.offsetParent === null) return;
        const { yaw, pitch } = item.camera;
        const spec = item.machine();
        const [width, , depth] = spec.size;
        body.style.fill = spec.colour;
        const long = Math.max(width, depth);
        body.setAttribute("width", (BODY * 2 * width) / long);
        body.setAttribute("height", (BODY * 2 * depth) / long);
        body.setAttribute("x", (-BODY * width) / long);
        body.setAttribute("y", (-BODY * depth) / long);
        const out = Math.cos(pitch) / Math.cos(0.12); // looking down pulls the dot in to the middle
        const x = Math.sin(yaw) * RING.x * Math.min(1, out);
        const y = Math.cos(yaw) * RING.y * Math.min(1, out);
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
        beam.setAttribute("x1", x);
        beam.setAttribute("y1", y);
        beam.setAttribute("x2", x * 0.55);
        beam.setAttribute("y2", y * 0.55);
        for (const [id, button] of buttons) button.classList.toggle("on", near(item.views[id], yaw, pitch));
        frame = requestAnimationFrame(follow);
    }
    // Only runs while it can be seen: an open menu or the phone sheet.
    new IntersectionObserver((seen) => {
        if (seen.some((entry) => entry.isIntersecting) && !frame) frame = requestAnimationFrame(follow);
    }).observe(wrap);
    return { el: wrap, show() {} };
}

function near(view, yaw, pitch) {
    if (view.pitch > 1.2) return pitch > 1.2;
    const turn = Math.abs(Math.atan2(Math.sin(yaw - view.yaw), Math.cos(yaw - view.yaw)));
    return turn < CLOSE && Math.abs(pitch - view.pitch) < CLOSE * 2;
}

function shape(parent, name, attributes) {
    const node = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.append(node);
    return node;
}
