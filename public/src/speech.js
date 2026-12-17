const SHOW = 1.6; // seconds a line stays up, plus a little per letter
const PER_LETTER = 0.04;

// The speech bubble over the machine: a plain page element moved to follow it each frame.
export class Speech {
    #left = 0;

    constructor(host) {
        this.el = document.createElement("p");
        this.el.className = "speech";
        this.el.setAttribute("aria-live", "polite");
        host.append(this.el);
    }

    say(words, seconds) {
        this.el.textContent = words;
        this.#left = seconds ?? SHOW + words.length * PER_LETTER;
        this.el.classList.remove("pop");
        void this.el.offsetWidth; // restart the pop
        this.el.classList.add("pop", "shown");
    }

    clear() {
        this.#left = 0;
        this.el.classList.remove("shown");
    }

    // `spot` is where it hangs on screen, in pixels.
    update(seconds, spot) {
        this.#left -= seconds;
        if (this.#left <= 0) this.el.classList.remove("shown");
        if (spot)
            this.el.style.transform = `translate(${Math.round(spot.x)}px, ${Math.round(spot.y)}px) translate(-50%, -100%)`;
    }
}
