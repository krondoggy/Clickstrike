# Castle Strike | The King's Crossing

[Play 3v3 on GitHub Pages](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/). Join Rowan and Vale in the Dawn Alliance or Ironclad Horde against three enemy commanders. Both teams fight along one wide road. Each side defends two forward towers, two inner towers and one shared castle. Each commander has a separate formation and treasury. **Full map** shows all three friendly camps. Enemy formations stay hidden until their troops march.

## First match

1. Choose your faction, difficulty and **New 3v3 skirmish**. You have 300 gold. Select a card, then a square. The enemy approaches from the right. Try a Dawnshield on the right end of the middle row and a Ranger three spaces behind it. Spend your last 90 on a Pikeman or save for a mine.
2. Infantry protect ranged, magic, support and siege troops behind them in the same row. Each shield absorbs up to 70 damage over the first 30 seconds. A turquoise shield marks covered troops. Riders and flyers move independently and can outrun their protection.
3. Choose **Begin battle**. You and Magnus march first. Rowan and Rook follow at 0:35, then Vale and Ash at 1:10. Your next turn starts at 1:45. Survivors stay on the field. If space runs low, front ranks deploy first.
4. Watch the bridge meter. Controlling the crossing gives every commander on your team four extra gold per payday. Troops must attack defenses to damage them. Waves continue until a castle falls.
5. Use **Edit formation** to change the next wave. Tap a troop and another tile to move or swap, or drag it across the grid. Select a troop to promote it twice for an extra 32% of base health and damage per rank. Dismissals refund all spending before launch and 75% afterward. Flyers unlock at wave 3 and heroes at wave 5.
6. A rematch uses the same starting seed. Try changing which row carries your strongest troops.

## Gold

You earn 40 gold every ten seconds and another four when you control the crossing. Select a marked deposit or its mine button to build. Tap a mine again before the first wave for a full refund. Once battle begins, the same button adds a second level. Each AI wing receives a quarter of the team's combined mine income, rounded down.

| Site | Build | Upgrade | Income per 10 seconds | Risk |
| --- | ---: | ---: | ---: | --- |
| Keep | 120 | 185 | 7 per level | Always pays |
| River | 155 | 220 | 13 per level | Stops while enemies breach the southern approach |

## Controls

| Input | Action |
| --- | --- |
| 1–9 or troop card | Choose a recruit |
| Click or tap a square | Place, select, move or swap a troop |
| Full map | See both castles and all three friendly camps |
| Your camp banner | Return to your formation |
| F | Switch between formation and battle |
| Space | Pause or resume, including while editing |
| Esc | Clear selection |
| Click or tap a fighter in battle | Show live health and attack |
| Wheel, pinch or zoom buttons | Change view |
| Right-drag or swipe | Pan |
| Center button | Restore the default view |
| ? | Open the field guide |

## Launch and test

- Use Node 22 or newer. Run `npm install` and `npm start` from the repository root. Visit [the local skirmish](http://localhost:4173/games/castlestrike/skirmish/).
- Run `npm run build:castle` to create `dist/Castle-Strike.html` and `dist/Castle-Strike-Duel.html`. Each is independently playable offline. Keep both in one folder to use the mode links. Art, fonts, sound effects, game code and credits are embedded.
- Continue in the same browser at the same location. The game saves after orders, during battle and on leaving the page. Existing 3v3 matches keep their troops, funds and remaining health percentages. They gain a pair of inner towers per side and switch to the new rotation based on elapsed time. Finishing a match clears only that mode's save.
- `npm test` runs the simulation suite. `npm run test:skirmish` builds and checks both offline games in Chrome. Install Playwright with `npm install --no-save playwright` or point `PLAYWRIGHT_MODULE` to its entry module. Set `BROWSER_EXECUTABLE` for a specific Chromium executable.
- In 3v3, `lineup.js` handles the rules, AI and recorded commands. `war.js`, `theatre.js` and `score.js` handle input, rendering and audio. The shared engine advances in 100 ms steps. The 3v3 save key is `castle-strike-teams-v1`. Games run locally with one human player.

## 1v1 Manual March

[Play the duel](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/duel.html). This mode retains its existing `castle-strike-skirmish-v1` save, training buildings, Escort and manual wave releases. Use M to march and Space to pause.

1. Choose a faction and difficulty, then New skirmish. You have 240 gold. Select Barracks and Range in sequence. The first two suggested plots are neighbors. Rear plots hold three troops, other plots hold two. Gate plots boost the corresponding tower's attack by 25%.
2. Begin battle. Your two starting guards head to the bridge. The buildings train automatically. Horizontal or vertical frontline and backline neighbors train 15% faster. A second neighbor does not stack this bonus.
3. March early to save a losing fight, or wait until 0:21 for the first escorted group with this opening. March sends every ready troop. The gate reopens six seconds later. Full buildings stop training. Escort needs at least four troops, including a frontliner and a ranged or siege unit. It shields each frontliner for up to 100 damage or 22 seconds.
4. Every ten seconds each side gains a guard and 50 gold. Holding the bridge earns another five. At 0:40 you can afford siege. Watch the enemy's latest march and choose whether to build more frontline troops first.
5. Select a building after its ready troops march. Drill adds 35% to base training speed. Veterans adds 35% health and damage. Each refit takes the building offline for one base training cycle. Salvage returns 70% during combat and removes that plot's reserves. Before battle, you can move, swap or reclaim the full price.
6. After losing a tower you can call the Watch once. Four guards defend your side for 26 seconds. At 12 minutes both castles begin taking continuous damage. Holding the bridge slows the damage to your castle. Rematch repeats the starting seed so you can try a different plan.
