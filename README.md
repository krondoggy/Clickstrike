# Castle Strike 3v3 · Frontier

[Play Frontier](https://krondoggy.github.io/Clickstrike/) · [Player guide](games/castlestrike/skirmish/README.md)

Lead an army with two AI allies against three enemy commanders. Defend four towers and one shared castle. A pair of commanders marches every 35 seconds. Your turn comes around every 105 seconds.

Start with one house, 10 population spaces and no workers. Hire miners and woodcutters to fund your army. Build more houses to make room for peasants and troops. Frontier is the only public mode. Older links open Frontier and leave previous Skirmish saves untouched.

Under **Battle effects**, **Graphics** defaults to **Auto**. It adjusts 3D resolution and detail to the display and recent frame times. Choose **Performance** for lighter rendering capped at 30 FPS, or **High** for more detail. The game remembers the selection in this browser.

## Development

Use Node 22 or newer. Run `npm install`, then `npm start`. The local game runs at [localhost:4173](http://localhost:4173/games/castlestrike/skirmish/).

- `npm test` runs the simulation and rendering unit tests.
- `npm run test:frontier` exercises the offline game on desktop and mobile. `npm run test:skirmish` checks the archived rules in a private test fixture and the offline duel.
- `npm run test:site` builds the public site, checks the old URLs and verifies a Frontier save and resume. Browser tests use Chrome and Playwright. Install Playwright with `npm install --no-save playwright` or set `PLAYWRIGHT_MODULE` to its entry module.
- `npm run test:frontier-performance` compares the base, a 96-unit bridge fight and the full map across phone, laptop and desktop viewports. It uses Chrome with software WebGL. Compare draw calls, triangle counts and median render times on the same machine. Readback timings include synchronization and do not predict device FPS.
- `npm run build:castle` creates standalone HTML files in `dist/` for offline use.

## Publishing

GitHub Pages serves the contents of `dist/site` built by `npm run build:site`. The build bundles the 3v3 module graph, artwork, fonts and sound effects. The site root and retired game links forward to the existing 3v3 URL, preserving the query string and fragment.

Clickstrike, the original campaign and the 1v1 duel remain in source for offline comparisons and regression tests. Their playable pages and the legacy soundtrack are excluded from the public build.

## License

[MIT](LICENSE). Third-party notices are available under **How to play → Credits**. The legacy music in this repository is for personal use in this project.
