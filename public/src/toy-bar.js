import { createToybar, registerControl } from "../vendor/toybar/index.js";
import { menuHeading } from "./menu-heading.js";
import { viewPicker } from "./view-picker.js";
import { VIEWS } from "./camera.js";
import { MACHINES, MACHINE_NAMES } from "./machines.js";

registerControl("heading", menuHeading);
registerControl("views", viewPicker);

const HELP = [
    "Flip any switch on. The machine will turn it off again, one way or another.",
    "Drag to walk round it, pinch or scroll to get closer. Camera has five set views (keys 1 to 5).",
    "Tap the machine to knock, tap a hand to poke it. All on and Shake stir things up.",
    "Each machine has its own tricks. Tricks lists what you've found, with hints for the rest.",
];

// The toolbar: which machine, the camera views, the actions and the tricks found.
export function makeBar(toy, host) {
    const bar = createToybar(host, {
        name: "Switch",
        hint: "Flip a **switch**, drag to look round",
        help: HELP,
        backdrop: toy.canvas,
        remember: true,
        readAddress: true,
        soundOn: true,
        tone: "light",
        system: ["home", "sound", "help", "fullscreen", "share"],
        items: [
            {
                type: "menu",
                label: "Machine",
                items: [
                    { type: "heading", label: "Machine" },
                    {
                        type: "choice",
                        id: "machine",
                        value: "grump",
                        // letter keys, so the number keys are left for the camera
                        options: MACHINE_NAMES.map((value) => ({
                            value,
                            label: MACHINES[value].label,
                            key: MACHINES[value].letter,
                        })),
                    },
                ],
            },
            {
                type: "menu",
                label: "Camera",
                items: [
                    { type: "heading", label: "Camera" },
                    {
                        type: "views",
                        views: VIEWS,
                        camera: toy.camera,
                        machine: () => toy.machine.spec,
                        go: (id) => toy.camera.look(id),
                    },
                ],
            },
            { type: "sep" },
            { type: "action", id: "all", label: "All on", key: "a" },
            { type: "action", id: "shake", label: "Shake", key: "s" },
            { type: "action", id: "knock", label: "Knock", key: "k" },
            { type: "sep" },
            { type: "action", id: "tricks", label: "Tricks", key: "t" },
            { type: "readout", id: "found", value: "", variant: "tag", remember: false },
        ],
    });
    bar.on("machine", (key) => toy.setMachine(key));
    // Number keys 1 to 5 jump to the camera views.
    const ids = Object.keys(VIEWS);
    addEventListener("keydown", (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.("input, textarea")) return;
        const id = ids[Number(event.key) - 1];
        if (id) toy.camera.look(id);
    });
    bar.on("all", () => toy.allOn());
    bar.on("shake", () => toy.shake());
    bar.on("knock", () => toy.knock());
    bar.on("tricks", () => toy.card.show());
    bar.on("sound", (on) => toy.sound.set(on));
    return bar;
}
