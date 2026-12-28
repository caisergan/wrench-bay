// When does the hot rod burn? 19 situations: longest flame, pops, smoke, share of frames drawn.   node docs/asset-remake/tools/cars-test/rod-when.mjs "$PWD"
const C=await import(process.argv[2]+'/src/models/cars.js'); C.createCar({type:'sedan',color:1});
const run=(name,setup,script,want)=>{const c=C.createCar({type:'hotrod',color:0x3b82c4});c.setRestore(3);let ev={burst:0,pop:0};c.onFlame(e=>ev[e]++);setup?.(c);let t=0,max=0,blue=0,smoke=0,heat=0,vis=0,n=0;
 const f=()=>{let m=null;c.group.traverse(o=>{if(o.name==='car-fire')m=o;});return m;};
 for(const [sec,sp,act] of script){act?.(c);for(let i=0;i<sec*60;i++){t+=1/60;const v=typeof sp==='function'?sp(i/60):sp;c.group.position.z+=v/60*(c.group.rotation.y?-1:1);c.update(1/60,v);n++;const m=f();if(m){const F=m.userData.fire;if(m.visible)vis++;for(let j=0;j<8;j++){if(F.pipe[j*4+1]>.5)blue=Math.max(blue,F.pipe[j*4]);else max=Math.max(max,F.pipe[j*4]);}heat=Math.max(heat,F.heat);}
  c.group.traverseVisible(o=>{if(o.name==='car-smoke')smoke++});}}
 const got={fire:max>0.1,blue:blue>0.05,smoke:smoke>0}, bad=Object.entries(want).filter(([k,v])=>got[k]!==v);
 console.log((bad.length?'FAIL ':'ok   ')+name.padEnd(34),'longest',max.toFixed(2),'blue',blue.toFixed(2),'heat',heat.toFixed(2),'bursts',ev.burst,'pops',ev.pop,'smoke frames',smoke,'drawn',(vis/n*100).toFixed(0)+'%');};
const D=c=>c.setDriver(0xf26b5b), no={fire:false,blue:false,smoke:false}, up=t=>Math.min(9.4,t*9), slow=t=>Math.min(2.3,t*2.2);
run('parked, empty',null,[[10,0]],no);
run('driver in, idling 12 s',D,[[12,0]],{fire:true,blue:true,smoke:false});
run('pull away hard',D,[[2,0],[3,up]],{fire:true,smoke:false});
run('cruise after pull away',c=>{D(c)},[[2,0],[2.5,up],[6,9.4]],{fire:true});
run('lift off at speed',D,[[1,0],[2,up],[2,9.4],[1,t=>Math.max(0,9.4-t*9)]],{fire:true});
run('rolls gently (2.3 m/s)',null,[[1,0],[4,slow]],{smoke:false});
run('rev, empty, on the floor',null,[[1,0],[3,0,c=>c.rev()]],{fire:true,smoke:false});
run('rev on a turntable (0.14 up)',c=>{c.group.position.y=0.14},[[1,0],[3,0,c=>c.rev()]],{fire:true});
run('rev on a lift (0.9 up)',c=>{c.group.position.y=0.9;D(c)},[[1,0],[3,0,c=>c.rev()]],no);
run('rev on the hook',c=>{c.setTowed(1);D(c)},[[1,0],[3,0,c=>c.rev()],[2,up]],no);
run('foam',c=>{D(c);c.setDirt(1)},[[2,0,c=>c.setFoam(1)],[2,0,c=>c.rev()]],{});
run('wet',c=>{D(c);c.setWet(true);c.update(.02,0)},[[3,0,c=>c.rev()]],no);
run('masked',c=>{D(c);c.setMasked(true);c.update(.02,0)},[[3,0,c=>c.rev()],[2,up]],no);
run('out of the booth, first 3 m',c=>{D(c);c.setMasked(true);c.update(.02,0);c.setMasked(false)},[[0.8,up]],no);
run('stage 0 rev and drive',c=>{c.setRestore(0);D(c)},[[2,0,c=>c.rev()],[2,up]],no);
run('stage 1 pull away',c=>{c.setRestore(1);D(c)},[[2,0],[2,up]],{fire:false,blue:false,smoke:true});
run('stage 2 rev',c=>{c.setRestore(2);D(c)},[[2,0],[2,0,c=>c.rev()]],{fire:false,blue:false,smoke:true});
run('stage 2 towed',c=>{c.setRestore(2);c.setTowed(1)},[[2,0],[2,up]],no);
run('engine problem',c=>{D(c);c.setProblems(['engine'])},[[1,0],[2,up]],{fire:false,blue:false});
