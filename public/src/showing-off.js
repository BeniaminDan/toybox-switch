// Tricks where the hand shows off on the way: taps, waves, thumbs up, drum rolls, high fives.
// Same shape as the ones in tricks.js.
export const SHOWING_OFF = [
    {
        id: "taptap",
        name: "Tap, tap, tap",
        hint: "It likes to check",
        mood: [0, 0.6],
        weight: 0.8,
        *run(t) {
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield { to: { hover: 16 }, time: 0.01 };
            yield* t.reach(0.8);
            for (let i = 0; i < 2; i++) {
                yield { to: { hover: 5 }, time: 0.08, ease: "in" };
                t.sound.tap();
                yield { to: { hover: 16 }, time: 0.14, ease: "out" };
            }
            yield* t.press();
            yield* t.back();
        },
    },
    {
        id: "wag",
        name: "Naughty, naughty",
        hint: "Keep doing it",
        mood: [0.35, 1],
        weight: 1,
        *run(t) {
            yield* t.face("annoyed");
            yield* t.aimAir(t.atYou());
            yield* t.open();
            yield* t.rise(0.4, "point");
            yield* t.reach(0.4);
            yield { to: { wag: 0.45 }, time: 0.1 };
            t.say("no");
            yield* t.wait(1.2);
            yield { to: { wag: 0 }, time: 0.1 };
            yield* t.aim(t.s);
            yield* t.reach(0.6);
            t.flip();
            yield* t.sweep();
            yield* t.back();
        },
    },
    {
        id: "thumbs",
        name: "Thumbs up",
        hint: "Catch it in a good mood",
        mood: [0, 0.4],
        weight: 0.8,
        *run(t) {
            yield* t.face("happy");
            yield* t.job({ sweep: true });
            yield* t.aimAir(t.atYou(30, 30));
            t.hand.shape = "thumb";
            yield* t.reach(0.4);
            t.say("thanks");
            yield* t.wait(1);
            yield* t.back(0.4);
        },
    },
    {
        id: "wave",
        name: "Bye-bye",
        hint: "Be nice to it",
        mood: [0, 0.4],
        weight: 0.7,
        *run(t) {
            yield* t.face("happy");
            yield* t.job();
            yield* t.aimAir(t.atYou(50, 20));
            t.hand.shape = "open";
            yield* t.reach(0.4);
            yield { to: { wag: 0.6 }, time: 0.1 };
            yield* t.wait(1.1);
            yield { to: { wag: 0 }, time: 0.1 };
            yield* t.back(0.4);
        },
    },
    {
        id: "fist",
        name: "Bonk",
        hint: "Push its buttons",
        mood: [0.4, 1],
        weight: 0.9,
        *run(t) {
            yield* t.face("angry");
            yield* t.aim(t.s);
            yield* t.open(0.15);
            yield* t.rise(0.25, "fist");
            yield { to: { hover: 26 }, time: 0.01 };
            yield* t.reach(0.4);
            yield { to: { hover: 0 }, time: 0.07, ease: "in", exact: true };
            t.flip();
            t.sound.bonk();
            yield* t.hop(0.5);
            yield { to: { hover: 10 }, time: 0.15, ease: "out" };
            yield* t.back(0.4);
        },
    },
    {
        id: "flick",
        name: "Flick",
        hint: "It doesn't even need to touch it",
        mood: [0.1, 0.8],
        weight: 0.7,
        *run(t) {
            yield* t.face("smug");
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield { to: { hover: 22 }, time: 0.01 };
            yield* t.reach(0.7);
            yield { to: { spin: -0.5 }, time: 0.25, ease: "out" };
            yield { to: { spin: 0.6, hover: 12 }, time: 0.06, ease: "in", exact: true };
            t.flip();
            yield* t.wait(0.4);
            yield* t.back();
        },
    },
    {
        id: "drum",
        name: "Drumming fingers",
        hint: "Flip one and wait",
        mood: [0.2, 0.8],
        weight: 0.7,
        *run(t) {
            yield* t.face("annoyed", 0.3);
            yield* t.aimAir(t.onTop(30, 0));
            yield* t.open();
            yield* t.rise(0.4, "open");
            yield { to: { hover: 10 }, time: 0.01 };
            yield* t.reach(0.5);
            for (let i = 0; i < 5; i++) {
                yield { to: { hover: 2 }, time: 0.06, ease: "in" };
                t.sound.tap();
                yield { to: { hover: 10 }, time: 0.1, ease: "out" };
            }
            t.say("again");
            yield* t.wait(0.3);
            t.hand.shape = "point";
            yield* t.job();
        },
    },
    {
        id: "twirl",
        name: "Show-off",
        hint: "Let it have some fun",
        mood: [0, 0.5],
        weight: 0.6,
        *run(t) {
            yield* t.face("happy");
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield { to: { spin: 12.6, reach: 0.6 }, time: 0.9, ease: "inOut" };
            yield { to: { spin: 0 }, time: 0.01 };
            yield* t.reach(0.4);
            t.flip();
            yield* t.sweep();
            yield* t.back();
        },
    },
    {
        id: "highfive",
        name: "High five",
        hint: "Tap its hand when it's open",
        mood: [0, 0.5],
        weight: 0.7,
        *run(t) {
            yield* t.face("happy");
            yield* t.job();
            yield* t.aimAir(t.atYou(40, 40));
            t.hand.shape = "open";
            yield* t.reach(0.4);
            t.say("Up top!");
            t.world.awaitHighFive(t.hand);
            yield* t.until(() => t.world.highFived(t.hand), 2.5);
            if (t.world.highFived(t.hand)) {
                t.sound.slap();
                yield* t.face("happy", 0.1);
                yield { to: { reach: 0.8 }, time: 0.08, exact: true };
                t.world.found("highfive");
            }
            yield* t.back(0.4);
        },
    },
];
