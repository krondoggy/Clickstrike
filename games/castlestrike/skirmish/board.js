// Row-major in the editor, tactical view and save file. Rank 0 is the rear.
// All eight lanes run west to east. The far side mirrors only the X axis.
export const RANKS=6, FILES=8, CAPACITY=RANKS*FILES;
export const KEEP_X=90, OUTER_X=42, INNER_X=76;
export const CAMPS=[{x:-118,z:0},{x:-118,z:-34},{x:-118,z:34}];
export const FILE_SPACING=3.75, ROW_SPACING=3.12;
// Half-widths in world meters. Every file clears the towers and the bridge
// at its actual camp spacing, including the two outermost siege engines.
export const TOWER_Z=13;
export const FIELD=Object.freeze({bridgeZ:15.3,battlefieldZ:16,rowSpacing:ROW_SPACING});
export const YARD_WIDTH=RANKS*FILE_SPACING,YARD_DEPTH=FILES*ROW_SPACING;
export const rankOf=slot=>slot%RANKS;
export const fileOf=slot=>Math.floor(slot/RANKS);
export const isSlot=slot=>Number.isInteger(slot)&&slot>=0&&slot<CAPACITY;
export const direction=i=>i<3?1:-1;
export const previewPosition=(i,slot)=>({
  x:CAMPS[i].x+(rankOf(slot)-(RANKS-1)/2)*FILE_SPACING,
  z:CAMPS[i].z+(fileOf(slot)-(FILES-1)/2)*ROW_SPACING,
});
// Keep the original front-to-back depth and the full width of the camp.
export const position=(i,slot)=>({
  x:direction(i)*(-KEEP_X+8+rankOf(slot)*12.6/(RANKS-1)),
  z:(fileOf(slot)-(FILES-1)/2)*ROW_SPACING,
});
export const advanceOrder=Array.from({length:CAPACITY},(_,n)=>
  (n%FILES)*RANKS+RANKS-1-Math.floor(n/FILES));

// Leave outer files on the flanks and front and back ranks at their old ends.
export function oldSlot(n){
  if(!Number.isInteger(n)||n<0||n>=15)throw Error('Invalid old formation square.');
  return [0,3,7][Math.floor(n/5)]*RANKS+[0,1,2,4,5][n%5];
}
export const works={
  mine0:{x:-151,z:-7},mine1:{x:-151,z:7},
  hall:{x:-143,z:0},armory:{x:-135.5,z:-7},academy:{x:-135.5,z:7},
};
export const MINES=[
  {name:'Gold mine',cost:120,bonus:7,...works.mine0},
  {name:'Deep mine',cost:155,bonus:13,...works.mine1},
];
