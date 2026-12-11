# Castle Strike | The King's Crossing

[Play on GitHub Pages](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/). Choose Dawn Alliance or Ironclad Horde and break the opposing castle in a solo skirmish against an AI commander.

## Launch

Run commands from the repository root. Use Node 22 or newer.

- **Offline** — Run `npm install` once and `npm run build:castle` after source changes. Open `dist/Castle-Strike.html` directly in a browser. You can copy just this file to another computer. Art, fonts, effects, combat code and credits are embedded. The campaign music playlist is excluded.
- **Development** — Run `npm start` and visit [the skirmish](http://localhost:4173/games/castlestrike/skirmish/). The source uses ES modules and needs a static server. The original campaign and the hall remain at their usual addresses.
- **Resume** — The game saves locally after orders, periodically during battle and on leaving the page. Use Continue in the same browser at the same location. File storage depends on browser settings. Moving the HTML file or switching between file and server can start a separate save. Starting over requires confirmation. A completed match clears only the skirmish save.

## First match

1. Choose a faction and difficulty, then New skirmish. You have 240 gold. Select Barracks and Range in sequence. The first two suggested plots are neighbors. Rear plots hold three troops, other plots hold two. Gate plots boost the corresponding tower's attack by 25%.
2. Begin battle. Your two starting guards head to the bridge. The buildings train automatically. Horizontal or vertical frontline and backline neighbors train 15% faster. A second neighbor does not stack this bonus.
3. March early to save a losing fight, or wait until 0:21 for the first escorted group with this opening. March sends every ready troop. The gate reopens six seconds later. Full buildings stop training. Escort needs at least four troops, including a frontliner and a ranged or siege unit. It shields each frontliner for up to 100 damage or 22 seconds.
4. Every ten seconds each side gains a guard and 50 gold. Holding the bridge earns another five. At 0:40 you can afford siege. Watch the enemy's latest march and choose whether to build more frontline troops first.
5. Select a building after its ready troops march. Drill adds 35% to base training speed. Veterans adds 35% health and damage. Each refit takes the building offline for one base training cycle. Salvage returns 70% during combat and removes that plot's reserves. Before battle, you can move, swap or reclaim the full price.
6. After losing a tower you can call the Watch once. Four guards defend your side for 26 seconds. At 12 minutes both castles begin taking continuous damage. Holding the bridge slows the damage to your castle. Rematch repeats the starting seed so you can try a different plan.

## Controls

| Input | Action |
| --- | --- |
| Click or tap a plot, then a card | Build, inspect or refit |
| 1 through 6 | Select a plot |
| M | Begin battle or march |
| Space | Pause or resume |
| Click or tap a fighter | Show live health and attack |
| Wheel, pinch or zoom buttons | Change view |
| Right-drag or swipe | Pan |
| Center button | See both castles |
| ? | Open the field guide |

## Test and extend

- `npm test` runs simulation tests including preparation, timing, tower bonuses, Escort, Watch, save validation, replay and an AI victory.
- `npm run test:skirmish` builds the offline page and runs Playwright with Chrome. Install Playwright with `npm install --no-save playwright` or point `PLAYWRIGHT_MODULE` to its entry module. Set `BROWSER_EXECUTABLE` to use a specific Chromium executable.
- `muster.js` owns the skirmish economy, command validation, opponent and training rules. Combat runs on the shared engine in 100 ms steps. Human commands are recorded with their tick. Replay uses the same faction, difficulty, seed and command sequence. Camera, speed and pause are local controls. Networking and a second human commander are future work.
- `district.js` draws the player's training buildings and reserves. `app.js` connects the menu, battlefield, input and the isolated `castle-strike-skirmish-v1` save. The grid remains usable when WebGL is unavailable.
