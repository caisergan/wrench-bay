// Takes the pictures in docs/asset-remake/img (four at a time). In the preview page's console: fetch this file and eval it, with a small local
// server on 127.0.0.1:5291 that writes each POSTed data URL to cars-<name>.jpg.
(async()=>{const base='/src/models/preview-cars.html?view=sheet';const run='for(let i=0;i<100;i++)car.update(1/60,0)';
const L=[['sedan-new','&type=sedan&big=0,1'],['sedan-old','&type=sedan&big=0,1&side=old'],['sedan-side','&type=sedan&big=2,3&color=f26b5b'],
['sports-new','&type=sports&big=0,1&color=d94848&k=0.95'],['sports-old','&type=sports&big=0,1&color=d94848&side=old'],['vip-new','&type=sports&vip&big=0,1&k=0.95'],['vip-old','&type=sports&vip&big=0,1&side=old'],['sports-side','&type=sports&big=2,3&color=d94848'],
['game-sedan-new','&type=sedan&big=6,7,8&k=2.6'],['game-sedan-old','&type=sedan&big=6,7,8&k=2.6&side=old'],['game-sports-new','&type=sports&vip&big=6,7,8&k=2.6'],['game-sports-old','&type=sports&vip&big=6,7,8&k=2.6&side=old'],
['sedan-hood-door','&type=sedan&big=0&k=1.05&color=8fd1b0&state='+encodeURIComponent("car.setProblems(['battery']);car.setDoor('L');car.setDriver(0xf26b5b);"+run)],
['sedan-damage','&type=sedan&big=0,1&color=f26b5b&state='+encodeURIComponent("car.setProblems(['paint','tire','tire','engine']);car.setTyreStory('flat');car.setDriver(0x2a9d8f);"+run)],
['dark-light','&type=sports&big=0,1&color=1d2026&k=0.95'],['cream','&type=sedan&big=0,1&color=f2e8d5']];
const out=[];
const take=async([n,q],i)=>{const f=document.createElement('iframe');f.style.cssText=`position:fixed;left:${i*40}px;top:0;width:1200px;height:560px;z-index:99;border:0`;document.body.append(f);
await new Promise(r=>{f.onload=r;f.src=base+q});for(let k=0;k<100&&!f.contentWindow.__shot;k++)await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,350));
const d=f.contentWindow.__shot(0.7);await fetch('http://127.0.0.1:5291/'+n,{method:'POST',body:d});out.push(n+':'+Math.round(d.length*0.75/1024)+'k');f.remove()};
for(let i=0;i<L.length;i+=4)await Promise.all(L.slice(i,i+4).map(take));window.__done=out.join(' ')})();
