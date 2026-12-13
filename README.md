# Castle Strike 3v3

[Play Castle Strike](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/) · [Play Frontier](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/?mode=frontier) · [Player guide](games/castlestrike/skirmish/README.md)

Lead an army with two AI allies against three enemy commanders. Defend four towers and one shared castle. A pair of commanders marches every 35 seconds. Your turn comes around every 105 seconds.

Skirmish funds troops with regular income and mine upgrades. Frontier starts with an empty workforce. Hire miners and woodcutters to fund your army and buildings. Each mode saves separately in the browser.

## Development

Use Node 22 or newer. Run `npm install`, then `npm start`. The local game runs at [localhost:4173](http://localhost:4173/games/castlestrike/skirmish/).

- `npm test` runs the simulation and rendering unit tests.
- `npm run test:skirmish` and `npm run test:frontier` exercise the offline builds.
- `npm run test:site` builds the public site, checks the old URLs and verifies a Frontier save and resume. Browser tests use Chrome and Playwright. Install Playwright with `npm install --no-save playwright` or set `PLAYWRIGHT_MODULE` to its entry module.
- `npm run build:castle` creates standalone HTML files in `dist/` for offline use.

## Publishing

GitHub Pages serves the contents of `dist/site` built by `npm run build:site`. The build bundles the 3v3 module graph, artwork, fonts and sound effects. The site root and retired game links forward to the existing 3v3 URL, preserving the query string and fragment.

Clickstrike, the original campaign and the 1v1 duel remain in source for offline comparisons and regression tests. Their playable pages and the legacy soundtrack are excluded from the public build.

## License

[MIT](LICENSE). Third-party notices are available under **How to play → Credits**. The legacy music in this repository is for personal use in this project.
