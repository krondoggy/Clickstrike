# Castle Strike | The King's Crossing

[Play 3v3 on GitHub Pages](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/). Join Rowan and Vale against three enemy commanders. Each commander fields their own faction. Both teams fight along one wide road. Each side defends two forward towers, two inner towers and one shared castle. Each commander has a separate formation and treasury. **Full map** shows all three friendly camps. Enemy formations stay hidden until their troops march.

## Frontier 3v3 playtest

Choose **Frontier** in the Mode row, then **New 3v3 Frontier**. The local [Frontier menu](http://localhost:4173/games/castlestrike/skirmish/?mode=frontier) and the offline file `dist/Castle-Strike-Frontier.html` open it directly. Frontier has a separate save. Skirmish keeps its existing gold income and mine upgrades.

The first wave marches automatically after **35 seconds** of game time, even if your formation is empty. Choose a troop card to open the formation and place it before the countdown ends. Your allies march 35 and 70 seconds after you. Your next turn is 105 seconds after your first.

Each of the six commanders has a base measuring 96 by 60 meters behind the formation yard. Two mine entrances and a forest sit roughly 50 meters behind the keep. All six commanders start with **300 gold, 100 lumber and zero peasants**. Select the keep, either resource site or press **K** to hire a miner or woodcutter. Each costs **75 gold**, with room for ten peasants. Until you hire one, the keep reserves 75 of your starting gold so you can always start gathering. You can refund the last hire until that peasant delivers a load or the first wave marches, whichever comes first.

Open **Peasants** to hire workers, change jobs with **+** and **−**, or improve the mine and sawmill. Switch to **Keep upgrades** to unlock the Armory and Academy.

The timer, workers and battles keep running while you visit the keep, Armory or Academy. The balances, countdowns and purchase buttons update as deliveries arrive. After the opening countdown, use **Space** or **Pause** to stop the clock.

### Funding your army

Each peasant walks out, gathers for three seconds and carries the load home. A round trip takes 19 to 23 seconds. **You can spend a load only after it reaches the keep.** Press **B** to visit the base, then tap a mine or the forest to reassign one peasant for free. Workers finish their current delivery before changing jobs. Select **Formation** to return to your troops.

Your first miner earns about 24 gold per minute. It takes ten trips (about 3 minutes and 19 seconds) to recover the 75 gold you paid. A woodcutter hired first brings back about 19 lumber per minute. The forecast counts deliveries due **before your next march**, including queued job changes. A load arriving exactly as you march is too late to spend on that wave. The forecast excludes the separate bridge bonus of 4 gold every 10 seconds.

Each keep tier unlocks one rank at both the Mine and Sawmill. Buy ranks separately, in order. Each rank adds two to every matching load delivered for the rest of the match, including loads already on the way home.

| Rank | Mine upgrade | Gold per miner trip | Sawmill upgrade | Lumber per cutter trip |
| --- | --- | ---: | --- | ---: |
| Base | No upgrade | 8 | No upgrade | 7 |
| I | 100 gold + 50 lumber | 10 | 60 gold + 30 lumber | 9 |
| II | 180 gold + 100 lumber | 12 | 100 gold + 60 lumber | 11 |
| III | 270 gold + 160 lumber | 14 | 145 gold + 95 lumber | 13 |

Try hiring one miner and placing a Sun Guard and a Skylark. That leaves 15 gold and 35 lumber before deliveries. Recruits cost both resources once and march again for free. Dismissing a troop refunds both resources in full before the first wave and 75% rounded down afterward. AI commanders pay for their own workers and upgrades. Continuing a match from an older version keeps the existing crew and uses the new delivery rates. Start a new Frontier match to play from zero peasants.

## Formations and bases

Your formation table sits behind the shared castle. Drag a troop card onto the table, or choose a card and click or tap any open spot. Position up to 48 troops. The right edge faces the enemy. Each ring shows the space that troop needs on the march. Rings can touch, even in the same guide square. A red cross means the footprints overlap.

Put a frontliner near the gold edge and a ranged unit behind it. Stagger a second line, leave a gap between squads to limit splash damage, or send a group down one flank. Troops keep their spacing on a clear march, close on nearby enemies, then regroup when the road clears.

Drag a troop or tap it and then tap its destination. Drop it on another troop to swap if both fit. Use the arrow keys for fine adjustments and hold Shift to take larger steps. **Grid** toggles the guide without snapping. **Tokens** switches between models and portraits. **Undo** and **Redo** reverse moves, swaps and pre-battle recruitment. Once battle starts, changes affect your next wave. Open **My base** to focus on the buildings behind the table. Select **Formation** to return.

Each commander buys their own mines and keep tiers. Select the keep or press **K** to preview the next tier and its recruits. Selecting a locked card also opens that preview. A keep purchase immediately opens its building. Only the team's shared castle counts toward victory.

| Tier | Skirmish cost | Frontier cost | New recruits | Training |
| --- | --- | --- | --- | --- |
| Keep I | Starting tier | Starting tier | Four core units | Base specials and individual promotions |
| Keep II | 320 gold | 320 gold + 50 lumber | Four advanced units | Armory for damage, health and attack speed |
| Keep III | 540 gold | 540 gold + 100 lumber | Flyer and hero | Academy for special upgrades |

## Veterans

Select a recruit in camp and promote it to Rank II. Choose **Evolve** and pick one of two permanent paths for that individual troop. The price includes the Rank III promotion. For example, a Sun Guard can become a Royal Sentinel with stronger armor and an allied shield, or a Dawnblade with higher attack and a two-target cleave. Other copies can choose independently. Rank II adds metal trim and Rank III adds gold and path colors. The guide shows the selected troop's gear. Older Rank III recruits can choose a path for free.

A solid gold ring shows attack range. Dashed rings show nearby effects. Camp rings use the distances between troops when they deploy. Select **Record** to see the range key, kills, damage, healing and shield hits. A fighter's record covers its current deployment. A recruit in camp keeps its record across marches, moves and promotions. Selling the recruit ends that record. Old saves start collecting history when first resumed.

The shield between the castles shows the current wave. The countdown beside it turns amber with ten seconds left before the next wave. Your own march time appears separately. Press **Tab** or tap the shield or countdown to compare all six commanders without stopping the battle. Enemy army value, income and training reflect the last march. Army value includes promotions. Damage counts actual health removed, including damage to structures. Absorbed damage includes both health lost and shield hits. Summons contribute damage but their deaths do not award kills. Towers and castles receive no commander credit.

After the match, **Full battle report** shows the most valuable commander, the strongest troop type under one commander, damage per 100 net gold spent, cumulative damage by wave and the times defenses fell. Scores add damage dealt, health restored and half the damage absorbed.

## Reading the battle

Select an occupied formation square to see the troop's stats for its next march, including promotions, training and formation bonuses. Click a friendly or enemy fighter on the road to track its current health, shields, combat effects and special cooldown. You can also pause with **Space** and inspect the field. Attack and DPS reflect ordinary hits before target armor and matchup bonuses.

Click the stats panel to open the unit guide for that fighter. Select **← Recruits** or press **Esc** to return to the cards. While placing a recruit, **View stats** opens its guide without spending gold.

The camera follows the opening march and frames both front lines when they meet. Tap or drag along the narrow lane map to jump to a fight. The small towers show which defenses still stand. Select **Follow** to return to automatic tracking. The bronze bridge emblem fills blue or red as control shifts. When both sides occupy the bridge, the meter turns gold and freezes. Neither side earns the bridge bonus until the fight is decided. Summons can contest the crossing, but regular troops must capture it. An empty crossing keeps its progress and owner. Fire and smoke mark heavily damaged defenses.

In formation view, choose a recruit and move the pointer to preview placement bonuses. A star marks a bonus at the current position. A shield marks Sunwall protection and orange chevrons show Pack Hunt. Purple hearts show Soul Harvest range at launch. Green hearts indicate Wild Bloom range and gold shields indicate Last Vow range. Battle movement can change that distance. **Repeat** or holding Shift leaves the same troop selected after purchase while you can afford more. Card badges show how many copies you have in formation.

During combat, open **Scout** to review an enemy commander's last wave. Select a troop for its abilities and counters. The suggested response uses your own faction and unlocked units. Selecting it takes you to the board. You spend gold when you place the troop. Existing saves collect reports starting with the next deployment.

Turn off **Combat text** in Battle effects to hide damage, healing and special names. The full map and reduced motion mode omit this text. At the end of the game, the report counts actual deployments by all six commanders and excludes summoned guards.

## Training unit skills

Every recruited troop has a special in addition to its normal attacks and faction traits. It casts automatically after the first attack, then again when its cooldown ends and it has a target in range. Siege specials can hit buildings. Summoned guards cannot cast.

At Keep III, select a troop in camp and press **G** to train that unit. You can also open the **Academy** to browse all ten specialties. **Preview** opens the model and plays the cast. Closing the guide returns you to the Academy.

A unit begins with its base skill. Three upgrades increase its power, with a higher gold cost each time. Training belongs to your commander for this match, follows the unit type even if you dismiss it, and applies to every copy you deploy from your next wave onward. For example, 100 gold raises every future Sun Guard's Shieldbreaker from 29 to 43 base damage. Troops already fighting keep their original stats. Each AI commander trains independently. The **Armory** offers six levels each of health, damage and attack speed.

## Choose an army

**Auto** puts all six factions in play, one for each commander. You can choose either or both allies yourself, including duplicates. Automatic picks draw from the remaining armies. **Unit guide** shows all 60 cards before play. During a match, tap **Units** to browse them without spending gold. **View counter** takes you to a unit that can exploit the selected troop’s weakness.

| Faction | What changes in battle | Opening formation for 300 gold |
| --- | --- | --- |
| Sunward | Sunwall shields ranged, magic, support and siege troops directly behind infantry. Each shield absorbs up to 70 damage in 41 seconds. | Put a Sun Guard in front of a Skylark and a Pikeguard in the next row. |
| Cinderclan | Pack Hunt grants 15% faster attacks to every member of a top or bottom row with at least two troops. | Put two Ashfangs ahead of a Dartling in one outer row. |
| Veilbound | Soul Harvest heals allies within 6 meters for 32 HP on a permanent death. Summons and the first Boneguard revival do not trigger a heal. | Place a Boneguard ahead of a Soulbinder. The summons buy time for the next wave. |
| Briarwild | Wild Bloom heals the most wounded ally within 6 meters for 30 HP after each special. | Place an Oakheart in front of a Druid. The Druid can clear poison while the Oakheart holds enemies in place. |
| Stormkin | Conduction arcs offensive specials to one additional enemy within 4 meters of the target for 22 magic damage. | Put a Shaman behind a Crag guard. Aim for the busiest row to hit clustered enemies. |
| Oathbound | Last Vow gives the two most wounded allies within 5 meters of a fallen troop a 50 HP shield for 5 seconds. | Place a Vigil beside a Paladin to keep the front rank alive. |

At Keep II, the tenth card gives every faction a specialist. Sunward gets the Engineer, Cinderclan the Drummer and Veilbound the Reaper. Briarwild gets the Sporecap, Stormkin the Raincaller and Oathbound the Inquisitor.

## Inspect a 3D unit

Open **Unit guide** before a match or **Units** during play. Choose **Idle**, **March**, **Attack**, or **Special** to preview the battlefield model. Select **Special** to hear its sound, then switch portraits to compare moves. Drag across the figure or focus it and use the left and right arrow keys to turn it. During a fight, select a friendly or enemy troop and press **View 3D model** to inspect it with its team colors. The guide pauses combat while it is open.

**Bridge view** zooms in on the crossing. Use the mouse wheel or the plus and minus controls to adjust the camera.

## First match

1. Choose your faction, difficulty and **New 3v3 skirmish**. You have 300 gold. Select a card, then a spot in camp. The enemy approaches from the right. Try one of the opening formations above.
2. A turquoise shield marks Sunwall protection. Orange chevrons show an active Cinderclan pair. Move or swap troops before the next deployment to change their bonuses.
3. Choose **Begin battle**. You and Magnus march first. Rowan and Rook follow at 0:35, then Vale and Ash at 1:10. Your next turn starts at 1:45. Survivors stay on the field. If space runs low, front ranks deploy first.
4. Watch the bridge meter. Controlling the crossing gives every commander on your team four extra gold per payday. Troops must attack defenses to damage them. Waves continue until a castle falls.
5. Use **Edit formation** to change the next wave. Tap a troop and its destination to move or swap, or drag it across camp. Select a troop to promote it twice for an extra 32% of base health and damage per rank. Dismissals refund all spending before launch and 75% afterward. Recruits unlock when you upgrade your keep.
6. A rematch uses the same starting seed and ally picks. Try changing which row carries your strongest troops.

## Skirmish gold

You earn 40 gold every ten seconds and another four when you control the crossing. Select a marked deposit or its mine button to build. Tap a mine again before the first wave for a full refund. Once battle begins, the same button adds a second level. Both sites are safe and pay their owner. Each AI commander buys and upgrades mines separately.

| Site | Build | Upgrade | Income per 10 seconds |
| --- | ---: | ---: | ---: |
| Gold mine | 120 | 185 | 7 per level |
| Deep mine | 155 | 220 | 13 per level |

## Controls

| Input | Action |
| --- | --- |
| 1–9 or troop card | Choose a recruit |
| Click or tap in camp | Place, select, move or swap a troop |
| Grid | Show or hide guide lines |
| Tokens | Switch between models and portrait markers |
| Arrow keys | Nudge the selected troop. Shift increases the step size. |
| Ctrl+Z / Ctrl+Y | Undo or redo a formation change |
| Full map | See both castles and all three friendly camps |
| Your camp banner | Return to your formation |
| R | Open the Scout report |
| Shift while placing | Repeat the selected recruit |
| K | Inspect and upgrade your keep |
| G | Open upgrades for your current tier |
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
- Run `npm run build:castle` to create `dist/Castle-Strike.html` and `dist/Castle-Strike-Duel.html`. Each is independently playable offline. Open the duel file directly for 1v1. Credits are available under **How to play** in 3v3. Art, fonts, sound effects, game code and credits are embedded.
- Continue in the same browser at the same location. The game saves after orders, during battle and on leaving the page. Existing 3v3 saves retain their troops, funds and purchases. Each captain inherits the old team mines. The game assigns the keep tier needed for previously recruited units and paid research. Older teams keep their previous faction for all three commanders. Start a fresh game to mix factions. Finishing a match clears only that mode's save.
- `npm test` runs the simulation suite. `npm run test:skirmish` builds and checks both offline games in Chrome. Install Playwright with `npm install --no-save playwright` or point `PLAYWRIGHT_MODULE` to its entry module. Set `BROWSER_EXECUTABLE` for a specific Chromium executable.
- In 3v3, `armies.js` defines faction traits and troop profiles. The additional troops share data in `src/recruits.js` with the renderer. `cards.js` renders the recruitment cards and unit guide. `lineup.js` handles the rules, AI and recorded commands. `war.js`, `theatre.js` and `score.js` handle input, rendering and audio. The shared engine advances in 100 ms steps. The 3v3 save key is `castle-strike-teams-v1`. Games run locally with one human player.

## 1v1 Manual March

[Play the duel](https://krondoggy.github.io/Clickstrike/games/castlestrike/skirmish/duel.html). This mode retains its existing `castle-strike-skirmish-v1` save, training buildings, Escort and manual wave releases. Use M to march and Space to pause.

1. Choose a faction and difficulty, then New skirmish. You have 240 gold. Select Barracks and Range in sequence. The first two suggested plots are neighbors. Rear plots hold three troops, other plots hold two. Gate plots boost the corresponding tower's attack by 25%.
2. Begin battle. Your two starting guards head to the bridge. The buildings train automatically. Horizontal or vertical frontline and backline neighbors train 15% faster. A second neighbor does not stack this bonus.
3. March early to save a losing fight, or wait until 0:21 for the first escorted group with this opening. March sends every ready troop. The gate reopens six seconds later. Full buildings stop training. Escort needs at least four troops, including a frontliner and a ranged or siege unit. It shields each frontliner for up to 100 damage or 22 seconds.
4. Every ten seconds each side gains a guard and 50 gold. Holding the bridge earns another five. At 0:40 you can afford siege. Watch the enemy's latest march and choose whether to build more frontline troops first.
5. Select a building after its ready troops march. Drill adds 35% to base training speed. Veterans adds 35% health and damage. Each refit takes the building offline for one base training cycle. Salvage returns 70% during combat and removes that plot's reserves. Before battle, you can move, swap or reclaim the full price.
6. After losing a tower you can call the Watch once. Four guards defend your side for 26 seconds. At 12 minutes both castles begin taking continuous damage. Holding the bridge slows the damage to your castle. Rematch repeats the starting seed so you can try a different plan.
