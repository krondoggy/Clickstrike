import { part,bakedMesh } from '../src/model-parts.js';
import { works } from './board.js';

const iron='#3a3640',rock='#857a6b',light='#d5c8a8',oak='#693a27',gold='#ffbd50',fire='#ff7731';
const blue='#29578b',slate='#283c54',crystal='#82fafa';

function foundation(p,size){
  part(p,'box',iron,0,.11,0,size,.29,size);
  for(const d of [-1,1])for(let j=-2;j<=2;j++){
    const w=size/5;
    part(p,'box',rock,j*w,.31,d*(size-.6)/2,w-.06,.34,.57);
    if(Math.abs(j)<2)part(p,'box',rock,d*(size-.6)/2,.31,j*w,.57,.34,w-.06);
  }
}
function site(p){
  foundation(p,5.2);
  for(const d of [-1,1]){
    for(const e of [-1,1]){
      part(p,'box',oak,2*d,.84,2*e,.29,1.7,.29);
      part(p,'box',light,2*d,1.69,2*e,.33,.17,.33);
    }
    part(p,'box','#ae7951',0,.93,2*d,4.3,.26,.19);
    part(p,'box',oak,0,.7,2*d,4.3,.34,.19,0,0,.28*d);
    for(let j=0;j<3;j++)part(p,'box',rock,j-1,.46,d*.55,.96,.7,.9);
  }
}
function turret(p,x,z,tint){
  part(p,'taper',light,x,2,z,1.55,4,1.55);
  part(p,'cylinder',iron,x,3.87,z,1.74,.4,1.74);
  part(p,'cone',tint,x,4.99,z,2.16,2.14,2.16);
  part(p,'sphere',gold,x,6.08,z,.41,.41,.41);
  part(p,'box',iron,x,3.05,z+.6,.29,.88,.19);
}
function hall(p,level,trim,roof=blue){
  foundation(p,6.8);
  part(p,'box',light,0,1.76,0,5.15,3.1,4.15);
  part(p,'box',rock,0,.69,0,5.5,.95,4.6);
  for(const d of [-1,1]){
    part(p,'box',oak,d*2.51,1.74,2.03,.32,3.37,.4);
    part(p,'box',oak,d*1.12,1.74,2.12,.27,3.37,.4);
    part(p,'box',iron,d*1.76,2,2.12,.72,1.11,.12);
    part(p,'box',gold,d*1.76,2,2.21,.47,.85,.12);
    for(let k=0;k<5;k++){
      part(p,'box',k%2?roof:slate,0,4.84-k*.43,d*(.33+k*.6),6.43-k*.07,.27,.97,d*.62);
    }
    part(p,'box',gold,d*3,4,d*1.4,.19,.26,3.8,d*.62);
    part(p,'box',oak,d*.48,1.49,2.26,.9,2.44,.21);
    part(p,'box',trim,d*.48,2.83,2.56,1.32,.27,1.45,0,0,-d*.49);
    if(level>=2)turret(p,2.97*d,-1.48,roof);
    if(level>=3)turret(p,2.97*d,1.48,trim);
  }
  part(p,'box',gold,0,5,0,6.52,.26,.27);
  part(p,'box',gold,0,2.97,3.29,.71,.71,.14,0,0,.785);
  part(p,'box',oak,0,6.04,0,.14,2.37,.14);
  part(p,'box',trim,.92,6.52,0,1.8,1.14,.14);
  part(p,'cone',gold,0,7.44,0,.41,.75,.41);
  for(let k=0;k<3;k++)part(p,'box',rock,0,.48-k*.15,2.62+k*.54,2.4,.31,.55);
}
function armory(p){
  foundation(p,5.4);
  part(p,'box',oak,0,1.56,0,4.2,2.65,3.48);
  part(p,'pyramid','#a0402b',0,3.82,0,7,2.44,6.25,0,.785);
  for(const d of [-1,1]){
    part(p,'box',rock,d*1.45,2.35,-.78,1,4.65,1);
    part(p,'box',iron,d*1.45,4.76,-.78,1.24,.39,1.24);
    part(p,'box',fire,d*1.45,4.97,-.78,.87,.12,.87);
    part(p,'box',rock,d*1.25,1.54,1.78,.59,2.76,.82);
    part(p,'box',gold,d*1.25,2.03,2.21,.68,.69,.22,0,0,.785);
  }
  part(p,'box',iron,0,1.42,1.82,2,2,.63);
  part(p,'box',fire,0,1.26,2.24,1.43,1.39,.12);
  part(p,'box',gold,0,1,2.32,1,.78,.12);
  part(p,'box',rock,0,2.68,2,3.65,.42,.61);
  for(let k=-2;k<=2;k++)part(p,'box',iron,k*.34,1.1,2.42,.1,1.27,.12);
}
function academy(p){
  foundation(p,5.4);
  for(let i=0;i<4;i++){
    part(p,'cylinder',i%2?light:slate,0,.54+i*.3,0,5-i*.6,.36,5-i*.6);
  }
  part(p,'cylinder','#655585',0,2,0,3.3,1.75,3.3);
  for(let n=0;n<6;n++){
    const x=1.74*Math.cos(n*Math.PI/3),z=1.74*Math.sin(n*Math.PI/3);
    part(p,'cylinder',light,x,2,z,.4,2.3,.4);
    part(p,'cone',blue,x,3.68,z,.9,1.56,.9);
  }
  part(p,'cylinder',gold,0,3.03,0,3.5,.21,3.5);
  part(p,'torus',crystal,0,3.27,0,3,3,3,Math.PI/2);
}
export function settlement(scene,camp,trim,sites=works){
  const model=(key,build)=>{
    const p=[],{x,z}=sites[key];build(p);
    const mesh=bakedMesh(p);mesh.position.set(camp.x>0?-x:x,0,camp.z+z);
    if(sites!==works)mesh.scale.setScalar(key==='hall'?1.5:1.28);
    scene.add(mesh);return mesh;
  };
  const halls=[1,2,3].map(n=>model('hall',p=>hall(p,n,trim,camp.x>0?'#ae3525':blue)));
  const smith=model('armory',armory),school=model('academy',academy);
  const forgePlot=model('armory',site),schoolPlot=model('academy',site);
  const gem=model('academy',p=>{
    for(const d of [-1,1])part(p,'pyramid',d===1?crystal:'#6096e2',0,d*.7,0,2,1.4,2,d===1?0:Math.PI);
    part(p,'torus',gold,0,0,0,2.8,2.8,2.8,.95);
  });
  return (keep,t)=>{
    halls.forEach((h,i)=>h.visible=i+1===keep);
    forgePlot.visible=!(smith.visible=keep>=2);
    schoolPlot.visible=!(school.visible=gem.visible=keep>=3);
    gem.position.y=5*gem.scale.y+.31*Math.sin(2*t);gem.rotation.y=t;
  };
}
