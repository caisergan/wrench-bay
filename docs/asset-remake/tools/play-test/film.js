// In the lab page: a film of the scene that is open, frame by frame (no real time needed, no sound), sent to receive.py (port 5291), which keeps the last one.
//   (await import('/docs/asset-remake/tools/play-test/film.js')).film({ secs: 32, at: (stage) => [x, y, z], view: { az, el, d }, crop: [x, y, w, h] })
// Left: the game camera, cut to crop (in points of the 430 x 932 phone); right: a camera that follows at(). H.264 as a raw stream: ffmpeg -r 30 -i in.h264 -c copy out.mp4
export async function film({ secs, at, view = { az: 0.4, el: 0.42, d: 4.4, fov: 30 }, crop = [45, 330, 340, 340], fps = 30, H = 640, name = 'film' }) {
  const { gameCamera } = await import('/src/models/lab/game-view.js'), { stage, M } = window.__lab, T = M.THREE, r = stage.renderer, gw = Math.round((H * crop[2]) / crop[3] / 2) * 2, W = gw + 8 + H, out = document.createElement('canvas'), g = out.getContext('2d'), cam = new T.PerspectiveCamera(), eye = new T.Vector3(), parts = []; out.width = W; out.height = H;
  const enc = new VideoEncoder({ output: (c) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); parts.push(b); }, error: (e) => { throw e; } }); enc.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 1.0e6, framerate: fps, avc: { format: 'annexb' } });
  const n = Math.round(secs * fps); for (let i = 0; i < n; i++) {
    stage.step(1 / 60); stage.step(1 / 60); r.setPixelRatio(2); r.setSize(430, 932, false); gameCamera(cam, 0, 0); r.render(stage.scene, cam); g.fillStyle = '#26343f'; g.fillRect(0, 0, W, H); g.drawImage(r.domElement, crop[0] * 2, crop[1] * 2, crop[2] * 2, crop[3] * 2, 0, 0, gw, H);
    const p = at(stage); if (i) eye.lerp(new T.Vector3(...p), 0.12); else eye.set(...p); r.setPixelRatio(1); r.setSize(H, H, false); cam.fov = view.fov ?? 30; cam.aspect = 1; cam.near = 0.1; cam.far = 140; cam.position.set(eye.x + Math.sin(view.az) * Math.cos(view.el) * view.d, eye.y + Math.sin(view.el) * view.d, eye.z + Math.cos(view.az) * Math.cos(view.el) * view.d); cam.lookAt(eye); cam.updateProjectionMatrix(); r.render(stage.scene, cam); g.drawImage(r.domElement, gw + 8, 0, H, H);
    const f = new VideoFrame(out, { timestamp: (i * 1e6) / fps }); enc.encode(f, { keyFrame: i % 90 === 0 }); f.close(); if (enc.encodeQueueSize > 8) await new Promise((k) => setTimeout(k, 0));
  }
  await enc.flush(); const blob = new Blob(parts); await fetch('http://127.0.0.1:5291/' + name + '.h264', { method: 'POST', body: blob, mode: 'no-cors' }); return `${n} frames, ${(blob.size / 1e6).toFixed(2)} MB`;
}
