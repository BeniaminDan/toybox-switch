import { TRICKS } from "./tricks.js";
import { OWN_TRICKS } from "./own-tricks.js";

const OWN = 1.8; // a machine's own tricks come up more often than shared ones
const NEW = 1.5; // and ones you haven't seen yet more than ones you have
const RECENT = 0.05; // the last few hardly ever come straight back
const ROOM = 0.05; // a trick's mood range, give or take

// The tricks a machine can do: every shared one, plus its own.
export const tricksFor = (spec) => [...TRICKS, ...OWN_TRICKS.filter((trick) => spec.own.includes(trick.id))];

export const allTricks = () => [...TRICKS, ...OWN_TRICKS];

// Picks the next trick: one that fits the mood and can happen now, weighted so the machine's
// own and unseen tricks come up more, and recent ones rarely repeat.
export function chooseTrick({ spec, t, mood, recent, found, random = Math.random }) {
    const options = tricksFor(spec)
        .filter((trick) => trick.weight > 0 && mood >= trick.mood[0] - ROOM && mood <= trick.mood[1] + ROOM)
        .filter((trick) => !trick.when || trick.when(t))
        .map((trick) => {
            let weight = trick.weight;
            if (spec.own.includes(trick.id)) weight *= OWN;
            if (!found.has(trick.id)) weight *= NEW;
            if (recent.includes(trick.id)) weight *= RECENT;
            return { trick, weight };
        });
    const total = options.reduce((sum, o) => sum + o.weight, 0);
    let roll = random() * total;
    for (const o of options) {
        roll -= o.weight;
        if (roll <= 0) return o.trick;
    }
    return options.at(-1)?.trick ?? TRICKS[0];
}
