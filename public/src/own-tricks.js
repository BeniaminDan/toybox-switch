// Tricks only one machine does. Same shape as the shared ones in tricks.js.
export const OWN_TRICKS = [
    {
        id: "stomp",
        name: "Stomp",
        hint: "Leave lots of switches on",
        mood: [0.4, 1],
        weight: 1,
        when: (t) => t.world.onCount() >= 3,
        *run(t) {
            yield* t.face("angry", 0.1);
            t.say("ENOUGH!");
            yield* t.wait(0.4);
            for (let i = 0; i < 2; i++) {
                yield { to: { squash: 0.25 }, time: 0.12, ease: "out" };
                yield { to: { squash: 0 }, time: 0.05 };
                yield* t.hop(1.3);
                yield* t.wait(0.35);
                t.sound.thump(1.4);
                t.machine.shake = 1;
                // the bang knocks the levers and buttons back off
                for (const s of t.machine.switches) if (s.on && t.chance(0.7)) t.flip(s);
            }
            yield* t.face("smug", 0.3);
        },
    },
    {
        id: "nope",
        name: "Nope",
        hint: "Catch it on a bad day",
        mood: [0.2, 1],
        weight: 0.9,
        *run(t) {
            yield* t.open(0.25, 0.5);
            yield* t.face("annoyed", 0.1);
            t.say("no");
            yield* t.wait(0.7);
            yield* t.close(0.12, 0.8);
            yield* t.wait(1.4);
            yield* t.face("focus");
            yield* t.job();
        },
    },
    {
        id: "slam",
        name: "Slam",
        hint: "Really annoy it",
        mood: [0.6, 1],
        weight: 1,
        *run(t) {
            yield* t.face("angry", 0.08);
            yield* t.job({ open: 0.12, rise: 0.18, reach: 0.35, back: 0.25 });
            yield* t.home(0.12);
            yield* t.slam();
        },
    },
    {
        id: "scan",
        name: "Scanning",
        hint: "Flip one on the back",
        mood: [0, 1],
        weight: 1,
        *run(t) {
            yield* t.face("focus", 0.1);
            t.world.lookAt(t.s);
            t.sound.scan(1.1);
            yield { to: { pupils: 0.5 }, time: 0.3 };
            yield* t.wait(0.8);
            t.say("TARGET FOUND.");
            yield { to: { pupils: 1 }, time: 0.2 };
            t.world.lookAt(null);
            yield* t.job({ reach: 0.6 });
        },
    },
    {
        id: "countdown",
        name: "Countdown",
        hint: "Give it time",
        mood: [0, 0.6],
        weight: 0.9,
        *run(t) {
            yield* t.face("focus");
            for (const n of ["3", "2", "1"]) {
                t.world.speech.say(n, 0.5);
                t.sound.beep(660, 0.1);
                yield* t.wait(0.5);
            }
            t.sound.beep(990, 0.2);
            yield* t.job({ open: 0.1, rise: 0.15, reach: 0.3, back: 0.3 });
        },
    },
    {
        id: "spin",
        name: "Drill",
        hint: "Push its buttons",
        mood: [0.3, 1],
        weight: 0.8,
        when: (t) => t.s.kind === "button" || t.s.kind === "rocker",
        *run(t) {
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield { to: { hover: 12 }, time: 0.01 };
            yield* t.reach(0.6);
            t.sound.whirr(0.8, true);
            yield { to: { spin: 25, hover: 0 }, time: 0.8, ease: "in" };
            yield { to: { spin: 0 }, time: 0.01 };
            t.flip();
            yield* t.back();
        },
    },
    {
        id: "swat",
        name: "Swat",
        hint: "Tease it",
        mood: [0.3, 1],
        weight: 1.2,
        *run(t) {
            yield* t.face("focus", 0.1);
            yield* t.aim(t.s);
            yield* t.open(0.12);
            yield* t.rise(0.2, "paw");
            yield { to: { hover: 30, wag: 0.3 }, time: 0.01 };
            yield* t.reach(0.35);
            yield* t.wait(0.5);
            yield { to: { hover: 0, wag: 0 }, time: 0.06, ease: "in", exact: true };
            t.flip();
            t.sound.slap();
            yield* t.hop(0.4);
            yield* t.back(0.3);
        },
    },
    {
        id: "ignore",
        name: "Not interested",
        hint: "Wait and see",
        mood: [0, 0.6],
        weight: 1,
        *run(t) {
            yield* t.open(0.4, 0.3);
            t.world.lookAt("away");
            yield* t.face("smug", 0.3);
            yield* t.wait(0.8);
            yield* t.close(0.3, 0.3);
            yield* t.wait(2.2);
            t.world.lookAt(null);
            yield* t.face("focus", 0.1);
            yield* t.job({ open: 0.1, rise: 0.15, reach: 0.3 });
        },
    },
    {
        id: "purr",
        name: "Purring",
        hint: "Be gentle",
        mood: [0, 0.3],
        weight: 1,
        *run(t) {
            yield* t.face("happy", 0.4);
            t.sound.purr(1.8);
            yield* t.job({ reach: 1.3 });
            t.say("thanks");
        },
    },
    {
        id: "doze",
        name: "Nodding off",
        hint: "Flip one and watch",
        mood: [0, 0.6],
        weight: 1.1,
        *run(t) {
            yield* t.aim(t.s);
            yield* t.open(0.6);
            yield* t.rise(0.7);
            yield* t.reach(1.2, 0.55);
            yield* t.face("asleep", 0.6);
            t.world.speech.say("z z z", 2);
            t.sound.snore();
            yield* t.wait(2.2);
            yield* t.face("shocked", 0.08);
            t.say("wake");
            yield* t.reach(0.3, 1, "in");
            t.flip();
            yield* t.back();
        },
    },
    {
        id: "yawn",
        name: "Big yawn",
        hint: "Just watch",
        mood: [0, 0.5],
        weight: 1,
        *run(t) {
            yield* t.face("sleepy", 0.4);
            t.say("*yawn*");
            yield { to: { squash: -0.15 }, time: 0.6, ease: "inOut" };
            yield { to: { squash: 0 }, time: 0.4, ease: "inOut" };
            yield* t.job({ open: 0.6, rise: 0.8, reach: 1.4 });
        },
    },
    {
        id: "snooze",
        name: "Just resting my hand",
        hint: "Keep it busy",
        mood: [0, 0.8],
        weight: 0.9,
        *run(t) {
            yield* t.job({ sweep: false });
            yield* t.face("asleep", 0.5);
            t.world.speech.say("z z z", 2.4);
            yield* t.wait(2.5);
            yield* t.face("shocked", 0.1);
            yield* t.sweep();
            yield* t.back(0.4);
        },
    },
    {
        id: "hide",
        name: "Don't look!",
        hint: "Stare at it",
        mood: [0, 1],
        weight: 1.3,
        when: (t) => t.watched(),
        *run(t) {
            yield* t.face("shy", 0.3);
            t.say("caught");
            t.world.lookAt("away");
            yield* t.until(() => !t.watched(), 8);
            t.world.lookAt(null);
            yield* t.job({ open: 0.15, rise: 0.2, reach: 0.4, back: 0.3 });
            yield* t.face("calm", 0.4);
        },
    },
    {
        id: "blush",
        name: "Blushing",
        hint: "Keep it calm",
        mood: [0, 0.5],
        weight: 1,
        *run(t) {
            yield* t.job();
            yield* t.face("shy", 0.4);
            t.say("no");
            yield* t.wait(1.2);
            yield* t.face("calm", 0.6);
        },
    },
    {
        id: "peekaboo",
        name: "Peeking hand",
        hint: "Be patient",
        mood: [0, 0.6],
        weight: 1,
        *run(t) {
            yield* t.aim(t.s);
            yield* t.open(0.6, 0.4);
            yield* t.rise(0.8);
            yield { to: { rise: 0.35 }, time: 0.4 };
            yield* t.wait(0.6);
            yield* t.face("shy", 0.2);
            yield* t.rise(0.3);
            yield* t.open(0.2);
            yield* t.reach(0.6);
            t.flip();
            yield* t.sweep();
            yield* t.back(0.4);
        },
    },
];
