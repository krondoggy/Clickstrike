import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {createUnitModel} from '../src/unit-models.js';
import {equip} from '../skirmish/regalia.js';
import {TroopBatches} from '../skirmish/troop-batches.js';

function fixture(count,model='footman'){
  const scene=new THREE.Scene(),rigs=new THREE.Group();
  scene.add(rigs);
  for(let i=0;i<count;i++){
    const root=createUnitModel(model);
    root.position.set(i,1,i*2);
    root.rotation.y=.05*i;
    rigs.add(root);
  }
  const batches=new TroopBatches(scene,rigs);
  function draw(){
    batches.sync();
    scene.updateMatrixWorld();
    const draws=[];
    scene.traverseVisible(node=>{if(node.isInstancedMesh)draws.push(node);});
    return draws;
  }
  return {scene,rigs,batches,draw};
}

test('a wave shares draws by joint while preserving hidden subtrees, individual poses and promotions',()=>{
  const {rigs,batches,draw}=fixture(96);
  const [first,second]=rigs.children;
  const {body,armL,handL}=first.userData.limbs;
  let count=0;
  first.traverseVisible(node=>{if(node.geometry?.attributes.position.count)count++;});
  const opening=draw();
  assert.equal(opening.length,count);
  assert.ok(opening.every(mesh=>mesh.count===96));
  assert.equal(rigs.children.length,96);
  first.userData.limbs.armL.visible=false;
  second.userData.limbs.body.rotation.x=.8;
  rigs.children[2].visible=false;
  const moved=draw();
  const bodies=moved.find(mesh=>mesh.geometry===body.geometry);
  assert.equal(bodies.count,95);
  for(const joint of [armL,handL])assert.equal(moved.find(mesh=>mesh.geometry===joint.geometry).count,94);
  const matrix=new THREE.Matrix4();
  bodies.getMatrixAt(1,matrix);
  assert.deepEqual(matrix.elements,second.userData.limbs.body.matrixWorld.elements.map(Math.fround));
  equip(second,{rank:2});
  const promoted=draw();
  assert.equal(promoted.find(mesh=>mesh.geometry===second.userData.limbs.armL.geometry).count,1);
  assert.equal(promoted.find(mesh=>mesh.geometry===armL.geometry).count,93);
  batches.destroy();
});

test('mirrored wings keep their orientation and use positive instance determinants',()=>{
  const {rigs,draw,batches}=fixture(8,'gryphon');
  const wing=rigs.children[3].userData.limbs.wingL;
  const mesh=draw().find(instance=>instance.geometry===wing.geometry);
  const local=new THREE.Matrix4();
  mesh.getMatrixAt(3,local);
  assert.ok(local.determinant()>0);
  assert.ok(mesh.matrixWorld.determinant()<0);
  const actual=mesh.matrixWorld.clone().multiply(local);
  assert.ok(actual.elements.every((v,i)=>Math.abs(v-wing.matrixWorld.elements[i])<1e-5));
  batches.destroy();
});

test('growing and retiring batches releases instance buffers only, and small waves render directly',()=>{
  const {scene,rigs,batches,draw}=fixture(8);
  const opening=draw();
  let disposed=0,shared=0;
  const onDispose=()=>shared++;
  for(const mesh of opening){
    mesh.addEventListener('dispose',()=>disposed++);
    mesh.geometry.addEventListener('dispose',onDispose);
    mesh.material.addEventListener('dispose',onDispose);
  }
  const added=createUnitModel('footman');
  rigs.add(added);
  const expanded=draw();
  assert.equal(disposed,opening.length);
  assert.ok(expanded.every(mesh=>mesh.count===9));
  for(const mesh of expanded)mesh.addEventListener('dispose',()=>disposed++);
  rigs.remove(added,rigs.children[0]);
  assert.equal(draw().length,0);
  assert.equal(rigs.parent,scene);
  for(let i=0;i<60;i++)draw();
  assert.equal(disposed,opening.length+expanded.length);
  rigs.add(added);
  const rebuilt=draw();
  for(const mesh of rebuilt)mesh.addEventListener('dispose',()=>disposed++);
  batches.destroy();
  assert.equal(rigs.parent,scene);
  assert.equal(disposed,opening.length+expanded.length+rebuilt.length);
  assert.equal(shared,0);
  for(const mesh of opening){
    mesh.geometry.removeEventListener('dispose',onDispose);
    mesh.material.removeEventListener('dispose',onDispose);
  }
});
