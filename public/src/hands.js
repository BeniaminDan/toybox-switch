import { Player } from "./player.js";
import { add, scale } from "./vec.js";
import { touch } from "./machine.js";
import { armPath, armLength, pointAlong } from "./route.js";

const TOP_SPEED = 400; // world units per second: the fastest a hand travels on average

// The numbers a trick moves for a hand. `rise` climbs out of the lid, `reach` goes the rest of
// the way to the goal, `hover` keeps the fingertip that far short of it, `wag` swings the hand
// side to side and `spin` turns it round its own arm.
export const REST = { rise: 0, reach: 0, door: 0, hover: 0, wag: 0, spin: 0 };

// One hand under one lid, played by tricks.
export class Hand {
    pose = { ...REST };
    shape = "point";
    goal = null; // () => { at, from }: where the fingertip is headed
    target = null; // the switch it's dealing with, if any

    constructor(machine, lid, switches) {
        this.machine = machine;
        this.lid = lid;
        this.switches = switches;
        this.player = new Player(this.pose, machine.face, machine);
        this.player.least = (to) => this.#least(to);
    }

    get busy() {
        return this.player.busy;
    }

    get out() {
        return this.pose.rise > 0.02 && this.goal !== null;
    }

    aimAt(s) {
        this.target = s;
        this.goal = () => touch(this.machine, s);
    }

    update(seconds) {
        this.player.update(seconds);
        this.lid.open = this.pose.door;
    }

    // The arm's path right now and how far along it the wrist is, or null when it's in the lid.
    arm() {
        if (!this.out) return null;
        const goal = this.goal();
        const g = this.pose.hover ? { at: add(goal.at, scale(goal.from, this.pose.hover)), from: goal.from } : goal;
        const path = armPath(this.machine, this.lid, g);
        return { path, reach: armLength(path, this.pose.rise, this.pose.reach) };
    }

    // A long way to go takes longer, so a far switch doesn't make the hand fly.
    #least(to) {
        if (!this.goal || (!("reach" in to) && !("rise" in to))) return 0;
        const path = armPath(this.machine, this.lid, this.goal());
        const rise = Math.abs((to.rise ?? this.pose.rise) - this.pose.rise) * path.split;
        const reach = Math.abs((to.reach ?? this.pose.reach) - this.pose.reach) * (path.total - path.split);
        return (rise + reach) / TOP_SPEED;
    }

    // Where the hand is, for pokes and for the eyes to watch.
    tip() {
        const arm = this.arm();
        return arm && pointAlong(arm.path, arm.reach).at;
    }
}
