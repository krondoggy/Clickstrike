import * as THREE from '../vendor/three.module.js';
import { part, bakedMesh } from '../src/model-parts.js';
import { syncInstances } from '../src/combat-effects.js';
import { estate, estates, direction, ESTATE_WIDTH, ESTATE_DEPTH, ESTATE_X } from './board.js';
import { MAX_CREW, workerPose } from './frontier.js';
import { teamSize } from './lineup.js';

const wood='#764024',bark='#553223',cut='#ecbb76',gold='#f5be45';
const noise=i=>{const n=Math.sin(i*72.11+33)*21475;return n-Math.floor(n);};
export const village={x:-173,z:-16};
// Keep the original six cottages in place, then extend both rows at the ends.
const plots=[
  [0,2.75,-.07],[-7,2.5,.15],[7,2.4,-.17],[.6,-3.1,.05],[-6.6,-3.4,.09],[7.5,-3.6,-.11],
  [-13.8,2.2,.08],[14,2.4,-.1],[-13.5,-3.6,-.05],[14.3,-3.3,.09],
];

// Bake the woodland edge, rock face, log stacks and fences once. All six
// districts reuse the geometry, with their own banners and working crews.
function terrain(){
  const p=[],near=[],far=[];
  function pine(x,z,h){
    part(near,'taper',bark,x,h*.24,z,.49,h*.53,.49);
    part(far,'box',bark,x,h*.24,z,.42,h*.53,.42);
    const shade=noise(x+z)>.44?['#143e39','#22634a','#4d8850']:['#24412f','#45713a','#739348'];
    for(let j=0;j<3;j++){
      const w=h*(.69-.13*j);
      part(near,'cone',shade[j],x,h*(.45+.2*j),z,w,h*.58,w,0,x,.035);
      part(far,'pyramid',shade[j],x,h*(.45+.2*j),z,w*1.08,h*.58,w*1.08,0,x,.035);
    }
  }
  const mine=estate.mine0,grove=estate.mine1,hall=estate.hall;
  // Leave the two dirt paths clear, including the front row of the forest.
  for(let i=0;i<138;i++){
    const x=-232+noise(i)*102;
    pine(x,(i%2?1:-1)*(24.6+noise(i+140)*5.2),2.7+noise(i+89)**2*5.2);
  }
  for(let j=0;j<96;j++)pine(-241+noise(j+112)*20,noise(j+92)*55-27,4+noise(j+62)*6);
  for(let n=0;n<65;n++){
    const x=grove.x-12+noise(n+35)*15,z=grove.z-8+noise(n+44)*17;
    pine(x,z,4+noise(n+67)*5.5);
  }
  for(let n=0;n<56;n++){
    const x=mine.x-13+noise(n+92)*22,z=mine.z-8+noise(n+81)*8;
    part(p,'rock',n%2?'#65717a':'#434852',x,.68,z,5.1,2.6+noise(n+91)*8,5.5,.12,n,.26);
    if(n%3===0)part(p,'rock',gold,x,2.4,z+1.4,2,2.6,1.65,.3,n,.92);
  }
  // The fork separates the mine and logging trails. Short trees and
  // boulders break up open ground without hiding workers or stockpiles.
  for(const [x,z,n] of [[-217,0,12],[-196,0,8],[-170,20,8],[-136,21,4]]){
    for(let k=0;k<n;k++){
      const px=x+(noise(k+x)-.5)*10,pz=z+(noise(k+z)-.5)*5;
      if(k%3)pine(px,pz,3+noise(k+z)*3.5);
      else part(p,'rock','#77796a',px,.35,pz,2.8,2.5,2.9,.2,k);
    }
  }
  function fence(start,z,n){
    for(let j=0;j<=n;j++){
      const x=start+2.6*j;
      part(p,'cylinder',wood,x,.78,z,.39,1.7,.39);
      part(p,'cone','#c19959',x,1.77,z,.5,.48,.5);
    }
    for(const y of [.58,1.28])part(p,'box',wood,start+n*1.3,y,z,n*2.6,.21,.29);
  }
  for(const side of [-1,1]){
    fence(-173,side*22.7,15);
    fence(-203,side*22.7,9);
    for(let j=0;j<35;j++){
      const x=-205+noise(j+7)*70,z=side*(21+noise(900+j)*3);
      if(z<0&&Math.abs(x-village.x)<18)continue;
      // Leave the mill wheel clear of the boulders along the fence.
      if(z>0&&z<23&&Math.abs(x-(workshops[1].x-1.77))<3)continue;
      part(p,'rock',j%3?'#475637':'#6f7e3b',x,.48,z,2,1+noise(j),2,.11,j);
    }
  }
  function logPile(x,z){
    for(let j=0;j<7;j++){
      const px=x+(j%4)*.86+(j>=4?.43:0),y=.43+(j>=4?.76:0);
      part(p,'cylinder',wood,px,y,z,.86,4.8,.86,Math.PI/2);
      part(p,'cylinder',cut,px,y,z+2.42,.72,.09,.72,Math.PI/2);
    }
  }
  logPile(grove.x+8,grove.z+4.3);logPile(hall.x-5,9.5);
  for(let j=0;j<8;j++){
    const x=grove.x+3+(j%2)*1.5,z=grove.z-5+j*1.42;
    part(p,'taper',bark,x,.49,z,1.32,1,1.32);
    part(p,'cylinder',cut,x,.99,z,.96,.06,.96);
  }
  function oreCart(x,z){
    for(const d of [-1,1]){
      part(p,'box',bark,x+d*.9,1,z,.19,1.58,2.65);
      part(p,'box',wood,x,.98,z+d*1.23,1.9,1.38,.19);
      for(const e of [-1,1])part(p,'cylinder','#36343a',x+d*1.05,.55,z+e*.94,1,.23,1,0,0,Math.PI/2);
    }
    for(let i=0;i<9;i++)part(p,'rock',i%2?gold:'#ffe999',x+(i%3-1)*.55,1.68,z+(Math.floor(i/3)-1)*.7,.94,1.03,.96,.4,i);
  }
  oreCart(mine.x+9,mine.z-1);oreCart(hall.x-5,-8.5);
  // The loading apron touches the keep and spans the return points.
  for(let j=0;j<10;j++)for(let k=0;k<3;k++){
    part(p,'box',(j+k)%2?'#927761':'#a79075',hall.x-5-k*1.04,.01,j*1.19-5.38,1,.16,1.14);
  }
  for(const sign of [-1,1])for(const [x,z] of [[-168,7.7],[-186,sign<0?9.9:12.2],[-198,15.4],[-151,5.5]]){
    part(p,'taper',bark,x,1.28,z*sign,.35,2.6,.35);
    part(p,'box','#472e1e',x,2.65,z*sign,.9,.21,.9);
    part(p,'cylinder','#ffbd42',x,3.19,z*sign,.65,.9,.65);
    part(p,'pyramid','#593a24',x,3.84,z*sign,1.45,.53,1.45,0,.785);
  }
  for(let i=0;i<640;i++){
    const x=-213+noise(60+i)*80,z=(i%2?1:-1)*(1+noise(390+i)*24);
    if(Math.abs(Math.abs(z)-(.2*(-x-164)+3))<4||x>-165&&Math.abs(z)<5)continue;
    part(near,'cone',i%4?'#779748':'#9eb259',x,.27,z,.42,1,.39,0,0,.3);
    if(i%3===0)part(near,'rock',i%2?'#feda7d':'#dba5ca',x-.1,.7,z,.37,.36,.39);
  }
  // A single bounding sphere for the 110m-wide strip reached well into
  // combat and both neighbouring camps. Separate the two tree lines, the
  // woodlands and the keep so a sliver of fence never draws a whole forest.
  const strips=Array.from({length:6},()=>[]);
  for(const tree of near)strips[(tree.x<-169?0:3)+(tree.z<-18?0:tree.z>18?2:1)].push(tree);
  const halves=parts=>[parts.filter(piece=>piece.x<-169),parts.filter(piece=>piece.x>=-169)];
  return [
    ...strips.map(parts=>({parts,distant:false})),
    ...halves(far).map(parts=>({parts,distant:true})),
    ...halves(p).map(parts=>({parts})),
  ].map(({parts,distant})=>{
    const mesh=bakedMesh(parts);
    mesh.geometry.computeBoundingBox();
    return {mesh,distant};
  });
}

function cottage(){
  const p=[],stone='#887769',plaster='#efd292';
  part(p,'box',stone,0,.28,0,5,.62,4.1);
  part(p,'box',plaster,0,1.58,0,4.63,2.16,3.86);
  part(p,'box',bark,0,2.6,0,4.9,.26,4.12);
  // Plaster gable, four courses of clay tiles, dark timber verge boards.
  for(let j=0;j<6;j++)part(p,'box',plaster,0,2.84+j*.31,0,4.66-j*.8,.32,3.8);
  for(const d of [-1,1]){
    for(let j=0;j<4;j++){
      part(p,'box',j%2?'#984128':'#bc5931',d*(.34+j*.69),4.62-j*.54,0,1.04,.22,4.72,0,0,-d*.66);
    }
    part(p,'box',bark,d*1.39,3.78,2.35,3.69,.25,.24,0,0,-d*.66);
    for(const x of [.75,2.28])part(p,'box',wood,d*x,1.57,1.96,.24,2.26,.23);
    part(p,'box',bark,d*1.51,1.68,1.97,1.02,1.25,.14);
    part(p,'box','#ffcd4f',d*1.51,1.7,2.06,.75,.94,.1);
    part(p,'box',wood,d*1.51,1.7,2.13,.12,.97,.1);
    part(p,'box',wood,d*1.51,1.7,2.13,.81,.12,.1);
  }
  part(p,'box','#ea8847',0,4.9,0,.39,.32,4.95);
  part(p,'box',bark,0,3.41,1.97,.96,.96,.19,0,0,.785);
  part(p,'box',gold,0,3.41,2.08,.59,.59,.15,0,0,.785);
  part(p,'arch',bark,0,1.35,2.04,1.24,2.06,.31);
  part(p,'arch',wood,0,1.23,2.18,.93,1.74,.18);
  part(p,'box',stone,0,.19,2.38,1.72,.4,.78);
  part(p,'box',stone,1.39,4.14,-.9,.82,2.57,.83);
  part(p,'box','#563e36',1.39,5.42,-.9,1.1,.37,1.1);
  return bakedMesh(p);
}

// One draw per visible village. All estates share the same cottage geometry.
function buildVillage(house){
  const row=new THREE.InstancedMesh(house.geometry,house.material,plots.length);
  row.position.set(village.x,0,village.z);
  row.castShadow=row.receiveShadow=true;
  plots.forEach(([x,z,angle],j)=>{
    row.setMatrixAt(j,new THREE.Matrix4().makeRotationY(angle).setPosition(x,0,z));
  });
  // Bound every plot before reducing the count for a new game.
  row.computeBoundingSphere();
  row.count=1;
  return row;
}

// Outboard of the last worker track, between the lamps and the fence.
const workshops=[
  {job:'gold',x:estate.mine0.x+13.7,z:estate.mine0.z-1.5},
  {job:'lumber',x:estate.mine1.x+17.7,z:estate.mine1.z+5.6},
];

function headframe(rank){
  const p=[],lift=[];
  part(p,'box','#544c49',0,.26,0,6,.52,3.9);
  part(p,'box','#291f21',0,.54,0,3.6,.1,2.5);
  for(const d of [-1,1]){
    for(const side of [-1,1]){
      part(p,'box',wood,d*2,3,side*1.35,.55,5.9,.55,0,0,d*.13);
      part(p,'box','#858280',d*2.32,.8,side*1.35,.88,.82,.88);
      part(p,'box',cut,d*2,3,0,.28,4.7,.31,side*.59,0,d*.13);
    }
    part(p,'box',bark,0,5.85,d*1.35,4.8,.54,.6);
    part(p,'box','#bd7937',0,4.55,d*1.35,4.5,.3,.42);
    part(lift,'box','#e0b46d',d*.45,1.96,0,.13,3.32,.13);
  }
  part(p,'cylinder','#49444a',0,5.86,0,1.52,3.95,1.52,Math.PI/2);
  part(p,'torus',gold,0,5.86,2,1.42,1.42,1.42);
  part(p,'cylinder',cut,0,5.86,2,.51,.32,.51,Math.PI/2);
  part(lift,'box',wood,0,0,0,2.46,1.14,1.94);
  for(const d of [-1,1])part(lift,'box','#393840',0,d*.45,0,2.59,.2,2.05);
  for(let j=0;j<7;j++)part(lift,'rock',j%2?gold:'#fff09b',j%3*.72-.72,.66,j<6?(j<3?.45:-.45):0,.96,1.25,.96,.12,j);
  if(rank>=2){
    // Stone furnace and a banded flue beside the winding tower.
    part(p,'taper','#64626a',3.6,1.63,0,3,3.26,3);
    part(p,'arch',bark,3.6,1.15,1.24,1.62,2,.47);
    part(p,'arch','#ff9b27',3.6,.99,1.5,1.2,1.46,.12);
    part(p,'cylinder','#824933',3.6,4,0,1.52,2,1.52);
    for(const y of [3.3,4.9])part(p,'cylinder','#3e3b42',3.6,y,0,1.95,.41,1.95);
  }
  if(rank>=3){
    for(const d of [-1,1]){
      for(const side of [-1,1])part(p,'box',wood,side*1.63,6.39,d*1.35,.42,1.16,.42);
      part(p,'box','#30606b',0,7.1,d*1.06,5.82,.38,2.6,d*.5);
      part(p,'box',gold,0,6.54,d*2.14,5.95,.28,.28);
    }
    part(p,'box',gold,0,7.8,0,6,.38,.47);
  }
  const basket=bakedMesh(lift);
  basket.position.y=2.25;
  return [bakedMesh(p),basket];
}

function sawmill(rank){
  const p=[],wheel=[];
  part(p,'box','#655956',0,.33,0,6.4,.66,4.3);
  part(p,'box','#dda15d',0,1.98,0,5.7,2.72,3.7);
  for(const x of [-2.85,0,2.85])part(p,'box',bark,x,1.96,1.91,.4,3.18,.42);
  part(p,'box','#352720',1.42,1.72,1.87,1.86,2.36,.12);
  part(p,'box',cut,1.42,1.05,2.24,2.42,.26,.82);
  for(const d of [-1,1]){
    for(let j=0;j<6;j++){
      part(p,'box',j%2?'#994a23':'#b55d2b',d*1.74,4.04,j*.84-2.1,4,.38,.85,0,0,-d*.48);
    }
    part(p,'box',rank===3?gold:cut,d*1.74,4.04,2.57,4,.32,.22,0,0,-d*.48);
  }
  part(p,'box',bark,0,5.04,0,.43,.44,5.49);
  part(p,'box',wood,0,3.2,1.89,6.7,.44,.42);
  for(let i=-3;i<=3;i++){
    const h=1.55-Math.abs(i)*.35;
    part(p,'box',cut,i*.68,3.32+h/2,1.86,.64,h,.26);
  }
  part(wheel,'torus',bark,0,0,0,3.21,3.21,3.21);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    part(wheel,'box',i%2?cut:'#c18345',1.78*Math.cos(a),1.78*Math.sin(a),0,.38,.57,.82,0,0,a);
    if(i%3===0)part(wheel,'box',wood,0,0,0,.26,3.23,.48,0,0,a/2);
  }
  part(wheel,'cylinder',gold,0,0,0,.83,1.29,.83,Math.PI/2);
  if(rank>=2){
    for(let j=0;j<6;j++)part(p,'box',j%2?cut:'#bd8249',4.41,.2+j*.39,0,2.11,.35,4.38);
    for(const z of [-1.3,1.3])part(p,'box',bark,4.41,1.22,z,2.23,2.32,.29);
  }
  if(rank>=3){
    part(p,'box','#e5b475',0,5.61,0,2,1.88,1.92);
    part(p,'arch',bark,0,5.78,1,.88,1.36,.12);
    part(p,'pyramid','#30606b',0,7.04,0,4.3,1.83,4.3,0,Math.PI/4);
    part(p,'sphere',gold,0,8.05,0,.62,.62,.62);
  }
  const rotor=bakedMesh(wheel);
  rotor.position.set(-1.77,2.05,3.03);
  return [bakedMesh(p),rotor];
}

function peasant(tint){
  const p=[];
  part(p,'taper',tint,0,.89,0,.87,.9,.64);
  part(p,'cylinder',bark,0,.71,0,.81,.16,.66);
  part(p,'box','#cd8c5a',0,1.42,.06,.53,.55,.54);
  part(p,'cylinder','#e6b456',0,1.71,0,1.1,.11,1.1);
  part(p,'cone','#b6782d',0,1.96,0,.83,.56,.83);
  part(p,'box',wood,0,1.02,-.37,.76,.67,.39);
  return bakedMesh(p);
}

function equipment(){
  const boot=[];part(boot,'box','#382728',0,-.27,.04,.24,.53,.34);
  const arm=[];part(arm,'taper','#fde0a9',0,-.26,0,.24,.62,.26);
  part(arm,'rock','#cc8b54',0,-.6,0,.26,.26,.26);
  const ore=[],logs=[];
  for(let i=-1;i<=1;i++){
    part(ore,'rock',i?gold:'#ffe999',i*.26,1.44,-.42,.45,.52,.5,.3,i,.2);
    part(logs,'cylinder',i?wood:'#ac643a',0,1.48+(i?0:.26),-.54+i*.17,.38,1.47,.38,0,0,Math.PI/2);
    for(const d of [-1,1])part(logs,'cylinder',cut,d*.74,1.48+(i?0:.26),-.54+i*.17,.29,.045,.29,0,0,Math.PI/2);
  }
  return [boot,arm,ore,logs].map(parts=>bakedMesh(parts));
}

function pose(p,i,s){
  const partial=s.status==='playing'&&!s.paused?Math.min(1,s.accumulator*10):0;
  return workerPose(p,i,partial);
}

// Five shared draws per district at most, including both kinds of cargo.
// Keep the original joints and gait, but never attach a model per worker.
function workforce(base,tint,gear){
  const crew=new THREE.Group();
  base.add(crew);
  const [bodies,legs,arms,ore,logs]=[peasant(tint),...gear].map((part,i)=>{
    const batch=new THREE.InstancedMesh(part.geometry,part.material,MAX_CREW*(i===1||i===2?2:1));
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.receiveShadow=true;
    // We cull moving instances explicitly, so the first pose cannot freeze
    // the bounds. Workers never cast a silhouette on the cached ground.
    batch.frustumCulled=false;
    batch.count=0;
    crew.add(batch);
    return batch;
  });
  const root=new THREE.Object3D(),joint=new THREE.Matrix4();
  const cargo=new THREE.Matrix4().makeScale(1.32,1.32,1.32).setPosition(0,-.23,0);
  root.scale.setScalar(1.4);
  function limb(batch,x,y,angle){
    joint.makeRotationX(angle).setPosition(x,y,0).premultiply(root.matrix);
    batch.setMatrixAt(batch.count++,joint);
  }
  return (field,s,workers,scale)=>{
    const x0=field.center.x*base.scale.x,z0=field.center.z-base.position.z;
    const dx=field.width*.5+3,dz=field.viewHeight/scale*.8+7;
    crew.visible=workers.length>0&&scale>2.7&&x0+dx>=ESTATE_X-ESTATE_WIDTH/2&&
      x0-dx<=estate.hall.x&&Math.abs(z0)<dz+22;
    if(!crew.visible)return;
    for(const batch of crew.children)batch.count=0;
    for(let j=0;j<workers.length;j++){
      const {x,z,mining,working,returning,heading}=pose(workers[j],j,s);
      if(Math.abs(x-x0)>dx||Math.abs(z-z0)>dz)continue;
      const step=s.status==='preparation'?0:Math.sin(s.time*(working?5:11)+j*1.65);
      const stride=working?0:step*.56;
      root.position.set(x,working?.03:.1*Math.abs(step),z);
      root.rotation.set(working?.29+step*.25:.06,heading,0,'YXZ');
      root.updateMatrix();
      bodies.setMatrixAt(bodies.count++,root.matrix);
      limb(legs,-.2,.58,stride);
      limb(legs,.2,.58,-stride);
      limb(arms,-.42,1.22,working?-1.1+step*.65:-stride);
      limb(arms,.42,1.22,working?-.98+step*.6:stride);
      if(returning){
        const load=mining?ore:logs;
        load.setMatrixAt(load.count++,joint.multiplyMatrices(root.matrix,cargo));
      }
    }
    for(const batch of crew.children)syncInstances(batch);
  };
}

// Sample feet, cargo and machinery together. Pausing freezes this sample,
// including its fractional progress. Online routes are already at the latest
// confirmed tick, so use the offset back to the displayed battle instead.
function harvestFrame(field,s){
  const partial=s.status!=='playing'?0:s.syncInterval?field.time-s.time:Math.min(.1,s.accumulator);
  return {muster:s.muster,status:s.status,time:s.time+partial,accumulator:partial};
}

export function homesteads(scene,shaft,colors){
  const scenery=terrain(),mine=shaft(),house=cottage(),gear=equipment();
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4();
  // Bake a rank only on first sight. Each visible site draws its stationary
  // frame and a single moving assembly, sharing geometry across all camps.
  const variants={gold:[],lumber:[]};
  const districts=estates.map((camp,i)=>{
    const base=new THREE.Group();
    base.position.z=camp.z;base.scale.x=direction(i);scene.add(base);
    const houses=buildVillage(house);
    base.updateMatrix();
    const tiles=scenery.map(({mesh,distant})=>{
      const tile=mesh.clone();
      base.add(tile);
      const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(base.matrix);
      // Include shadows projected by the fixed sun onto the ground.
      bounds.max.x+=bounds.max.y;
      bounds.min.z-=bounds.max.y*.6;
      return {tile,bounds,distant};
    });
    base.add(houses);
    const wheels=[];
    for(const dx of [-3.3,2.7]){
      const model=mine.group.clone();
      model.position.set(estate.mine0.x+dx,0,estate.mine0.z+(dx>0?0:1.4));
      model.scale.setScalar(1.49);base.add(model);
      wheels.push(model.children[2]);
    }
    const sites=workshops.map(({job,x,z})=>{
      const root=new THREE.Group();
      root.position.set(x,0,z);base.add(root);
      return {root,job,rank:0};
    });
    return {base,tiles,houses,wheels,sites,crew:workforce(base,colors[i],gear)};
  });
  return (field,s)=>{
    s=harvestFrame(field,s);
    const scale=field.viewWidth/field.width,camera=field.camera;
    if(camera)frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const [i,{base,tiles,houses,crew,wheels,sites}] of districts.entries()){
      const visible=i%3<teamSize(s)&&Math.abs(field.center.x-direction(i)*ESTATE_X)<field.width*.53+66 &&
        Math.abs(field.center.z-base.position.z)<field.viewHeight/scale*.8+ESTATE_DEPTH/2+12;
      if(visible!==base.visible)field.sun.shadow.needsUpdate=true;
      base.visible=visible;
      if(!base.visible)continue;
      // At this scale grass tufts are under two pixels. Keep every pine and
      // all three layers of its canopy, with fewer sides on distant branches.
      for(const {tile,bounds,distant} of tiles){
        const shown=(distant===undefined||distant===(scale<4.75))&&(!camera||frustum.intersectsBox(bounds));
        if(shown&&!tile.visible)field.sun.shadow.needsUpdate=true;
        tile.visible=shown;
      }
      const l=s.muster.leaders[i];
      const count=l.houses??1;
      if(houses.count!==count){
        houses.count=count;
        field.sun.shadow.needsUpdate=true;
      }
      const moving=s.status!=='preparation'&&l.peasants.some(p=>p.site==='gold');
      for(const wheel of wheels)wheel.rotation.z=moving?s.time*1.4:0;
      for(const site of sites){
        const {job,root}=site,rank=l.industry?.[job];
        const shown=Number.isInteger(rank)&&rank>0&&rank<=3&&
          Math.abs(field.center.x-base.scale.x*root.position.x)<field.width*.5+7&&
          Math.abs(field.center.z-base.position.z-root.position.z)<field.viewHeight/scale*.75+10;
        if(shown!==root.visible||shown&&rank!==site.rank)field.sun.shadow.needsUpdate=true;
        root.visible=shown;
        if(!shown)continue;
        if(rank!==site.rank){
          const pieces=variants[job][rank]??=(job==='gold'?headframe:sawmill)(rank);
          root.clear().add(...pieces.map(mesh=>mesh.clone()));
          site.rank=rank;
        }
        const mechanism=root.children[1];
        if(job==='gold')mechanism.position.y=2.25+(moving ? .42*Math.sin(s.time*1.7) : 0);
        else mechanism.rotation.z=s.status!=='preparation'&&l.peasants.some(p=>p.site===job)?s.time*.83:0;
      }
      crew(field,s,l.peasants,scale);
    }
  };
}

// The canvas renderer uses the same layout and harvest clock without WebGL.
export function paintHomesteads(field,s,colors){
  s=harvestFrame(field,s);
  const c=field.ctx,k=field.viewWidth/field.width;
  function triangle(x,z,r,color){
    c.fillStyle=color;c.beginPath();c.moveTo(x-r,z);c.lineTo(x,z-r*1.6);c.lineTo(x+r,z);c.fill();
  }
  for(const [i,camp] of estates.entries()){
    if(i%3>=teamSize(s)||Math.abs(field.center.x-camp.x)>field.width*.5+ESTATE_WIDTH/2+6||
        Math.abs(field.center.z-camp.z)>field.viewHeight/k*.75+ESTATE_DEPTH/2+8)continue;
    const l=s.muster.leaders[i],origin=field.project(0,camp.z);
    c.save();c.translate(origin.x,origin.y);c.scale(k*direction(i),k*.75);
    c.fillStyle='#506138';c.fillRect(ESTATE_X-ESTATE_WIDTH/2,-ESTATE_DEPTH/2,ESTATE_WIDTH,ESTATE_DEPTH);
    for(const site of [estate.mine0,estate.mine1,estate.armory,estate.academy]){
      c.strokeStyle='#907043';c.lineWidth=5.7;c.beginPath();c.moveTo(estate.hall.x,0);c.lineTo(site.x,site.z);c.stroke();
    }
    const {mine0:mine,mine1:grove}=estate;
    for(let j=0;j<44;j++)triangle(grove.x-11+noise(j)*14,grove.z-6+noise(j+7)*15,3,j%2?'#1c4833':'#2c663b');
    for(const x of [mine.x-4,mine.x+4]){
      triangle(x,mine.z+3,6,'#55535b');triangle(x,mine.z+3,3,gold);triangle(x,mine.z+3,2.5,'#271b19');
    }
    for(const {job,x,z} of workshops){
      const rank=l.industry?.[job];
      if(!Number.isInteger(rank)||rank<1||rank>3)continue;
      c.fillStyle=bark;
      if(job==='gold'){
        for(const d of [-1,1])c.fillRect(x+d*2-.33,z-4,.66,6);
        c.fillRect(x-3,z-4.3,6,.83);
        c.fillStyle=gold;c.fillRect(x-1.15,z-1.6,2.3,1.65);
      }else{
        c.fillStyle=cut;c.fillRect(x-3,z-1,6,4);
        triangle(x,z-.5,3.8,wood);
        c.beginPath();c.arc(x-1.6,z+1.6,1.84,0,Math.PI*2);c.fill();
      }
      c.fillStyle=gold;
      for(let j=0;j<rank;j++)c.fillRect(x+1.25*j-.625*(rank-1)-.42,z-4.35,.84,.96);
    }
    for(const [j,site] of [estate.hall,estate.armory,estate.academy].entries()){
      c.fillStyle=l.keep>j?'#d3c19d':'#635445';c.fillRect(site.x-4,site.z-3,8,6.6);
      if(l.keep>j)triangle(site.x,site.z-1.5,5,colors[i]);
    }
    for(let j=(l.houses??1)-1;j>=0;j--){
      const x=village.x+plots[j][0],z=village.z+plots[j][1];
      c.fillStyle='#f2ce87';c.fillRect(x-2.3,z-1.7,4.6,3.8);
      c.fillStyle=bark;c.fillRect(x-.54,z,1.08,2.1);c.fillRect(x+1,z-4,.73,3);
      triangle(x,z-1.42,2.92,'#a64225');
      c.fillStyle=gold;
      for(const d of [-1,1])c.fillRect(x+d*1.52-.34,z-.48,.68,1.06);
    }
    l.peasants.forEach((p,j)=>{
      const {x,z,mining,returning}=pose(p,j,s);
      c.fillStyle=colors[i];c.fillRect(x-.54,z-1.62,1.08,2.04);
      triangle(x,z-1.6,1,'#edbf70');
      if(returning){c.fillStyle=mining?gold:'#b6ed72';c.fillRect(x-1.25,z-1.4,1,1.25);}
    });
    c.restore();
  }
}
