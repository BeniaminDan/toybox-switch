import { SHOWING_OFF } from "./showing-off.js";

// Every way any machine has of turning a switch off. `mood` is the crossness range it fits
// (0 calm, 1 furious), `weight` how often it comes up, `when` (if any) whether it can happen
// right now, and `run` the trick itself, built from the moves in moves.js. A hint is what the
// Tricks card shows before a trick has been found.
export const TRICKS = [
    {
        id: "plain",
        name: "Just doing its job",
        hint: "Flip a switch",
        mood: [0, 1],
        weight: 1,
        *run(t) {
            yield* t.face("focus");
            yield* t.job();
        },
    },
    {
        id: "slow",
        name: "No hurry",
        hint: "Catch it on a calm day",
        mood: [0, 0.35],
        weight: 0.8,
        *run(t) {
            yield* t.face("sleepy", 0.4);
            yield* t.job({ open: 0.7, rise: 0.9, reach: 1.8, back: 1.2 });
        },
    },
    {
        id: "snap",
        name: "Lightning",
        hint: "Make it cross",
        mood: [0.5, 1],
        weight: 1.1,
        *run(t) {
            yield* t.face("angry", 0.08);
            yield* t.job({ open: 0.1, rise: 0.14, reach: 0.28, back: 0.25 });
            yield* t.home(0.15);
            yield* t.slam();
        },
    },
    {
        id: "peek",
        name: "Peekaboo",
        hint: "It likes to look first",
        mood: [0, 0.6],
        weight: 0.9,
        *run(t) {
            yield* t.open(0.45, 0.35);
            yield* t.face("shocked", 0.1);
            t.say("hello");
            yield* t.wait(0.8);
            yield* t.face("focus", 0.2);
            yield* t.job();
        },
    },
    {
        id: "fakeout",
        name: "Fake-out",
        hint: "Watch it closely",
        mood: [0.2, 0.9],
        weight: 0.9,
        *run(t) {
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield* t.reach(0.7, 0.75);
            yield* t.wait(0.25);
            yield* t.back(0.35);
            yield* t.face("smug", 0.15);
            yield* t.wait(0.9);
            yield* t.face("angry", 0.08);
            yield* t.reach(0.25, 1, "in");
            t.flip();
            t.say("kidding");
            yield* t.sweep();
            yield* t.back(0.4);
        },
    },
    {
        id: "hover",
        name: "Wait for it",
        hint: "Don't blink",
        mood: [0, 0.7],
        weight: 0.8,
        *run(t) {
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield { to: { hover: 30 }, time: 0.01 };
            yield* t.reach(0.8);
            yield* t.face("smug", 0.3);
            yield* t.wait(1.2);
            yield { to: { hover: 0 }, time: 0.1, ease: "in" };
            t.flip();
            yield* t.wait(0.2);
            yield* t.back();
        },
    },
    {
        id: "sneaky",
        name: "When you're not looking",
        hint: "Look away for a moment",
        mood: [0, 1],
        weight: 1.3,
        when: (t) => t.watched(),
        *run(t) {
            yield* t.face("smug", 0.3);
            t.world.lookAt("you");
            yield* t.until(() => !t.watched(), 9);
            t.world.lookAt(null);
            if (t.watched()) {
                yield* t.face("annoyed");
                yield* t.job();
                return;
            }
            yield* t.job({ open: 0.12, rise: 0.15, reach: 0.35, back: 0.3 });
            yield* t.home(0.15);
            yield* t.close(0.1, 0.3);
            yield* t.face("calm", 0.2);
            if (!t.watched()) return;
            t.say("caught");
        },
    },
    {
        id: "oops",
        name: "Oops",
        hint: "It's not perfect",
        mood: [0, 0.6],
        weight: 0.6,
        when: (t) => t.neighbour() !== null,
        *run(t) {
            const other = t.neighbour();
            yield* t.aim(other);
            yield* t.open();
            yield* t.rise();
            yield* t.reach(0.7);
            other.on = true;
            t.sound.flip("box");
            yield* t.face("shocked", 0.08);
            t.say("Oops!");
            yield* t.wait(0.6);
            yield { to: { hover: 0 }, time: 0.01 };
            yield* t.reach(0.1, 1);
            t.flip(other);
            yield* t.aim(t.s);
            yield* t.reach(0.6);
            t.flip();
            yield* t.back();
        },
    },
    {
        id: "hold",
        name: "Mine",
        hint: "Try to flip it back",
        mood: [0.3, 1],
        weight: 0.8,
        *run(t) {
            yield* t.face("annoyed");
            yield* t.job({ sweep: false });
            yield* t.aim(t.s);
            yield* t.reach(0.35);
            t.s.held = 2.2;
            t.say("Mine.");
            yield* t.face("smug", 0.2);
            yield* t.wait(2);
            t.s.held = 0;
            yield* t.sweep();
            yield* t.back();
        },
    },
    {
        id: "sigh",
        name: "Deep sigh",
        hint: "Wear it out",
        mood: [0.6, 1],
        weight: 0.6,
        *run(t) {
            yield* t.face("sad", 0.4);
            t.sound.sigh();
            yield* t.wait(0.8);
            t.say("again");
            yield* t.job({ open: 0.6, rise: 0.7, reach: 1.2 });
        },
    },
    {
        id: "double",
        name: "Two hands",
        hint: "It has more than one",
        mood: [0.3, 1],
        weight: 0.8,
        when: (t) => t.world.idleHand(t.hand) !== null,
        *run(t) {
            const other = t.world.idleHand(t.hand);
            t.world.borrow(other, function* (o) {
                yield* o.aimAir(o.atYou(40, 30));
                yield* o.open();
                yield* o.rise(0.4, "point");
                yield* o.reach(0.4);
                yield { to: { wag: 0.45 }, time: 0.1 };
                yield* o.wait(1.6);
                yield* o.home();
                yield* o.close();
            });
            yield* t.face("annoyed");
            yield* t.wait(0.5);
            yield* t.job();
        },
    },
    {
        id: "panic",
        name: "Panic",
        hint: "Turn lots on at once",
        mood: [0, 1],
        weight: 0,
        *run(t) {
            yield* t.face("shocked", 0.08);
            t.say("AAAH!");
            yield* t.job({ open: 0.1, rise: 0.15, reach: 0.35, back: 0.3 });
        },
    },
    ...SHOWING_OFF,
];
