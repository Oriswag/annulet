// The box you can open: lid, charging case, ring. The things themselves are in parts3d.js.
// Box3D(canvas) gives { go(step), step(dt), turn(by), finish(colour), glow(on) }. Steps: 0 closed, 1 lid off, 2 case in front of you, open, 3 the ring.
window.Box3D = function (canvas) {
  if (!window.THREE) return null;
  const T = THREE, P = Math.PI, parts = AnnuletParts(T), phone = matchMedia('(hover:none) and (pointer:coarse)').matches, clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k;
  let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 20, 2000);

  // A bright photo studio, the same light as in the pictures.
  const studio = new T.Scene(), light = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  studio.add(new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.MeshBasicMaterial({ color: 0x77787e, side: T.BackSide })));
  light(34, 24, -14, 34, 6, 6); light(6, 36, 34, 8, 14, 8); light(5, 30, -34, 4, 12, 6); light(40, 10, 0, 6, 42, 1.3); light(50, 8, 0, -14, 34, .8);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(studio, .03).texture;
  const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(-110, 260, 90); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 14; sun.shadow.blurSamples = 20; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 60, far: 520 }); scene.add(sun);

  const box = parts.box(phone ? 1024 : 2048), { base, lid, kase, ring, look } = box, all = new T.Group(); all.add(base, lid); scene.add(all);
  box.under.removeFromParent(); look.paper.color.set(0x161618);
  const shine = () => { const chrome = new T.PMREMGenerator(renderer).fromScene(parts.studio(), .035).texture; for (const m of [ring.metal, look.mark, look.wordFoil]) m.envMap = chrome; }; shine(); ring.metal.envMapIntensity = 1.5; look.mark.envMapIntensity = look.wordFoil.envMapIntensity = 2;
  all.traverse(o => { o.receiveShadow = false; }); kase.traverse(o => { o.castShadow = false; });
  const floor = new T.Mesh(new T.CircleGeometry(150, 64), new T.ShadowMaterial({ opacity: .2 })); floor.rotation.x = -P / 2; floor.receiveShadow = true; scene.add(floor);
  const soft = document.createElement('canvas'); soft.width = soft.height = 256; { const g = soft.getContext('2d'); g.shadowColor = '#000'; g.shadowBlur = 34; g.shadowOffsetX = 512; g.fillRect(56 - 512, 56, 144, 144); }
  const blob = new T.Mesh(new T.PlaneGeometry(142, 142), new T.MeshBasicMaterial({ map: new T.CanvasTexture(soft), transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); blob.rotation.x = -P / 2; blob.position.y = .05; all.add(blob);

  // The ring hangs in a holder, so it can lean towards you while it turns.
  const holder = new T.Group(); kase.seat.add(holder); holder.add(ring);
  const HOME = kase.position.y, touch = ring.touch.material; touch.emissive = new T.Color(0xe9bf59); touch.emissiveMap = parts.glow(); touch.emissiveIntensity = 0;

  // Every part has its own way from 0 to 1. A part waits for the one before it, forwards and backwards.
  const at = { lid: 0, rise: 0, open: 0, ring: 0, glow: 0, box: -.5, kase: 0, spin: 0 }, vel = {}, push = { box: 0, kase: 0, spin: 0 }; for (const k in at) vel[k] = 0;
  const SPEED = { lid: 11, rise: 24, open: 34, ring: 26, glow: 160, box: 26, kase: 26, spin: 26 };
  const SPACE = { top: 150, low: 185 }; // pixels above and below that belong to the words
  let want = 0, W = 0, H = 0, dirty = true, lit = false, calm = 0;
  const near = (v, home) => home + Math.round((v - home) / (2 * P)) * 2 * P, REST = { box: -.5, kase: 0, spin: 0 };
  const goals = () => ({
    lid: want >= 1 || at.rise > .03 ? 1 : 0,
    rise: want >= 2 ? +(at.lid > .8) : +(at.open > .05),
    open: want >= 2 ? +(at.rise > .62) : +(at.ring > .03),
    ring: want >= 3 && at.open > .82 ? 1 : 0,
    glow: +(lit && at.ring > .5)
  });
  // Thrown away by the phone in the background: make the light again, or everything comes back black.
  canvas.addEventListener('webglcontextrestored', () => { scene.environment = new T.PMREMGenerator(renderer).fromScene(studio, .03).texture; shine(); dirty = true; });
  const size = () => { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false); camera.aspect = W / H; dirty = true; };
  const api = {
    /** Which thing you hold right now. */
    get holding() { return want >= 3 ? 'spin' : want === 2 ? 'kase' : 'box'; },
    go(n, now) { want = n; lit = false; dirty = true; if (now) { for (let i = 0; i < 5; i++) Object.assign(at, goals()); for (const k in REST) { at[k] = REST[k]; push[k] = 0; } for (const k in vel) vel[k] = 0; } },
    turn(by) { const k = api.holding; at[k] += by; push[k] = by; dirty = true; },
    glow(on) { lit = on; if (on) calm = 0; dirty = true; },
    finish(name) { ring.paint(name); dirty = true; },
    ready: box.ready.then(() => { dirty = true; }),
    step(dt, held, idle) {
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) size();
      const g = goals(); let move = 0;
      for (const k in REST) if (k !== api.holding || lit) { // held, the ring turns its front to you
        g[k] = near(at[k], REST[k]); push[k] = 0; }
      for (let n = 0; n < 2; n++) for (const k in g) { const s = SPEED[k], c = 2 * Math.sqrt(s); vel[k] += (s * (g[k] - at[k]) - c * vel[k]) * dt / 2; at[k] += vel[k] * dt / 2; move += Math.abs(vel[k]) + Math.abs(g[k] - at[k]); }
      const h = api.holding; calm = lit || at.ring < .9 ? 0 : calm + dt; if (!lit) vel[h] = 0; if (!held && !lit) { push[h] *= Math.pow(.04, dt); at[h] += push[h] + (idle && h === 'spin' && calm > 1.6 ? dt * .3 : 0); } move += Math.abs(push[h]) * 9 + (idle && h === 'spin' ? 1 : 0);
      if (!dirty && move < .003) return; dirty = false;
      const L = clamp(at.lid), C = clamp(at.rise), O = clamp(at.open), R = clamp(at.ring);
      // The lid comes off slowly at first, because the air has to get in.
      lid.position.y = parts.GAP + 230 * Math.pow(L, 2.6); lid.visible = L < .97;
      // What you no longer need sinks out of sight.
      all.rotation.y = at.box; const fall = 210 * C * C, drop = 130 * R * R; base.position.y = -fall; floor.position.y = -fall; blob.position.y = .05 - fall; kase.position.y = HOME + fall + 30 * C - drop; kase.rotation.y = at.kase; kase.lid.rotation.x = -1.95 * O;
      holder.position.y = 10 * R + drop; holder.rotation.set(.34 * R, 0, -.14 * R); ring.rotation.y = at.spin + .2 * R; touch.emissiveIntensity = Math.max(0, at.glow) * 2.6;
      // The camera follows what you hold, in the free space between the words. wide and tall are the millimetres that have to fit.
      const by = (a, b, c, d) => mix(mix(mix(a, b, L), c, C), d, R), free = Math.max(220, H - SPACE.top - SPACE.low), px = Math.min(W * .92 / by(118, 118, 56, 30), free / by(100, 122, 64, 25)), dist = H / px / (2 * Math.tan(12 * P / 180)), up = by(.46, .86, .5, .26), y = by(24, 24, 81, 77);
      camera.setViewOffset(W, H, 0, (SPACE.low - SPACE.top) / 2, W, H); camera.position.set(0, y + Math.sin(up) * dist, Math.cos(up) * dist); camera.lookAt(0, y, 0);
      renderer.render(scene, camera);
    }
  };
  api.finish('silver'); size(); return api;
};
