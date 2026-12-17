// What the machine does when you do something to it rather than to a switch. Each one counts
// as a trick on the Tricks card. `run` (where there is one) is played by a hand like any trick.
export const THINGS_TO_TRY = [
    {
        id: "knock",
        name: "Who's there?",
        hint: "Knock on it",
        *run(t) {
            yield* t.open(0.25, 0.4);
            yield* t.face("shocked", 0.08);
            t.say("knock");
            yield* t.wait(1);
            yield* t.close(0.15, 0.5);
        },
    },
    {
        id: "poked",
        name: "Ouch",
        hint: "Poke a hand",
        *run(t) {
            yield* t.face("shocked", 0.06);
            t.say("poked");
            yield { to: { wag: 0.5 }, time: 0.05, exact: true };
            yield* t.back(0.18);
            yield* t.home(0.15);
            yield* t.close(0.1, 0.9);
            yield* t.face("annoyed", 0.2);
            yield* t.wait(0.8);
        },
    },
    {
        id: "tempt",
        name: "Go on then",
        hint: "Leave it be and wait",
        // turns a switch on itself and dares you to leave it
        *run(t) {
            yield* t.face("smug", 0.3);
            yield* t.aim(t.s);
            yield* t.open();
            yield* t.rise();
            yield* t.reach(0.8);
            t.s.on = true;
            t.world.leaveAlone(t.s);
            t.sound.flip("box");
            yield* t.aimAir(t.atYou());
            yield* t.reach(0.4);
            yield { to: { wag: 0.3 }, time: 0.1 };
            t.say("tempt");
            yield* t.wait(1.2);
        },
    },
    { id: "sleep", name: "Nap time", hint: "Leave it alone for a long while" },
    { id: "friends", name: "Friends", hint: "Flip a hundred switches on one machine" },
];

export const reaction = (id) => THINGS_TO_TRY.find((thing) => thing.id === id);
