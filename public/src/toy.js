import { BoxSound } from "./sound.js";
import { Mood } from "./mood.js";
import { Camera } from "./camera.js";
import { Renderer } from "./renderer.js";
import { Gestures } from "./gestures.js";
import { Hand } from "./hands.js";
import { Director } from "./director.js";
import { Speech } from "./speech.js";
import { Ask } from "./ask.js";
import { TricksCard } from "./tricks-card.js";
import { makeBar } from "./toy-bar.js";
import { MACHINES } from "./machines.js";
import { allTricks } from "./choose.js";
import { THINGS_TO_TRY } from "./things-to-try.js";
import { loadProgress, saveProgress } from "./saved.js";
import { vec, add, sub, scale, unit } from "./vec.js";
import { FACES, FEET, SIDES, makeMachine, middle, lidFor, grip, seen, settle } from "./machine.js";
import { makeShapes } from "./shapes.js";
import { drawScene } from "./scene.js";

const KEEP_CLEAR = { top: 64, bottom: 96 }; // screen pixels for the hint and the bar
const ROOM_ABOVE = 120; // world units over the machine kept in view for the hands
const ROOM_SIDE = 24; // world units either side kept in view for the hands and tail
const HAND_REACH = 30; // pixels round a hand that count as poking it
const SWITCH_REACH = 26; // world units round a switch that count as pressing it
const DROP = 260; // how high a new machine falls in from
const SAVE_EVERY = 2; // seconds between saves while something changed

// The whole toy: a machine on a table, its hands, the camera, the bar and the cards.
export class SwitchToy {
    #blinkIn = 2;
    #blink = 0;
    #saveIn = 0;
    #falling = false;

    constructor(host, canvas) {
        this.canvas = canvas;
        this.renderer = new Renderer(canvas);
        this.shapes = makeShapes(this.renderer);
        this.camera = new Camera(vec(), { low: vec(-1, 0, -1), high: vec(1, 1, 1) });
        this.sound = new BoxSound();
        this.speech = new Speech(host);
        this.tricks = new Map([...allTricks(), ...THINGS_TO_TRY].map((t) => [t.id, t]));
        this.known = new Set(this.tricks.keys());
        this.progress = loadProgress(globalThis.localStorage, this.known);
        this.ask = new Ask(host);
        this.card = new TricksCard(this.ask.layer, this);
        this.bar = makeBar(this, host);
        this.sound.on = this.bar.get("sound") === true; // it starts making noise at the first tap
        this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        this.setMachine(this.bar.get("machine"), false);
        new Gestures(canvas, {
            press: (x, y) => this.#press(x, y),
            tap: (x, y) => this.#tap(x, y),
            grab: () => this.camera.hold(),
            turn: (dx, dy, seconds) => this.camera.drag(dx, dy, seconds),
            release: (still) => this.camera.release(still || this.reduced), // no flung spins with less motion
            zoom: (factor) => this.camera.zoomBy(factor),
            hover: (x, y) => this.#hover(x, y),
        });
    }

    get foundCount() {
        return this.progress.found.size;
    }

    // Swaps in a fresh machine. What you've found and how often you've flipped are kept.
    setMachine(key, drop = true) {
        const spec = MACHINES[key] ?? MACHINES.grump;
        for (const hand of this.hands ?? []) hand.player.stop();
        const machine = makeMachine(spec);
        this.machine = machine;
        this.hands = machine.lids.map(
            (lid, i) =>
                new Hand(
                    machine,
                    lid,
                    machine.switches.filter((s) => lidFor(machine, s) === i),
                ),
        );
        this.mood = new Mood(spec.temper, this.progress.friends.has(spec.key));
        this.director = new Director({
            machine,
            hands: this.hands,
            camera: this.camera,
            sound: this.sound,
            speech: this.speech,
            mood: this.mood,
            progress: this.progress,
            onFound: (id) => this.#found(id),
        });
        const [width, height, depth] = spec.size;
        this.camera.target = vec(0, (FEET + height + ROOM_ABOVE) / 2, 0);
        this.camera.box = {
            low: vec(-width / 2 - ROOM_SIDE, 0, -depth / 2),
            high: vec(width / 2 + ROOM_SIDE, FEET + height + ROOM_ABOVE, depth / 2),
        };
        this.speech.clear();
        if (drop && !this.reduced) {
            machine.lift = DROP;
            this.#falling = true;
        }
        this.#showCount();
    }

    resize(width, height) {
        this.camera.resize(width, height, KEEP_CLEAR.top, KEEP_CLEAR.bottom);
    }

    frame(seconds) {
        const machine = this.machine;
        if (this.reduced) machine.shake = 0; // hops stay, the rattle goes
        this.mood.update(seconds);
        this.camera.update(seconds);
        settle(machine, seconds);
        if (this.#falling && machine.lift === 0) {
            this.#falling = false;
            this.sound.thump(0.8);
            machine.shake = 0.4;
        }
        this.director.update(seconds);
        if (this.director.asleep) Object.assign(machine.face, FACES.asleep);
        this.#blinkIn -= seconds;
        this.#blink -= seconds;
        if (this.#blinkIn < 0) {
            this.#blink = 0.13;
            this.#blinkIn = 1.5 + Math.random() * 4;
        }
        const spot = this.camera.project(this.director.speechSpot());
        this.speech.update(seconds, spot && { x: spot.x, y: Math.max(KEEP_CLEAR.top + 40, spot.y) });
        if (this.#saveIn > 0 && (this.#saveIn -= seconds) <= 0) saveProgress(this.progress);
        drawScene(
            this.renderer,
            this.shapes,
            { width: this.canvas.width, height: this.canvas.height, matrix: this.camera.matrix },
            { machine, hands: this.hands, look: this.#lookAt(), blink: this.#blink > 0 && !this.director.asleep },
        );
    }

    // Where the eyes point: what a trick asks for, else a hand that's out, else you.
    #lookAt() {
        const looking = this.director.looking;
        const eye = this.camera.eye;
        if (looking === "away") {
            const away = unit(sub(middle(this.machine), eye));
            return add(middle(this.machine), add(scale(away, 400), vec(0, 120, 0)));
        }
        if (looking && looking !== "you") return grip(this.machine, looking);
        if (looking !== "you") {
            const tip = this.hands.find((h) => h.out)?.tip();
            if (tip) return tip;
        }
        return eye;
    }

    // Bar actions.
    allOn() {
        this.sound.wake();
        this.director.allOn();
        this.#changed();
    }

    shake() {
        this.sound.wake();
        this.director.shake();
        this.#changed();
    }

    knock() {
        this.sound.wake();
        this.director.knock();
    }

    // Forgets every trick found and every flip, after asking.
    askToForget() {
        this.ask.show("Start over?", "This forgets every trick you've found and every flip.", {
            yesLabel: "Start over",
            noLabel: "Keep them",
            yes: () => {
                this.progress.found.clear();
                this.progress.friends.clear();
                this.progress.flips = {};
                saveProgress(this.progress);
                this.setMachine(this.machine.spec.key);
            },
        });
    }

    #found(id) {
        const trick = this.tricks.get(id);
        if (trick && this.progress.found.size > 1) this.bar.toast(`New trick: ${trick.name}`);
        this.#showCount();
        this.#changed();
    }

    #changed() {
        if (this.#saveIn <= 0) this.#saveIn = SAVE_EVERY;
    }

    #showCount() {
        this.bar.set("found", `${this.progress.found.size} / ${this.known.size}`);
    }

    // A press goes to a hand first (a poke), then a switch. Anything else turns the camera.
    #press(x, y) {
        this.sound.wake();
        const hand = this.#handAt(x, y);
        if (hand && this.director.poke(hand)) {
            this.#blink = 0.2;
            this.#changed();
            return true;
        }
        const s = this.#switchAt(x, y);
        if (!s) return false;
        this.director.flip(s);
        this.#changed();
        return true;
    }

    // A tap on the machine is a knock.
    #tap(x, y) {
        if (!this.#hitsBody(x, y)) return;
        this.director.knock();
        this.#blink = 0.25;
    }

    // A mouse over something you can press shows a pointing cursor.
    #hover(x, y) {
        const over = x !== null && (this.#handAt(x, y) || this.#switchAt(x, y));
        this.canvas.classList.toggle("over", Boolean(over));
    }

    #handAt(x, y) {
        for (const hand of this.hands) {
            const tip = hand.tip();
            const p = tip && this.camera.project(tip);
            if (p && Math.hypot(p.x - x, p.y - y) < HAND_REACH) return hand;
        }
        return null;
    }

    #switchAt(x, y) {
        let best = null;
        let nearest = Infinity;
        for (const s of this.machine.switches) {
            if (!seen(this.machine, s.side, this.camera.eye)) continue;
            const spot = grip(this.machine, s);
            const p = this.camera.project(spot);
            const edge = this.camera.project(add(spot, scale(SIDES[s.side].right, SWITCH_REACH)));
            if (!p || !edge) continue;
            const reach = Math.max(18, Math.hypot(edge.x - p.x, edge.y - p.y));
            const d = Math.hypot(p.x - x, p.y - y);
            if (d < reach && d < nearest) {
                nearest = d;
                best = s;
            }
        }
        return best;
    }

    // Whether the line under the finger meets the machine's box.
    #hitsBody(x, y) {
        const { from, along } = this.camera.ray(x, y);
        const c = middle(this.machine);
        const { width, height, depth } = this.machine.size;
        const half = [width / 2, height / 2 + FEET / 2, depth / 2];
        let near = -Infinity;
        let far = Infinity;
        for (const [i, key] of ["x", "y", "z"].entries()) {
            const lo = c[key] - half[i] - from[key];
            const hi = c[key] + half[i] - from[key];
            if (Math.abs(along[key]) < 1e-9) {
                if (lo > 0 || hi < 0) return false;
                continue;
            }
            const a = lo / along[key];
            const b = hi / along[key];
            near = Math.max(near, Math.min(a, b));
            far = Math.min(far, Math.max(a, b));
        }
        return near <= far && far > 0;
    }
}
