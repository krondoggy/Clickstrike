import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { homesteads } from '../skirmish/homestead.js';
import { foundKeep, MAX_CREW, MAX_HOUSES, workerPose } from '../skirmish/frontier.js';
import { estates, ESTATE_X } from '../skirmish/board.js';

function districtScene(){
  // Isolate terrain, houses and workers from the mine model and the battle.
  const shaft=()=>({group:new THREE.Group().add(new THREE.Group(),new THREE.Group(),new THREE.Group())});
  const scene=new THREE.Scene(),draw=homesteads(scene,shaft,estates.map(()=>'#ffcc00'));
  const leaders=estates.map(()=>{const l={};foundKeep(l);return l;});
  const camera=new THREE.OrthographicCamera(),frustum=new THREE.Frustum();
  const field={camera,center:new THREE.Vector3(),sun:{shadow:{}}};
  const state={status:'playing',time:1,accumulator:.04,muster:{leaders}};
  function frame(x,width,viewWidth=1366,viewHeight=446){
    const h=width*viewHeight/viewWidth;
    Object.assign(field,{width,viewWidth,viewHeight});
    field.center.set(x,0,0);
    Object.assign(camera,{left:-width/2,right:width/2,top:h/2,bottom:-h/2,near:.1,far:250});
    camera.position.set(x,74,63);
    camera.lookAt(field.center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    draw(field,state);
    scene.updateMatrixWorld();
    const batches=[];
    let triangles=0;
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.frustumCulled&&!frustum.intersectsObject(mesh))return;
      triangles+=(mesh.geometry.index??mesh.geometry.attributes.position).count/3*(mesh.count??1);
      if(mesh.instanceMatrix?.usage===THREE.DynamicDrawUsage)batches.push(mesh);
    });
    return {triangles,batches};
  }
  return {frame,leaders,scene,field,state};
}

test('A reused full map shows only active estates as team sizes change',()=>{
  const {frame,scene,state}=districtScene();
  for(const [teamSize,visible] of [[1,[0,3]],[3,[0,1,2,3,4,5]],[2,[0,1,3,4]]]){
    state.muster.teamSize=teamSize;
    frame(0,478);
    assert.deepEqual(scene.children.flatMap((base,i)=>base.visible?[i]:[]),visible);
  }
});

test('Each house replaces one orchard plot on either bank and rematches restore the trees',()=>{
  const {frame,leaders,scene,field}=districtScene();
  for(const i of [0,3]){
    const home=()=>frame(estates[i].x,128);
    home();
    const [houses,trees]=scene.children[i].children.filter(node=>node.isInstancedMesh);
    const detailed=houses.geometry;
    for(let n=1;n<=MAX_HOUSES;n++){
      leaders[i].houses=n;
      home();
      assert.equal(houses.count,n);
      assert.equal(trees.count,MAX_HOUSES-n);
      const a=new THREE.Matrix4(),b=new THREE.Matrix4();
      houses.getMatrixAt(n-1,a);
      trees.getMatrixAt(MAX_HOUSES-n,b);
      assert.deepEqual(a.elements,b.elements);
    }
    frame(0,478);
    assert.notEqual(houses.geometry,detailed);
    foundKeep(leaders[i]);
    home();
    assert.equal(houses.geometry,detailed);
    assert.equal(trees.count,MAX_HOUSES-1);
    field.sun.shadow.needsUpdate=false;
    home();
    assert.equal(field.sun.shadow.needsUpdate,false);
  }
});

test('A valley full of upgraded workshops and cottages stays within the static scenery budgets',()=>{
  const {frame,leaders}=districtScene();
  for(const leader of leaders){
    leader.houses=MAX_HOUSES;
    leader.industry={gold:3,lumber:3};
  }
  assert.ok(frame(ESTATE_X,128).triangles<80000);
  assert.ok(frame(0,478).triangles<150000);
});

test('Worker strides, loads and mine wheels advance between ticks and hold on pause',()=>{
  const {frame,field,leaders,scene,state}=districtScene();
  const miner={site:'gold',job:'gold',distance:2100,work:30};
  leaders[0].peasants.push(miner);
  const sample=()=>{
    const {batches:[body,legs,,ore]}=frame(ESTATE_X,128);
    const wheel=scene.children[0].children.find(node=>node.children.length===3).children[2];
    return [body,legs,ore].map(mesh=>mesh.instanceMatrix.array.slice(0,16)).concat(wheel.rotation.z);
  };
  const first=sample();
  state.accumulator=.06;
  const second=sample();
  first.forEach((value,i)=>assert.notDeepEqual(value,second[i]));
  state.paused=true;
  assert.deepEqual(sample(),second);
  state.paused=false;
  state.syncInterval=.1;
  state.accumulator=0;
  field.time=.96;
  const remote=sample();
  const expected=workerPose(miner,0,-.4);
  assert.ok(Math.abs(remote[0][12]-expected.x)<.0001);
  field.time=.98;
  const next=sample();
  remote.forEach((value,i)=>assert.notDeepEqual(value,next[i]));
  assert.equal(miner.distance,2100);
});

test('Frontier culls woodland strips outside the formation and uses distant pines at map scale',()=>{
  const {frame,field}=districtScene();
  assert.equal(frame(-80,92).triangles,0,'the opening march is clear of both estates');
  for(const side of [1,-1]){
    const yard=frame(side*-118,69);
    assert.ok(yard.triangles>0&&yard.triangles<20000,'the yard sees only the edge of the estate');
    const camp=frame(side*ESTATE_X,128);
    assert.ok(camp.triangles>30000&&camp.triangles<80000,'the central district retains close-up detail');
    field.sun.shadow.needsUpdate=false;
    frame(side*ESTATE_X,128);
    assert.equal(field.sun.shadow.needsUpdate,false,'a steady view reuses its shadows');
  }
  const map=frame(0,478);
  assert.ok(map.triangles>0&&map.triangles<150000);
});

test('Crew batches preserve mirrored paths and cargo without growing the scene across hires and restarts',()=>{
  const {frame,leaders,scene}=districtScene();
  const nodes=()=>{let n=0;scene.traverse(()=>n++);return n;};
  const before=nodes();
  for(const l of leaders){
    l.houses=MAX_HOUSES;
    l.peasants=Array.from({length:MAX_CREW},(_,j)=>({
      site:j%2?'gold':'lumber',distance:2100,work:j%3?30:0,
    }));
  }
  for(const index of [0,3]){
    const {batches}=frame(estates[index].x,128);
    const houses=scene.children[index].children.find(node=>node.isInstancedMesh);
    assert.equal(houses.count,MAX_HOUSES);
    assert.equal(houses.instanceMatrix.count,MAX_HOUSES);
    assert.deepEqual(batches.map(mesh=>mesh.count),[100,200,200,33,33]);
    const bodies=batches[0],matrix=new THREE.Matrix4(),world=new THREE.Vector3();
    for(const j of [0,1,MAX_CREW-1]){
      const point=workerPose(leaders[index].peasants[j],j,.4);
      bodies.getMatrixAt(j,matrix);
      world.setFromMatrixPosition(matrix).applyMatrix4(bodies.matrixWorld);
      assert.ok(Math.abs(world.x-(index? -point.x:point.x))<.0001);
      assert.ok(Math.abs(world.z-point.z)<.0001);
    }
  }
  assert.equal(frame(0,478).batches.length,30);
  assert.equal(frame(0,478,390,480).batches.length,0,'hide workers at subpixel map scale');
  assert.equal(frame(0,92).batches.length,0,'no worker submissions at the bridge');
  leaders.forEach(foundKeep);
  assert.equal(frame(ESTATE_X,128).batches.length,0);
  assert.equal(nodes(),before);
});
