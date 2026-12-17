<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Switch

A machine covered in switches, with one job: turn them all off again. You flip them on, it flips them back.

[![Play it now](https://img.shields.io/badge/Play_it_now-switch.beniamindan.com-9bc53d?style=for-the-badge&labelColor=1b1030)](https://switch.beniamindan.com)
[![More toys](https://img.shields.io/badge/More_toys-Playground-f4efe6?style=for-the-badge&labelColor=1b1030)](https://beniamindan.com/playground)

<a href="https://switch.beniamindan.com"><img src=".github/demo.webp" width="800" alt="A green box covered in toggles, rockers and buttons. A gloved hand climbs out of a trapdoor on top and turns a switch off"></a>

</div>

## How to play

- **Tap** any switch to turn it on. A hand climbs out of a trapdoor and turns it off again, one way or another.
- **Drag** to walk round the machine, **pinch** or scroll to get closer. **Camera** shows where you're looking from and jumps to the front, a corner, the top, the side or the back (keys 1 to 5).
- **Tap the machine** to knock on it, **tap a hand** to poke it. **All on** flips every switch at once, **Shake** rattles a few on by itself.
- There are five machines: **Grump**, **Robot**, **Cat**, **Sleepy** and **Shy**. Each has its own voice, its own hand and its own tricks, and gets crosser the more you bother it. Leave one alone and it dares you, then dozes off.
- **Tricks** lists every trick you've found, with a hint for the rest. Flip a hundred switches on one machine and see what happens.

## How it works

It draws itself with a small WebGL renderer written for the toy: rounded boxes, lathed shapes and tubes, three flat tones of light and flat shadows on the table. Each arm is a tube along a curved path that climbs straight out of its trapdoor and goes round the machine's edges to the switch, so it never passes through the body. Every trick is a short script of moves (open the lid, climb out, reach, press, go back in) that eases numbers on the hand, the face and the body, which is how one set of moves turns into fake-outs, peeks, waves, drum rolls and high fives.

## Run it on your computer

You need [Node.js](https://nodejs.org). There's no build step. `npm install` only copies the shared toolbar into `public/`.

```sh
npm install
npm start   # serves public/ at http://localhost:3000
npm test
```

## License

[MIT](LICENSE). Feel free to fork it.
