import { QUIET } from "./synth.js";

const SCALE = [0, 2, 4, 7, 9, 12]; // pentatonic steps, so beeps always sound friendly

// Babble for a line of words: one little sound per syllable, rising for questions and loud
// for shouting. Talking boxes hum vowels, the cat meows, the robot beeps. Returns its length.
export function speak(audio, out, at, text, voice) {
    const words = text.replace(/[^a-z!?. ]/gi, "").trim();
    const syllables = Math.max(1, Math.min(9, Math.round(words.replace(/[^aeiouy]/gi, "").length * 0.8)));
    const asking = text.trim().endsWith("?");
    const shouting = text.includes("!") || text === text.toUpperCase();
    const gap = voice.slow ? 0.15 : 0.09;
    const volume = shouting ? 0.11 : 0.075;
    if (voice.kind === "meow") return meow(audio, out, at, voice.pitch, asking, syllables);
    for (let i = 0; i < syllables; i++) {
        const t = at + i * gap;
        const last = i === syllables - 1;
        let pitch = voice.pitch * (0.85 + Math.random() * 0.35);
        if (last && asking) pitch *= 1.35;
        if (last && !asking) pitch *= 0.85;
        if (voice.kind === "beep") pitch = voice.pitch * 2 ** (SCALE[Math.floor(Math.random() * SCALE.length)] / 12);
        syllable(audio, out, t, pitch, gap * 0.85, volume, voice.kind === "beep" ? "square" : "triangle");
    }
    return syllables * gap + 0.1;
}

function syllable(audio, out, at, pitch, length, volume, type) {
    const osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(pitch, at);
    osc.frequency.exponentialRampToValueAtTime(pitch * (0.9 + Math.random() * 0.25), at + length);
    const shape = audio.createBiquadFilter();
    shape.type = "bandpass";
    shape.frequency.value = type === "square" ? 2000 : 700 + Math.random() * 900;
    shape.Q.value = 0.8;
    const env = audio.createGain();
    env.gain.setValueAtTime(QUIET, at);
    env.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    env.gain.exponentialRampToValueAtTime(QUIET, at + length);
    osc.connect(shape).connect(env).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
}

// "Mrrow": a bright buzzy voice swept up then down through a mouth-shaped filter.
function meow(audio, out, at, pitch, asking, syllables) {
    const length = 0.3 + Math.min(syllables, 4) * 0.08;
    const osc = audio.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(pitch * 0.8, at);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, at + length * 0.4);
    osc.frequency.exponentialRampToValueAtTime(pitch * (asking ? 1.5 : 0.7), at + length);
    const shape = audio.createBiquadFilter();
    shape.type = "bandpass";
    shape.Q.value = 3;
    shape.frequency.setValueAtTime(700, at);
    shape.frequency.exponentialRampToValueAtTime(1600, at + length * 0.45);
    shape.frequency.exponentialRampToValueAtTime(800, at + length);
    const env = audio.createGain();
    env.gain.setValueAtTime(QUIET, at);
    env.gain.exponentialRampToValueAtTime(0.2, at + 0.05);
    env.gain.exponentialRampToValueAtTime(QUIET, at + length);
    osc.connect(shape).connect(env).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
    return length + 0.05;
}
