import * as THREE from '../vendor/three.module.js';
import { part, bake } from '../src/model-parts.js';
import { figureMaterial } from '../src/unit-finish.js';
import { works } from './board.js';

const sides=[-1,1],quarter=Math.PI/4;
const iron='#322c3c',shade='#736773',stone='#b3a391',ivory='#eddbb6',oak='#663b27',wood='#ba7740';
const brass='#b77530',gold='#f8bd4c',fire='#ff6814',amber='#ffbd3b',crystal='#60f5ff';
const west={eave:'#162854',tile:'#245bb8',ridge:'#428df4'};
const east={eave:'#56172e',tile:'#b52037',ridge:'#ef4931'};
const box=(p,...args)=>part(p,'box',...args);
const drum=(p,c,x,y,z,w,h)=>part(p,'drum',c,x,y,z,w,h,w);
const hip=(p,c,x,y,z,w,h,d=w)=>part(p,'pyramid',c,x,y+h/2,z,w*Math.SQRT2,h,d*Math.SQRT2,0,quarter);

function foundation(p,size){
  box(p,iron,0,.08,0,size,.32,size);
  box(p,shade,0,.23,0,size-.34,.18,size-.34);
  const w=size/5;
  for(const d of sides)for(let i=-2;i<=2;i++){
    box(p,i%2?stone:'#9e8f80',i*w,.28,d*(size-.58)/2,w-.04,.25,.55);
    if(Math.abs(i)<2)box(p,stone,d*(size-.58)/2,.28,i*w,.55,.25,w-.04);
  }
}

function stairs(p,z,width){
  for(let i=0;i<3;i++)box(p,i===2?ivory:stone,0,.04+i*.19,z-i*.32,width-.17*i,.24,.39);
}

// The two building sites already have their final footprints. Idle masonry,
// folded canvas and stacked materials give way to lit windows on unlock.
function forgeSite(p){
  foundation(p,5.6);
  for(const d of sides){
    for(const e of sides){
      const x=d*2.31,z=e*2.23,h=e<0?2.81:1.59;
      box(p,oak,x,h/2,z,.35,h,.35);
      box(p,wood,x,h,z,.36,.13,.36);
      box(p,iron,x,h-.22,z,.41,.19,.41);
    }
    box(p,wood,d*2.32,.98,0,.2,.23,4.25);
    box(p,oak,d*2.32,.96,0,.25,.24,4.11,-.25);
    box(p,d<0?shade:stone,1.55*d,.71,-.78,1,1,1.27);
    box(p,stone,1.55*d,1.3,-.78,1.18,.27,1.47);
    for(let j=0;j<3;j++)box(p,j%2?wood:oak,1.62*d,.51+j*.21,1.14,.89,.19,1.56);
    box(p,'#ab6542',d*1.14,2.53,-1.96,2.26,.14,1.65,.31);
  }
  box(p,oak,0,2.56,-2.31,5.21,.25,.3);
  box(p,wood,0,2.25,-1.16,4.68,.2,.18);
  box(p,iron,0,.51,-.08,2,.35,2.68);
  for(let j=0;j<4;j++)box(p,shade,0,.76,.91-.66*j,1.56,.26,.56);
  box(p,oak,0,.89,2.26,4.5,.28,.19);
  box(p,wood,0,1.31,2.28,4.5,.22,.21);
}

function academySite(p){
  drum(p,iron,0,.12,0,6,.38);
  drum(p,stone,0,.36,0,5.66,.21);
  drum(p,'#544c66',0,.49,0,4.86,.16);
  part(p,'band',brass,0,.61,0,2.81,2.81,1.46,Math.PI/2);
  for(const d of sides){
    for(const e of sides){
      const x=1.78*d,z=1.65*e,h=e<0?1.86:1.07;
      drum(p,shade,x,.5,z,1.23,.39);
      drum(p,stone,x,h/2+.43,z,.88,h);
      drum(p,ivory,x,h+.48,z,1.05,.22);
    }
    box(p,oak,d*2.42,1,0,.22,.24,3.51,.24);
    box(p,'#74618f',d*1.78,2.06,-1.06,1.08,.1,1.44,.52);
    box(p,brass,0,.6,0,.23,.08,3.65,0,d*quarter);
  }
  drum(p,brass,0,.68,0,1.14,.18);
  hip(p,'#9893ba',0,.78,0,.68,.42);
  stairs(p,3.23,2.66);
}

function turret(p,x,z,h,roof,spire){
  drum(p,shade,x,.57,z,1.62,.76);
  drum(p,stone,x,(h+.72)/2,z,1.42,h-.72);
  drum(p,ivory,x,.97,z,1.51,.15);
  for(const d of [-1,0,1]){
    const a=d*quarter,face=(c,r,w,height)=>
      box(p,c,x+Math.sin(a)*r,h-.73,z+Math.cos(a)*r,w,height,.08,0,a);
    face(iron,.662,.31,.84);
    face(amber,.713,.14,.56);
  }
  drum(p,shade,x,h-.11,z,1.64,.21);
  drum(p,ivory,x,h+.07,z,1.79,.2);
  if(spire){
    drum(p,gold,x,h+.24,z,1.98,.16);
    part(p,'spire',roof.tile,x,h+1,z,2.15,1.46,2.15);
    part(p,'spire',roof.ridge,x,h+1.59,z,1.42,1.39,1.42);
    part(p,'rock',gold,x,h+2.32,z,.38,.58,.38);
  }else{
    drum(p,roof.eave,x,h+.22,z,1.35,.13);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      box(p,ivory,x+.67*Math.sin(a),h+.39,z+.67*Math.cos(a),.47,.52,.42,0,a);
    }
  }
}

function hall(p,level,trim,roof){
  foundation(p,6.41);
  box(p,stone,0,1.84,-.43,5.37,3.13,3.97);
  box(p,shade,0,.76,-.43,5.68,.77,4.21);
  box(p,ivory,0,1.21,-.43,5.79,.18,4.32);
  // Set the roof back to keep the arched gate and split doors readable
  // from above. The low flanking battlements gain spires at the final tier.
  box(p,roof.eave,0,3.08,-.46,6.13,.32,4.54);
  box(p,gold,0,3.27,-.46,6.22,.14,4.64);
  for(let i=0;i<3;i++){
    const w=6.29-i*1.42;
    hip(p,i===1?roof.ridge:roof.tile,0,3.35+i*.55,-.46,w,w*.34,w*.75);
  }
  box(p,ivory,0,1.91,2,2.97,3.14,1.43);
  part(p,'arch',shade,0,1.7,2.76,2.46,2.99,.21);
  part(p,'arch',iron,0,1.63,2.85,2.06,2.74,.21);
  part(p,'arch',oak,0,1.63,2.97,1.7,2.29,.12);
  box(p,iron,0,1.65,3.05,.09,2.16,.08);
  for(const y of [.95,1.97])box(p,iron,0,y,3.06,1.73,.14,.1);
  for(const d of sides){
    box(p,wood,.39*d,1.55,3.04,.56,1.79,.05);
    part(p,'rock',gold,d*.22,1.46,3.14,.22,.24,.13);
    box(p,iron,d*1.25,2.08,2.96,.34,.74,.39);
    part(p,'rock',amber,d*1.25,2.29,3.15,.35,.6,.33);
    turret(p,2.17*d,1.86,3.04,roof,level>=3);
    if(level>=2)turret(p,2.22*d,-1.51,3.96,roof,true);
    else{
      box(p,ivory,d*2.58,2.23,-2.28,.61,1.68,.61);
      hip(p,gold,d*2.77,3.41,-2.45,.51,.61);
    }
  }
  stairs(p,3.69,2.68);
  box(p,roof.eave,0,3.4,2.02,3.23,.25,1.89);
  hip(p,roof.ridge,0,3.5,2.03,3.31,1.34,2.04);
  hip(p,roof.tile,0,4.01,2.04,2.51,1.08,1.61);
  // Tilt the crest up toward the player, in front of the portico.
  part(p,'shield',gold,0,3.69,3.04,1.25,1.08,.19,-.48);
  part(p,'shield',roof.eave,0,3.75,3.13,1,.88,.14,-.48);
  part(p,'rock',trim,0,3.81,3.22,.57,.73,.36,-.48);
  if(level===3){
    drum(p,ivory,0,5.39,-.46,1.92,1.04);
    for(let j=-1;j<=1;j++){
      const a=j*quarter;
      box(p,iron,.9*Math.sin(a),5.52,.9*Math.cos(a)-.46,.43,.71,.11,0,a);
      box(p,amber,.98*Math.sin(a),5.52,.98*Math.cos(a)-.46,.2,.53,.08,0,a);
    }
    drum(p,gold,0,5.99,-.46,2.18,.23);
    part(p,'spire',roof.ridge,0,6.61,-.46,2.51,1.11,2.51);
  }
  // Bring the high standard forward to clear the last cottage in projection.
  const y=level===3?7.53:6.21,z=level===3 ? .18 : -.46;
  box(p,brass,0,y-.46,z,.13,2.24,.13);
  part(p,'rock',gold,0,y+.73,z,.31,.54,.32);
  part(p,'sail',trim,.07,y,z,2.01,1.46,.13,-.24);
  box(p,roof.eave,.69,y-.14,z+.15,.51,.51,.07,-.24,0,quarter);
}

function armory(p){
  foundation(p,5.7);
  box(p,oak,0,1.62,-.36,4.87,2.69,3.68);
  box(p,shade,0,.68,-.32,5.19,.81,4.21);
  box(p,iron,0,2.96,-.36,5.55,.25,4.23);
  hip(p,'#9a3225',0,3.08,-.36,5.71,1.78,4.34);
  hip(p,'#dd5f25',0,3.64,-.36,4.38,1.49,3.51);
  box(p,brass,0,4.93,-.36,2.16,.26,.35);
  // A pair of iron-bound stacks with glowing mouths above the copper roof.
  for(const d of sides){
    const x=d*1.72,h=d<0?5.83:5.13;
    box(p,'#855048',x,h/2,-.99,1.13,h,1.19);
    for(const y of [h-.94,h-.11])box(p,iron,x,y,-.99,1.4,.33,1.46);
    box(p,brass,x,h+.1,-.99,1.45,.14,1.54);
    box(p,iron,x,h+.18,-.99,1.12,.09,1.21);
    box(p,fire,x,h+.24,-.99,.84,.08,.92);
    box(p,amber,x,h+.29,-.99,.49,.06,.49);
    box(p,wood,x,1.9,1.56,.42,2.81,.45);
    box(p,iron,x,1.38,1.57,.56,.21,.55);
    box(p,iron,x,2.57,1.57,.56,.21,.55);
    box(p,stone,d*1.32,1.61,2.03,.58,2.54,.87);
    box(p,shade,d*1.32,.75,2.03,.78,.81,1.14);
  }
  box(p,stone,0,2.62,1.83,2.97,1.45,1.11);
  part(p,'arch',iron,0,1.66,2.35,2.54,2.58,.37);
  part(p,'arch',fire,0,1.51,2.57,1.94,2.17,.1);
  part(p,'arch',amber,0,1.29,2.66,1.46,1.64,.09);
  for(let j=-2;j<=2;j++)box(p,iron,j*.39,1.14,2.78,.14,1.43,.12);
  box(p,iron,0,.53,2.69,2.25,.32,.59);
  box(p,iron,0,3.34,2.1,3.72,.31,1.35);
  box(p,brass,0,3.54,2.12,3.84,.17,1.41);
  box(p,iron,0,3.87,2.02,1.96,.54,.89);
  for(let j=0;j<8;j++){
    const a=j*quarter;
    box(p,brass,Math.sin(a)*.82,3.79+Math.cos(a)*.73,2.72-Math.cos(a)*.38,.28,.46,.31,-.48,0,-a);
  }
  part(p,'torus',gold,0,3.79,2.76,1.38,1.38,1.38,-.48);
  part(p,'drum',iron,0,3.79,2.76,1.06,.33,1.06,Math.PI/2-.48);
  part(p,'rock',gold,0,3.9,2.99,.57,.51,.39);
}

function academy(p){
  const plum='#51358b',violet='#8b64d2';
  drum(p,iron,0,.14,0,6,.43);
  drum(p,stone,0,.43,0,5.68,.29);
  drum(p,ivory,0,.64,0,5.21,.21);
  drum(p,plum,0,1.83,0,4.39,2.25);
  for(let j=0;j<8;j++){
    const a=j*quarter,x=Math.sin(a),z=Math.cos(a);
    part(p,'arch',iron,x*2.06,1.68,z*2.06,j?1:1.59,1.97,.14,0,a);
    part(p,'arch',crystal,x*2.15,1.68,z*2.15,j ? .53 : 1.11,1.53,.08,0,a);
    if(j%2){
      drum(p,ivory,x*2.39,1.88,z*2.39,.92,2.76);
      drum(p,gold,x*2.39,3.21,z*2.39,1.11,.27);
      part(p,'spire',violet,x*2.39,4.04,z*2.39,1.33,1.54,1.33);
      part(p,'rock',gold,x*2.39,4.83,z*2.39,.28,.52,.28);
    }
  }
  stairs(p,3.23,2.36);
  drum(p,gold,0,2.94,0,4.74,.23);
  drum(p,plum,0,3.13,0,4.87,.2);
  part(p,'taper',violet,0,3.55,0,4.71,.82,4.71);
  drum(p,gold,0,3.98,0,3.55,.16);
  drum(p,iron,0,4.12,0,3.36,.16);
  part(p,'torus',crystal,0,4.22,0,2.89,2.89,1.59,Math.PI/2);
}

function astrolabe(p){
  for(const d of sides){
    part(p,'spire',d>0?crystal:'#367abc',0,d*.74,0,1.88,1.48,1.88,d>0?0:Math.PI);
    part(p,'torus',d>0?gold:brass,0,0,0,3.31,3.31,2.41,Math.PI/2+d*.67);
    part(p,'rock',crystal,d*1.66,0,0,.38,.38,.38);
  }
}

// Use the castle's single-pass finish for gilding and lit windows. Bake each
// design once, and share the static geometry across all six districts.
const material=figureMaterial(),designs=new Map();
function design(id,build){
  if(!designs.has(id)){
    const p=[];
    build(p);
    designs.set(id,bake(p,({color})=>({
      metal:color===gold||color===brass?1:0,
      light:color===crystal||color===amber||color===fire?1.18:0,
    })));
  }
  return designs.get(id);
}

export function settlement(scene,camp,trim,sites=works){
  const eastBank=camp.x>0,roof=eastBank?east:west;
  const model=(key,geometry)=>{
    const mesh=new THREE.Mesh(geometry,material),{x,z}=sites[key];
    mesh.position.set(eastBank?-x:x,0,camp.z+z);
    mesh.castShadow=mesh.receiveShadow=true;
    if(sites!==works)mesh.scale.setScalar(key==='hall'?1.5:1.28);
    scene.add(mesh);return mesh;
  };
  const halls=[1,2,3].map(n=>model('hall',design(roof.tile+trim+n,p=>hall(p,n,trim,roof))));
  const smith=model('armory',design('armory',armory)),school=model('academy',design('academy',academy));
  const forgePlot=model('armory',design('forgeSite',forgeSite));
  const schoolPlot=model('academy',design('academySite',academySite));
  const gem=model('academy',design('astrolabe',astrolabe));
  return (keep,t)=>{
    halls.forEach((h,i)=>h.visible=i+1===keep);
    forgePlot.visible=!(smith.visible=keep>=2);
    schoolPlot.visible=!(school.visible=gem.visible=keep>=3);
    gem.position.y=5.73*gem.scale.y+.23*Math.sin(2*t);
    gem.rotation.y=t;
  };
}
