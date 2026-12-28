// Does anything of a wreck stick out of its tarp (tarpShape in cars.js)?   node docs/asset-remake/tools/cars-test/tarp.mjs "$PWD"
import * as THREE from 'three';
const root=process.argv[2], C=await import(root+'/src/models/cars.js'); C.createCar({type:'sedan',color:1});
for (const id of ['bubble','surfvan','woody','finback','gt','hotrod']) { const t0=performance.now(), t=C.tarpShape(id), ms=performance.now()-t0;
 // does anything of the wreck stick out?
 const m=new THREE.Mesh(t.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})); m.updateMatrixWorld(); const rc=new THREE.Raycaster(); let out=0,worst=0,where=null;
 const c=C.createCar({type:id,color:0x5aa9e6}); c.setRestore(0); for(let i=0;i<90;i++)c.update(1/60,0); c.group.updateMatrixWorld(true); const v=new THREE.Vector3(), seen=new Set();
 c.group.traverseVisible(o=>{ if(!o.isMesh)return; const g=o.geometry,p=g.attributes.position; const it=g.index?g.index.array:Array.from({length:p.count},(_,i)=>i); const u=[...new Set(it)]; for(let q=0;q<u.length;q+=3){v.fromBufferAttribute(p,u[q]).applyMatrix4(o.matrixWorld); if(v.y<0.2)continue; const k=v.toArray().map(e=>e.toFixed(2)).join(); if(seen.has(k))continue; seen.add(k); rc.set(new THREE.Vector3(v.x,3,v.z),new THREE.Vector3(0,-1,0)); const h=rc.intersectObject(m)[0]; const d=h?v.y-h.point.y:v.y; if(d>0.002){out++; if(d>worst){worst=d;where=v.toArray().map(e=>+e.toFixed(2));}} } });
 console.log(id,'tris',t.geometry.index.count/3,'size',t.width.toFixed(2),t.length.toFixed(2),t.height.toFixed(2),ms.toFixed(0)+' ms','points out',out,worst.toFixed(3),where);
}
