# Treasure Hunt

A small browser game in Arabic with three themed worlds: an old temple (platforming), a lost desert (puzzles) and a frozen kingdom (maze). Three worlds with ten levels each, coins to collect, hearts to lose, a timer and a best-time record.

**Play it:** https://mohamedeng969-bot.github.io/treasure-hunt-game/

## What it does

- Three worlds with a level select, plus pause and restart
- Coins, hearts, a running timer and a best time kept in the browser
- Keyboard controls (arrow keys or WASD to move, space to jump, E to interact) and on-screen buttons for touch
- Everything is drawn on an HTML5 canvas: no images, no audio files, no libraries

## Tech

Plain HTML, CSS and JavaScript on a single `<canvas>`. No framework, no build step, no dependencies.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page, HUD and the start / level-select / pause overlays |
| `styles.css` | Layout, theme and the touch controls |
| `game.js` | Level data, physics, rendering and game state |

## Run it locally

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/

Originally published at https://treasure-hunt-game.surge.sh/
