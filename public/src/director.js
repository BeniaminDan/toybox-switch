import { Moves } from "./moves.js";
import { chooseTrick } from "./choose.js";
import { TRICKS } from "./tricks.js";
import { reaction } from "./things-to-try.js";
import { FACES, hop, sidePoint } from "./machine.js";

const RECENT = 4; // tricks remembered so they don't repeat
const TEMPT_AFTER = 15; // seconds of nothing before it turns a switch on itself
const SLEEP_AFTER = 40; // seconds of nothing before it nods off (Sleepy sooner)
const SLEEPY_SLEEP_AFTER = 16;
const WAKE_AFTER_FLIPS = 4; // flips it sleeps through before waking anyway
const TEMPT_WAIT = 3; // seconds a switch it turned on itself is left alone
const PANIC_AT = 5; // switches on at once that make it panic
const MOOD_PACE = 0.3; // how much quicker a cross machine moves
const BEATS = [
    { at: 10, words: "That's ten." },
    { at: 25, words: "Twenty-five?! Really?" },
    { at: 50, words: "FIFTY!" },
    { at: 100, words: "win" },
];

// Decides what the machine does: which hand goes for which switch with which trick, and what
// happens when you knock, poke, wait or keep going. Tricks reach it as `t.world`.
export class Director {
    said = {};
    #recent = [];
    #quiet = 0; // seconds since you last did anything
    #asleep = false;
    #sleptThrough = 0;
    #waiting = new Map(); // switch -> seconds the hands leave it alone
    #highFive = new Map(); // hand -> waiting (false) or done (true)
    #looking = null;
    #tempted = false;

    constructor({ machine, hands, camera, sound, speech, mood, progress, onFound, random = Math.random }) {
        Object.assign(this, { machine, hands, camera, sound, speech, mood, progress, onFound, random });
    }

    get asleep() {
        return this.#asleep;
    }

    update(seconds) {
        const pace = this.machine.spec.pace * (1 - this.mood.level * MOOD_PACE);
        for (const [s, left] of this.#waiting) {
            if (left - seconds <= 0 || !s.on) this.#waiting.delete(s);
            else this.#waiting.set(s, left - seconds);
        }
        this.#quiet += seconds;
        if (!this.#asleep) {
            for (const hand of this.hands) if (!hand.busy) this.#startFor(hand);
            this.#idleThings();
        }
        for (const hand of this.hands) {
            hand.player.pace = pace;
            hand.update(seconds);
        }
    }

    // ---- what you do ----

    // You flipped a switch. Returns false if it wouldn't move.
    flip(s) {
        this.#stir();
        if (s.held > 0) {
            this.sound.stuck();
            return false;
        }
        s.on = !s.on;
        this.sound.flip("you");
        navigator.vibrate?.(8);
        if (!s.on) return true;
        this.mood.flip();
        const key = this.machine.spec.key;
        this.progress.flips[key] = (this.progress.flips[key] ?? 0) + 1;
        if (this.#asleep && ++this.#sleptThrough >= WAKE_AFTER_FLIPS) this.wake();
        this.#beat(this.progress.flips[key]);
        if (this.onCount() >= PANIC_AT) this.#panic();
        return true;
    }

    knock() {
        this.#stir();
        this.sound.knock();
        hop(this.machine, 0.35);
        if (this.#asleep) return this.wake();
        const hand = this.hands.find((h) => !h.busy);
        if (!hand) return;
        this.#play(hand, null, reaction("knock"));
    }

    // A tap on a hand: a high five if it asked for one, otherwise a poke that sends it home.
    poke(hand) {
        this.#stir();
        if (this.#highFive.get(hand) === false) {
            this.#highFive.set(hand, true);
            return true;
        }
        if (!hand.out) return false;
        this.mood.flip();
        this.sound.pop();
        this.#play(hand, null, reaction("poked"));
        return true;
    }

    allOn() {
        this.#stir();
        for (const s of this.machine.switches) s.on = true;
        this.sound.flip("you");
        if (this.#asleep) this.wake();
        this.#panic();
    }

    shake() {
        this.#stir();
        this.machine.shake = 1;
        hop(this.machine, 0.8);
        this.sound.thump(1);
        // a good shake rattles a few switches on
        for (const s of this.machine.switches) if (!s.on && this.random() < 0.35) s.on = true;
        if (this.#asleep) this.wake();
        else this.speech.say(this.#line("poked"), 1.2);
    }

    wake() {
        if (!this.#asleep) return;
        this.#asleep = false;
        this.#sleptThrough = 0;
        Object.assign(this.machine.face, FACES.shocked);
        this.#say("wake");
        this.mood.level = Math.min(1, this.mood.level + 0.2);
    }

    // ---- what tricks ask ----

    // A switch it turned on itself, left alone for a moment so you can see it.
    leaveAlone(s) {
        this.#waiting.set(s, TEMPT_WAIT);
    }

    turnedOff(s) {
        this.#waiting.delete(s);
    }

    onCount() {
        return this.machine.switches.filter((s) => s.on).length;
    }

    idleHand(except) {
        return this.hands.find((h) => h !== except && !h.busy) ?? null;
    }

    // Has another hand join in with its own little part.
    borrow(hand, part) {
        this.#play(hand, null, { id: "helper", run: part });
    }

    // The eyes: a switch, "you", "away", or null for the usual.
    lookAt(what) {
        this.#looking = what;
    }

    look(s) {
        if (this.#looking === null || typeof this.#looking === "object") this.#looking = s;
    }

    get looking() {
        return this.#looking;
    }

    awaitHighFive(hand) {
        this.#highFive.set(hand, false);
    }

    highFived(hand) {
        return this.#highFive.get(hand) === true;
    }

    found(id) {
        if (this.progress.found.has(id)) return;
        this.progress.found.add(id);
        this.onFound(id);
    }

    // ---- inside ----

    // You did something: the wait for a nap or a dare starts again.
    #stir() {
        this.#quiet = 0;
        this.#tempted = false;
    }

    #line(kind) {
        const lines = this.machine.spec.lines[kind] ?? [kind];
        return lines[Math.floor(this.random() * lines.length)];
    }

    #say(kind) {
        const words = this.#line(kind);
        this.speech.say(words);
        this.sound.speak(words, this.machine.spec.voice);
    }

    #startFor(hand) {
        const free = hand.switches.filter((s) => s.on && !this.#waiting.has(s) && !this.#claimed(s, hand));
        if (!free.length) return;
        const s = free[Math.floor(this.random() * free.length)];
        const t = new Moves(this, hand, s);
        const trick = chooseTrick({
            spec: this.machine.spec,
            t,
            mood: this.mood.level,
            recent: this.#recent,
            found: this.progress.found,
            random: this.random,
        });
        this.#recent = [trick.id, ...this.#recent].slice(0, RECENT);
        this.#play(hand, s, trick, t);
    }

    #claimed(s, hand) {
        return this.hands.some((h) => h !== hand && h.target === s);
    }

    #play(hand, s, trick, t = new Moves(this, hand, s)) {
        hand.target = s;
        hand.player.play(this.#wrap(trick, t));
    }

    *#wrap(trick, t) {
        try {
            yield* trick.run(t);
            if (t.hand.pose.rise > 0.01) yield* t.home();
            if (t.hand.pose.door > 0.01) yield* t.close();
            this.found(trick.id);
            yield* t.face(this.mood.level > 0.6 ? "annoyed" : "calm", 0.4);
        } finally {
            if (t.s) t.s.held = 0;
            this.#highFive.delete(t.hand);
            t.hand.target = null;
            if (this.#looking !== "you" && this.#looking !== "away") this.#looking = null;
        }
    }

    #panic() {
        const hand = this.hands.find((h) => !h.busy);
        const s = hand?.switches.find((x) => x.on);
        if (!hand || !s) return;
        const panic = TRICKS.find((x) => x.id === "panic");
        this.#play(hand, s, panic);
    }

    #idleThings() {
        const sleepAfter = this.machine.spec.key === "sleepy" ? SLEEPY_SLEEP_AFTER : SLEEP_AFTER;
        const busy = this.hands.some((h) => h.busy) || this.machine.switches.some((s) => s.on);
        if (this.#quiet > sleepAfter && !busy) {
            this.#asleep = true;
            Object.assign(this.machine.face, FACES.asleep);
            this.speech.say("z z z", 3);
            this.sound.snore();
            this.found("sleep");
            return;
        }
        if (this.#quiet > TEMPT_AFTER && !busy && !this.#tempted && this.machine.spec.key !== "sleepy") {
            this.#tempted = true;
            this.#tempt();
        }
    }

    #tempt() {
        const hand = this.hands.find((h) => !h.busy);
        const off = hand?.switches.filter((s) => !s.on);
        if (!off?.length) return;
        const s = off[Math.floor(this.random() * off.length)];
        this.#play(hand, s, reaction("tempt"));
        this.found("tempt");
    }

    #beat(flips) {
        const beat = BEATS.find((b) => b.at === flips);
        if (!beat) return;
        if (beat.words === "win") {
            this.mood.befriend();
            this.progress.friends.add(this.machine.spec.key);
            this.sound.fanfare();
            this.#say("win");
            Object.assign(this.machine.face, FACES.happy);
            this.found("friends");
        } else {
            this.speech.say(beat.words, 1.6);
            this.sound.speak(beat.words, this.machine.spec.voice);
        }
    }

    // Where the speech bubble hangs: over the middle of the top.
    speechSpot() {
        return sidePoint(this.machine, "top", 0, 0, 50);
    }
}
