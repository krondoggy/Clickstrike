import * as THREE from '../vendor/three.module.js';
import { part, bakedMesh } from '../src/model-parts.js';
import { estate, estates, direction, ESTATE_WIDTH, ESTATE_DEPTH, ESTATE_X } from './board.js';
import { workerPose } from './frontier.js';

const wood='#764024',bark='#553223',cut='#ecbb76',gold='#f5be45';
const noise=i=>{const n=Math.sin(i*72.11+33)*21475;return n-Math.floor(n);};

// Bake the woodland edge, rock face, log stacks and fences once. All six
// districts reuse the geometry, with their own banners and working crews.
function terrain(){
  const p=[];
  function pine(x,z,h){
    part(p,'taper',bark,x,h*.24,z,.49,h*.53,.49);
    const shade=noise(x+z)>.44?['#143e39','#22634a','#4d8850']:['#24412f','#45713a','#739348'];
    for(let j=0;j<3;j++){
      const w=h*(.69-.13*j);
      part(p,'cone',shade[j],x,h*(.45+.2*j),z,w,h*.58,w,0,x,.035);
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
  for(const [x,z,n] of [[-217,0,12],[-196,0,8],[-176,-19,7],[-170,20,8],[-136,21,4]]){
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
      const x=-205+noise(j+7)*70;
      part(p,'rock',j%3?'#475637':'#6f7e3b',x,.48,side*(21+noise(900+j)*3),2,1+noise(j),2,.11,j);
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
  for(const sign of [-1,1])for(const [x,z] of [[-168,7.7],[-186,12.2],[-198,15.4],[-151,5.5]]){
    part(p,'taper',bark,x,1.28,z*sign,.35,2.6,.35);
    part(p,'box','#472e1e',x,2.65,z*sign,.9,.21,.9);
    part(p,'cylinder','#ffbd42',x,3.19,z*sign,.65,.9,.65);
    part(p,'pyramid','#593a24',x,3.84,z*sign,1.45,.53,1.45,0,.785);
  }
  for(let i=0;i<640;i++){
    const x=-213+noise(60+i)*80,z=(i%2?1:-1)*(1+noise(390+i)*24);
    if(Math.abs(Math.abs(z)-(.2*(-x-164)+3))<4||x>-165&&Math.abs(z)<5)continue;
    part(p,'cone',i%4?'#779748':'#9eb259',x,.27,z,.42,1,.39,0,0,.3);
    if(i%3===0)part(p,'rock',i%2?'#feda7d':'#dba5ca',x-.1,.7,z,.37,.36,.39);
  }
  return bakedMesh(p);
}

function peasant(tint){
  const root=new THREE.Group();
  root.scale.setScalar(1.4);
  const p=[];
  part(p,'taper',tint,0,.89,0,.87,.9,.64);
  part(p,'cylinder',bark,0,.71,0,.81,.16,.66);
  part(p,'box','#cd8c5a',0,1.42,.06,.53,.55,.54);
  part(p,'cylinder','#e6b456',0,1.71,0,1.1,.11,1.1);
  part(p,'cone','#b6782d',0,1.96,0,.83,.56,.83);
  part(p,'box',wood,0,1.02,-.37,.76,.67,.39);
  root.add(bakedMesh(p));
  for(const d of [-1,1]){
    const boot=[];part(boot,'box','#382728',0,-.27,.04,.24,.53,.34);
    const leg=bakedMesh(boot);
    leg.position.set(d*.2,.58,0);
    const a=[];part(a,'taper','#fde0a9',0,-.26,0,.24,.62,.26);
    part(a,'rock','#cc8b54',0,-.6,0,.26,.26,.26);
    const arm=bakedMesh(a);arm.position.set(d*.42,1.22,0);
    root.add(leg,arm);
  }
  const ore=[],logs=[];
  for(let i=-1;i<=1;i++){
    part(ore,'rock',i?gold:'#ffe999',i*.26,1.44,-.42,.45,.52,.5,.3,i,.2);
    part(logs,'cylinder',i?wood:'#ac643a',0,1.48+(i?0:.26),-.54+i*.17,.38,1.47,.38,0,0,Math.PI/2);
    for(const d of [-1,1])part(logs,'cylinder',cut,d*.74,1.48+(i?0:.26),-.54+i*.17,.29,.045,.29,0,0,Math.PI/2);
  }
  root.add(bakedMesh(ore),bakedMesh(logs));
  return root;
}

function pose(p,i,s,reduced){
  const partial=s.status==='playing'&&!s.paused&&!reduced?Math.min(1,s.accumulator*10):0;
  return workerPose(p,i,partial);
}

export function homesteads(scene,shaft,colors){
  const scenery=terrain(),mine=shaft();
  const districts=estates.map((camp,i)=>{
    const base=new THREE.Group();
    base.position.z=camp.z;base.scale.x=direction(i);scene.add(base);
    base.add(scenery.clone());
    const wheels=[];
    for(const dx of [-3.3,2.7]){
      const model=mine.group.clone();
      model.position.set(estate.mine0.x+dx,0,estate.mine0.z+(dx>0?0:1.4));
      model.scale.setScalar(1.49);base.add(model);
      wheels.push(model.children[2]);
    }
    const crew=new THREE.Group();base.add(crew);
    return {base,crew,wheels,model:peasant(colors[i])};
  });
  return (field,s)=>{
    const scale=field.viewWidth/field.width;
    for(const [i,{base,crew,wheels,model}] of districts.entries()){
      base.visible=Math.abs(field.center.x-direction(i)*ESTATE_X)<field.width*.53+66;
      if(!base.visible)continue;
      const l=s.muster.leaders[i];
      const moving=!field.reducedMotion&&s.status!=='preparation'&&l.peasants.some(p=>p.site==='gold');
      for(const wheel of wheels)wheel.rotation.z=moving?s.time*1.4:0;
      crew.visible=scale>2.7&&Math.abs(field.center.z-base.position.z)<field.viewHeight/scale*.75+20;
      if(!crew.visible)continue;
      while(crew.children.length<l.peasants.length)crew.add(model.clone());
      crew.children.forEach((root,j)=>{
        const p=l.peasants[j];root.visible=!!p;
        if(!p)return;
        const {x,z,mining,working,returning,heading}=pose(p,j,s,field.reducedMotion);
        const step=field.reducedMotion||s.status==='preparation'?0:Math.sin(s.time*(working?5:11)+j*1.65);
        const stride=working?0:step*.56;
        root.position.set(x,working?.03:.1*Math.abs(step),z);
        root.rotation.order='YXZ';
        root.rotation.y=heading;
        root.rotation.x=working?.29+step*.25:.06;
        const [,leg1,arm1,leg2,arm2,ore,logs]=root.children;
        leg1.rotation.x=stride;leg2.rotation.x=-stride;
        arm1.rotation.x=working?-1.1+step*.65:-stride;
        arm2.rotation.x=working?-.98+step*.6:stride;
        ore.visible=returning&&mining;logs.visible=returning&&!mining;
        ore.scale.setScalar(1.32);ore.position.y=-.23;
        logs.scale.setScalar(1.32);logs.position.y=-.23;
      });
    }
  };
}

// The canvas renderer uses the same layout and harvest clock without WebGL.
export function paintHomesteads(field,s,colors){
  const c=field.ctx,k=field.viewWidth/field.width;
  function triangle(x,z,r,color){
    c.fillStyle=color;c.beginPath();c.moveTo(x-r,z);c.lineTo(x,z-r*1.6);c.lineTo(x+r,z);c.fill();
  }
  for(const [i,camp] of estates.entries()){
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
    for(const [j,site] of [estate.hall,estate.armory,estate.academy].entries()){
      c.fillStyle=l.keep>j?'#d3c19d':'#635445';c.fillRect(site.x-4,site.z-3,8,6.6);
      if(l.keep>j)triangle(site.x,site.z-1.5,5,colors[i]);
    }
    l.peasants.forEach((p,j)=>{
      const {x,z,mining,returning}=pose(p,j,s,field.reducedMotion);
      c.fillStyle=colors[i];c.fillRect(x-.54,z-1.62,1.08,2.04);
      triangle(x,z-1.6,1,'#edbf70');
      if(returning){c.fillStyle=mining?gold:'#b6ed72';c.fillRect(x-1.25,z-1.4,1,1.25);}
    });
    c.restore();
  }
}
