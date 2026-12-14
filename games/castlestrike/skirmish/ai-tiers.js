// Ranked vs AI opponents. The arena picks the tier closest to a player's
// rating, and each tier counts as a rival of that rating, so a win against
// a stronger AI is worth more. edge speeds up decisions and adds income.
export const AI_TIERS = [
  {name:'Squire',  difficulty:'normal', edge:0, rating:850},
  {name:'Knight',  difficulty:'hard',   edge:0, rating:1000},
  {name:'Warlord', difficulty:'hard',   edge:1, rating:1150},
  {name:'Tyrant',  difficulty:'hard',   edge:2, rating:1300},
];
// Bot decision delay in ticks, and gold income bonus, for each edge level.
export const EDGE_THINK = [8, 6, 5];
export const EDGE_INCOME = [0, .1, .2];
export function tierFor(rating) {
  let best = 0;
  for (let i = 1; i < AI_TIERS.length; i++) {
    if (Math.abs(AI_TIERS[i].rating - rating) < Math.abs(AI_TIERS[best].rating - rating)) best = i;
  }
  return best;
}
