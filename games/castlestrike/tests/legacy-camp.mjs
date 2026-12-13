// Reconstruct the old three-row grid and team mines for short, first-wave fixtures.
export function legacyCamp(game,version){
  const s=JSON.parse(game.serialize()),m=s.muster;
  m.version=version;
  for(const b of s.structures)if(b.kind==='tower')b.z=Math.sign(b.z)*7;
  m.mines={player:m.leaders[0].mines,enemy:m.leaders[3].mines};
  for(const [i,l] of m.leaders.entries()){
    const slots=Array(15).fill(null);
    const oldIndex=j=>[0,1,2,2,3,4][j%6]+(j<12?0:j<36?5:10);
    l.slots.forEach((p,j)=>{
      if(!p)return;
      if(slots[oldIndex(j)])throw Error('Fixture does not fit in a legacy yard');
      slots[oldIndex(j)]=p;
    });
    for(const u of s.units.filter(u=>u.commander===i)){
      u.slot=oldIndex(u.slot);u.rankZ=(Math.floor(u.slot/5)-1)*3;
    }
    if(!i)for(const e of m.log)for(const key of ['slot','to'])if(key in e)e[key]=oldIndex(e[key]);
    delete l.keep;delete l.mines;
    l.slots=slots;
  }
  return s;
}
