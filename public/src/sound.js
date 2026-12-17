import { speak } from "./voice.js";
import { QUIET, tone, hiss, makeNoise } from "./synth.js";

const MOST_VOICES = 14; // sounds playing at once; more are skipped so a frantic box stays clear

// Every sound in the toy, made on the fly so no two flips sound quite alike. Nothing plays
// until sound is switched on and the page has had a tap.
export class BoxSound {
    #audio = null;
    #out = null;
    #noise = null;
    #playing = 0;
    on = false;

    set(on) {
        this.on = on;
        if (on) this.#ready();
    }

    wake() {
        this.#ready();
    }

    #ready() {
        if (!this.on) return null;
        try {
            if (!this.#audio) {
                const audio = new AudioContext();
                const limiter = audio.createDynamicsCompressor();
                limiter.threshold.value = -10;
                limiter.ratio.value = 12;
                const master = audio.createGain();
                master.gain.value = 0.8;
                master.connect(limiter).connect(audio.destination);
                this.#audio = audio;
                this.#out = master;
                this.#noise = makeNoise(audio);
            }
            if (this.#audio.state === "suspended") this.#audio.resume();
            return this.#audio;
        } catch {
            return null;
        }
    }

    // Starts one sound if there's room: `make` gets the context, a gain to plug into and the
    // start time, and returns how long it lasts.
    #play(make) {
        const audio = this.on && this.#audio;
        if (!audio || audio.state !== "running" || this.#playing >= MOST_VOICES) return;
        const at = audio.currentTime + 0.005;
        const gain = audio.createGain();
        gain.connect(this.#out);
        this.#playing++;
        let length = 0.3;
        try {
            length = make(audio, gain, at) ?? 0.3;
        } catch {
            // A sound that fails is just a quiet moment.
        }
        setTimeout(
            () => {
                this.#playing--;
                gain.disconnect();
            },
            (length + 0.1) * 1000,
        );
    }

    // The switch: a sharp clack, then the spring inside ringing for a moment. A person's flip is
    // a little brighter than the box's.
    flip(by) {
        const bright = by === "you" ? 1.15 : 1;
        this.#play((audio, out, at) => {
            const pitch = (0.92 + Math.random() * 0.16) * bright;
            hiss(audio, out, at, this.#noise, { filter: "highpass", from: 2600 * pitch, length: 0.025, volume: 0.55 });
            tone(audio, out, at, {
                type: "square",
                from: 1900 * pitch,
                to: 1200 * pitch,
                length: 0.018,
                volume: 0.07,
            });
            tone(audio, out, at + 0.012, { from: 180 * pitch, to: 90, length: 0.05, volume: 0.35 });
            tone(audio, out, at + 0.01, { from: 3400 * pitch, length: 0.09, volume: 0.025, type: "triangle" });
            return 0.15;
        });
    }

    // A lever that won't move: a dull knock.
    stuck() {
        this.#play((audio, out, at) => {
            tone(audio, out, at, { from: 140, to: 100, length: 0.07, volume: 0.35 });
            hiss(audio, out, at, this.#noise, { from: 900, length: 0.04, volume: 0.2 });
            return 0.1;
        });
    }

    lid() {
        this.#play((audio, out, at) => {
            hiss(audio, out, at, this.#noise, { from: 1400, to: 700, q: 4, length: 0.08, volume: 0.12 });
            tone(audio, out, at, { from: 520, to: 380, length: 0.05, volume: 0.05, type: "triangle" });
            return 0.1;
        });
    }

    // The lid coming down, `strength` from soft (0.3) to a slam (1.5).
    thump(strength = 1) {
        this.#play((audio, out, at) => {
            const k = Math.min(1.6, strength);
            tone(audio, out, at, { from: 130 + 40 * k, to: 48, length: 0.12 + 0.12 * k, volume: 0.35 * k + 0.1 });
            hiss(audio, out, at, this.#noise, {
                filter: "lowpass",
                from: 900 + 900 * k,
                to: 200,
                length: 0.1 + 0.1 * k,
                volume: 0.25 * k,
            });
            return 0.3;
        });
    }

    // The motor that drives the arm, for `length` seconds.
    whirr(length, robot = false) {
        this.#play((audio, out, at) => {
            const osc = audio.createOscillator();
            osc.type = robot ? "square" : "sawtooth";
            const base = robot ? 150 : 95 + Math.random() * 15;
            osc.frequency.setValueAtTime(base, at);
            osc.frequency.linearRampToValueAtTime(base * 1.35, at + length * 0.5);
            osc.frequency.linearRampToValueAtTime(base * 1.1, at + length);
            const shape = audio.createBiquadFilter();
            shape.type = "lowpass";
            shape.frequency.value = robot ? 1300 : 650;
            const env = audio.createGain();
            const volume = robot ? 0.035 : 0.05;
            env.gain.setValueAtTime(QUIET, at);
            env.gain.exponentialRampToValueAtTime(volume, at + 0.04);
            env.gain.setValueAtTime(volume, at + Math.max(0.05, length - 0.06));
            env.gain.exponentialRampToValueAtTime(QUIET, at + length);
            osc.connect(shape).connect(env).connect(out);
            osc.start(at);
            osc.stop(at + length + 0.02);
            return length;
        });
    }

    // The hand smacking the switch.
    slap() {
        this.#play((audio, out, at) => {
            hiss(audio, out, at, this.#noise, { from: 1500, q: 1.5, length: 0.05, volume: 0.35 });
            return 0.08;
        });
    }

    hop(strength = 1) {
        this.#play((audio, out, at) => {
            tone(audio, out, at, { from: 160, to: 70, length: 0.12, volume: 0.25 * strength });
            return 0.15;
        });
    }

    pop() {
        this.#play((audio, out, at) => {
            tone(audio, out, at, { from: 500, to: 1300, length: 0.07, volume: 0.15 });
            return 0.1;
        });
    }

    // A wooden mallet on the switch.
    bonk() {
        this.#play((audio, out, at) => {
            tone(audio, out, at, { from: 320, to: 120, length: 0.16, volume: 0.4, type: "triangle" });
            hiss(audio, out, at, this.#noise, { from: 1200, length: 0.05, volume: 0.3 });
            return 0.2;
        });
    }

    // Fingers tapping on the lid.
    tap() {
        this.#play((audio, out, at) => {
            tone(audio, out, at, {
                from: 420 + Math.random() * 80,
                to: 260,
                length: 0.05,
                volume: 0.18,
                type: "triangle",
            });
            return 0.07;
        });
    }

    knock() {
        this.#play((audio, out, at) => {
            for (const delay of [0, 0.13]) {
                tone(audio, out, at + delay, { from: 210, to: 120, length: 0.09, volume: 0.45 });
                hiss(audio, out, at + delay, this.#noise, { from: 700, length: 0.05, volume: 0.25 });
            }
            return 0.3;
        });
    }

    snore() {
        this.#play((audio, out, at) => {
            hiss(audio, out, at, this.#noise, {
                filter: "lowpass",
                from: 300,
                to: 600,
                length: 0.9,
                volume: 0.12,
                attack: 0.4,
            });
            tone(audio, out, at, { from: 70, to: 85, length: 0.9, volume: 0.05, attack: 0.4, type: "sawtooth" });
            return 1;
        });
    }

    purr(length = 1.5) {
        this.#play((audio, out, at) => {
            const source = audio.createBufferSource();
            source.buffer = this.#noise;
            const shape = audio.createBiquadFilter();
            shape.type = "lowpass";
            shape.frequency.value = 220;
            const flutter = audio.createGain();
            const lfo = audio.createOscillator();
            lfo.frequency.value = 24;
            const depth = audio.createGain();
            depth.gain.value = 0.5;
            flutter.gain.value = 0.5;
            lfo.connect(depth).connect(flutter.gain);
            const env = audio.createGain();
            env.gain.setValueAtTime(QUIET, at);
            env.gain.exponentialRampToValueAtTime(0.5, at + 0.2);
            env.gain.setValueAtTime(0.5, at + length - 0.3);
            env.gain.exponentialRampToValueAtTime(QUIET, at + length);
            source.connect(shape).connect(flutter).connect(env).connect(out);
            source.start(at);
            lfo.start(at);
            source.stop(at + length);
            lfo.stop(at + length);
            return length;
        });
    }

    // A rising sweep, for the robot's scanner.
    scan(length = 1.2) {
        this.#play((audio, out, at) => {
            tone(audio, out, at, {
                from: 600,
                to: 1800,
                length: length / 2,
                volume: 0.05,
                type: "triangle",
                attack: 0.05,
            });
            tone(audio, out, at + length / 2, {
                from: 1800,
                to: 600,
                length: length / 2,
                volume: 0.05,
                type: "triangle",
                attack: 0.05,
            });
            return length;
        });
    }

    beep(pitch = 880, length = 0.12) {
        this.#play((audio, out, at) => {
            tone(audio, out, at, { from: pitch, length, volume: 0.08, type: "square", attack: 0.005 });
            return length;
        });
    }

    // A small "ta-da", for the party at the end.
    fanfare() {
        this.#play((audio, out, at) => {
            [523, 659, 784, 1047].forEach((pitch, i) => {
                tone(audio, out, at + i * 0.11, { from: pitch, length: 0.3, volume: 0.12, type: "triangle" });
            });
            for (let i = 0; i < 8; i++)
                hiss(audio, out, at + 0.4 + Math.random() * 0.6, this.#noise, {
                    from: 2500 + Math.random() * 2000,
                    length: 0.04,
                    volume: 0.15,
                });
            return 1.2;
        });
    }

    // A sad trombone-ish fall, for giving up.
    sigh() {
        this.#play((audio, out, at) => {
            [392, 370, 349, 311].forEach((pitch, i) => {
                tone(audio, out, at + i * 0.26, {
                    from: pitch,
                    to: i === 3 ? 280 : pitch,
                    length: 0.3,
                    volume: 0.07,
                    type: "triangle",
                });
            });
            return 1.2;
        });
    }

    speak(text, voice) {
        this.#play((audio, out, at) => speak(audio, out, at, text, voice));
    }
}
