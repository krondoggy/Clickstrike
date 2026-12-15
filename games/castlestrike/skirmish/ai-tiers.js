// Ranked vs AI opponents. Every commander starts at the Squire, and beating
// the highest unlocked tier opens the next one. Each tier counts as a rival
// of its own rating, so a win against a stronger AI is worth more. edge
// speeds up the AI's decisions and adds income.
export const AI_TIERS = [
  {name:'Squire',    difficulty:'normal', edge:0, rating:850,  blurb:'Learns the ropes with you.'},
  {name:'Knight',    difficulty:'hard',   edge:0, rating:1000, blurb:'Full-strength AI with sharp timing.'},
  {name:'Warlord',   difficulty:'hard',   edge:1, rating:1150, blurb:'Thinks faster and earns 10% more gold.'},
  {name:'Tyrant',    difficulty:'hard',   edge:2, rating:1300, blurb:'Relentless, with 20% more gold.'},
  {name:'Conqueror', difficulty:'hard',   edge:3, rating:1450, blurb:'Near-instant reactions and 30% more gold.'},
  {name:'Emperor',   difficulty:'hard',   edge:4, rating:1600, blurb:'The final crown. 40% more gold.'},
];
// Bot decision delay in ticks, and gold income bonus, for each edge level.
export const EDGE_THINK = [8, 6, 5, 4, 3];
export const EDGE_INCOME = [0, .1, .2, .3, .4];
// top is the strongest tier a commander has beaten, or -1 for none.
export const unlockedTier = top => Math.min(Math.max(top, -1) + 1, AI_TIERS.length - 1);
