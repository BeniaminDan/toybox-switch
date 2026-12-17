import { TRICKS } from "./tricks.js";
import { THINGS_TO_TRY } from "./things-to-try.js";
import { OWN_TRICKS } from "./own-tricks.js";
import { MACHINES, MACHINE_NAMES } from "./machines.js";

// The list of every trick: found ones by name, the rest as a hint.
export class TricksCard {
    #card = null;

    constructor(layer, toy) {
        this.layer = layer;
        this.toy = toy;
    }

    show() {
        this.close();
        const found = this.toy.progress.found;
        const card = document.createElement("div");
        card.className = "ask-card tricks-card";
        card.setAttribute("role", "dialog");
        card.setAttribute("aria-label", "Tricks");

        const head = document.createElement("div");
        head.className = "tricks-head";
        const title = document.createElement("h2");
        title.textContent = "Tricks";
        const tally = document.createElement("p");
        tally.className = "tricks-tally";
        tally.textContent = `${this.toy.foundCount} of ${this.toy.known.size} found`;
        head.append(title, tally);

        const list = document.createElement("div");
        list.className = "tricks-list";
        list.append(
            group("Every machine", TRICKS, found),
            ...MACHINE_NAMES.map((name) =>
                group(
                    MACHINES[name].label,
                    OWN_TRICKS.filter((t) => MACHINES[name].own.includes(t.id)),
                    found,
                ),
            ),
            group("Things to try", THINGS_TO_TRY, found),
        );

        const row = document.createElement("div");
        row.className = "ask-actions";
        row.append(
            button("Start over", "", () => this.toy.askToForget()),
            button("Close", "main", () => this.close()),
        );
        card.append(head, list, row);
        card.addEventListener("keydown", (event) => event.key === "Escape" && this.close());
        this.layer.append(card);
        this.#card = card;
        requestAnimationFrame(() => card.classList.add("shown"));
        card.querySelector(".main").focus({ preventScroll: true });
    }

    close() {
        this.#card?.remove();
        this.#card = null;
    }
}

function group(title, tricks, found) {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    heading.textContent = `// ${title}`;
    const items = document.createElement("ul");
    for (const trick of tricks) {
        const item = document.createElement("li");
        const known = found.has(trick.id);
        item.className = known ? "found" : "";
        item.textContent = known ? trick.name : trick.hint;
        items.append(item);
    }
    section.append(heading, items);
    return section;
}

function button(label, className, then) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = label;
    element.addEventListener("click", then);
    return element;
}
