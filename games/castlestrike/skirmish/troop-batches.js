import * as THREE from '../vendor/three.module.js';

const MIN_TROOPS=8, RETIRE_AFTER=60;

// Troops share a figure material and each joint of a given model, team and
// equipment tier shares geometry. Keep every soldier's own animated skeleton
// for picking and footsteps, but submit matching joints in one draw.
export class TroopBatches {
  constructor(scene,unitGroup){
    this.scene=scene;
    this.rigs=unitGroup;
    this.draws=new THREE.Group();
    this.batches=new Map();
  }

  collect(node,flipped){
    if(!node.visible)return;
    const {scale,geometry}=node;
    if(scale.x*scale.y*scale.z<0)flipped=!flipped;
    if(node.isMesh&&geometry.attributes.position.count){
      const key=flipped?-geometry.id-1:geometry.id;
      let batch=this.batches.get(key);
      if(!batch){
        batch={joints:[],mesh:null,idle:0,flipped};
        this.batches.set(key,batch);
      }
      batch.joints.push(node);
    }
    for(const child of node.children)this.collect(child,flipped);
  }

  upload(batch){
    const {joints,flipped}=batch;
    let mesh=batch.mesh;
    if(!mesh||mesh.instanceMatrix.count<joints.length){
      if(mesh){this.draws.remove(mesh);mesh.dispose();}
      const joint=joints[0];
      mesh=batch.mesh=new THREE.InstancedMesh(joint.geometry,joint.material,
        Math.max(4,THREE.MathUtils.ceilPowerOfTwo(joints.length)));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.receiveShadow=joint.receiveShadow;
      mesh.castShadow=joint.castShadow;
      // WarField already culls troops against the camera. An instance sphere
      // would go stale as both the camera and the troops move.
      mesh.frustumCulled=false;
      if(flipped)mesh.scale.x=-1;
      this.draws.add(mesh);
    }
    mesh.visible=true;
    mesh.count=joints.length;
    const matrices=mesh.instanceMatrix;
    for(let i=0;i<joints.length;i++){
      mesh.setMatrixAt(i,joints[i].matrixWorld);
      if(flipped){
        // Three uses the sign of the draw's world matrix for face winding.
        // Move the wing reflection to the draw and cancel it in each instance.
        const a=matrices.array,k=i*16;
        a[k]*=-1;a[k+4]*=-1;a[k+8]*=-1;a[k+12]*=-1;
      }
    }
    matrices.needsUpdate=true;
    joints.length=0; // a retired batch must never keep a soldier or match alive
    batch.idle=0;
  }

  sync(){
    let visible=0;
    for(const root of this.rigs.children)if(root.visible&&++visible===MIN_TROOPS)break;
    if(visible>=MIN_TROOPS){
      // Detach the source hierarchy so Three won't update every joint twice.
      // It stays intact for raycasts against the original unitGroup.children.
      if(!this.draws.parent){
        this.scene.remove(this.rigs);
        this.scene.add(this.draws);
      }
      this.rigs.updateMatrixWorld();
      this.collect(this.rigs,false);
    }else if(this.draws.parent){
      this.scene.remove(this.draws);
      this.scene.add(this.rigs);
    }
    for(const [key,batch] of this.batches){
      if(batch.joints.length)this.upload(batch);
      else{
        batch.mesh.visible=false;
        // Briefly reuse instance buffers across pans and hidden animation poses.
        if(++batch.idle>RETIRE_AFTER){
          this.draws.remove(batch.mesh);
          batch.mesh.dispose();
          this.batches.delete(key);
        }
      }
    }
  }

  destroy(){
    if(this.draws.parent){
      this.scene.remove(this.draws);
      this.scene.add(this.rigs);
    }
    for(const {mesh} of this.batches.values())mesh.dispose();
    this.draws.clear();
    this.batches.clear();
  }
}
