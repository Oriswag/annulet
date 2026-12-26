// The Annulet ring in 3D. Built from numbers (no model file), the same one as in the app.
// Units are millimetres. The same shape as in the app.
window.Ring3D = function (canvas) {
  if (!window.THREE) return null;
  const T = THREE;
  const touch = matchMedia('(hover:none) and (pointer:coarse)').matches; // a phone keeps one size of picture: making a new one while it scrolls is a visible hitch
  const OUT = 11.4, IN = 9.35, H = 7;
  const FINISH = {
    silver: { color: 0xdfe0e3, rough: .13, coat: 0 },
    black: { color: 0x3d3f45, rough: .2, coat: .6 },
    gold: { color: 0xf2d08a, rough: .15, coat: 0 }
  };
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  const scene = new T.Scene(), DIST = 90;
  const camera = new T.PerspectiveCamera(24, 1, 1, 300);
  camera.position.z = DIST;

  // A photo studio: dark room, a big soft light on top, tall strips at the sides.
  const studio = new T.Scene();
  const light = (w, h, x, y, z, v, tint = 0xffffff) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(v), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  studio.add(new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.MeshBasicMaterial({ color: 0x08080a, side: T.BackSide })));
  light(26, 14, 0, 26, 6, 9);
  light(5, 34, -26, 4, 8, 11);
  light(3, 30, 27, 2, 10, 13);
  for (let i = 0; i < 7; i++) light(46 - i * 4, 4.2, 0, -7 - i * 3.4, 30 - i * 2.4, [.35, .7, 1.2, 1.9, 2.6, 2.2, 1.2][i]); // soft front fill, so the band never goes black
  light(11, 24, -19, -16, 22, 5.5); light(5, 26, 11, -19, 26, 9); light(8, 20, 27, -13, 12, 5); // chrome needs bright and dark side by side
  light(30, 9, -2, -29, 12, 3.4); light(24, 8, 2, -31, 3, 5); light(5, 18, -17, -27, 6, 9); // what the front sees when the ring leans back
  light(16, 9, -8, 7, 34, 2.4);
  light(5, 12, 13, 4, 32, 1.6);
  light(12, 12, 14, 12, -24, 3);
  light(1.6, 20, -20, -4, -20, 3, 0xffe9bd);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio, .035).texture;

  const tilt = new T.Group(), spin = new T.Group();
  tilt.add(spin); scene.add(tilt);

  // Metal shell: rounded edges, seen as one lathe profile from inner lip, around the outside, to the other lip.
  const lip = IN + .42, f = .85, pts = [], h2 = H / 2;
  const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new T.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
  arc(lip + .22, -h2 + .22, .22, -Math.PI, -Math.PI / 2, 8);
  arc(OUT - f, -h2 + f, f, -Math.PI / 2, 0, 18);
  for (let i = 1; i < 12; i++) { const y = -h2 + f + (H - 2 * f) * i / 12; pts.push(new T.Vector2(OUT, y)); }
  arc(OUT - f, h2 - f, f, 0, Math.PI / 2, 18);
  arc(lip + .22, h2 - .22, .22, Math.PI / 2, Math.PI, 8);
  const metal = new T.MeshPhysicalMaterial({ metalness: 1, envMapIntensity: 1.15 });
  spin.add(new T.Mesh(new T.LatheGeometry(pts, 220), metal));

  // Dark, glossy inside with a comfort curve.
  const inner = [];
  for (let i = 0; i <= 28; i++) { const y = h2 - .2 - (H - .4) * i / 28, k = Math.abs(y / h2); inner.push(new T.Vector2(IN + .42 * Math.pow(k, 5), y)); }
  const innerMat = new T.MeshPhysicalMaterial({ color: 0x17181b, metalness: .35, roughness: .3, clearcoat: 1, clearcoatRoughness: .24 });
  spin.add(new T.Mesh(new T.LatheGeometry(inner, 200), innerMat));

  // Touch window on the outside.
  const paint = (fn, w = 1024, h = 860) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const plus = (g, w, h) => { const x = w * .67, y = h * .5, L = h * .235, k = h * .042; g.beginPath(); g.roundRect(x - L, y - k, 2 * L, 2 * k, k); g.roundRect(x - k, y - L, 2 * k, 2 * L, k); g.fill(); };
  const face = paint((g, w, h) => {
    g.fillStyle = '#08080a'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 96); g.fill();
    g.strokeStyle = '#3a3b40'; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#e9e9ec'; plus(g, w, h);
    g.fillStyle = '#8b8c92'; for (const y of [.3, .7]) { g.beginPath(); g.roundRect(w * .1, h * y - 34, 40, 68, 14); g.fill(); }
  });
  const glow = paint((g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 90; plus(g, w, h); plus(g, w, h); });
  const A = .5, touchMat = new T.MeshPhysicalMaterial({ map: face, transparent: true, roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .4, emissive: 0xe9bf59, emissiveMap: glow, emissiveIntensity: 0 });
  spin.add(new T.Mesh(new T.CylinderGeometry(OUT + .02, OUT + .02, 4.75, 48, 1, true, -A / 2, A), touchMat));

  // Microphone pinhole.
  const pin = new T.Mesh(new T.CircleGeometry(.24, 24), new T.MeshBasicMaterial({ color: 0x050506 }));
  pin.position.set(Math.sin(-.78) * (OUT + .025), 0, Math.cos(-.78) * (OUT + .025)); pin.rotation.y = -.78; spin.add(pin);

  // Sensor bumps with their lights, opposite the touch window.
  const leds = [], domeGeo = new T.SphereGeometry(1, 36, 24);
  const bump = (a, r, lamps) => {
    const g = new T.Group(); g.position.set(Math.sin(a) * (IN + .02), 0, Math.cos(a) * (IN + .02)); g.rotation.y = a + Math.PI;
    const d = new T.Mesh(domeGeo, new T.MeshPhysicalMaterial({ color: 0x3b3e42, roughness: .06, metalness: .1, clearcoat: 1, transparent: true, opacity: .55 }));
    d.scale.set(r, r * 1.15, .5); g.add(d);
    for (const [x, y, col, s] of lamps) {
      const m = new T.Mesh(new T.CircleGeometry(s, 24), new T.MeshBasicMaterial({ color: col, toneMapped: false }));
      m.position.set(x, y, .56); g.add(m); leds.push({ m, base: new T.Color(col) });
    }
    spin.add(g);
  };
  bump(Math.PI, 1.28, [[0, 0, 0x8f959c, .5]]);
  bump(Math.PI - .3, .92, [[0, .36, 0x5dffa0, .2], [0, -.36, 0x5dffa0, .2]]);
  bump(Math.PI + .3, .92, [[0, .36, 0x5dffa0, .2], [0, -.36, 0xff5a52, .2]]);

  // Pose: x and y are pixels from the middle of the canvas, d is the ring's width in pixels, light 0 to 1.
  const cur = { x: 0, y: 0, d: 200, rx: .5, ry: 0, rz: 0, press: 0, led: .1, light: 0, lift: 0, box: 0, lid: 0 }, goal = { ...cur }, vel = {};
  for (const k in cur) vel[k] = 0;
  let W = 1, H1 = 1, dirty = true, beat = 1, fine = false;
  const want = { color: new T.Color(), rough: .13, coat: 0 };
  const perPx = () => 2 * Math.tan(12 * Math.PI / 180) * DIST / H1;
  function size() {
    W = canvas.clientWidth || 1; H1 = canvas.clientHeight || 1;
    const dpr = devicePixelRatio || 1; // finer while the phone is there, so the app on it can be read
    renderer.setPixelRatio(touch ? Math.min(2.5, dpr) : fine ? Math.max(Math.min(2, dpr), Math.min(dpr < 2 ? 2 : 3, Math.sqrt(9e6 / (W * H1)))) : Math.min(2, dpr));
    renderer.setSize(W, H1, false); camera.aspect = W / H1; camera.updateProjectionMatrix(); dirty = true;
  }
  // Flat things that live in the same space as the ring, so its front really covers them and its back does not.
  const flat = []; let box3d = null;
  const put = (m, x, y, w, h, o, z = 0) => { const u = perPx(); m.visible = o > .004; m.position.set(x * u, -y * u, z * u); m.scale.set(w * u, h * u, 1); m.material.opacity = o; dirty = true; };
  const api = {
    cur, goal, get W() { return W; }, get H() { return H1; },
    finish(name, now) { const k = FINISH[name]; want.color.set(k.color); want.rough = k.rough; want.coat = k.coat; if (now) { metal.color.copy(want.color); metal.roughness = k.rough; metal.clearcoat = k.coat; } metal.clearcoatRoughness = .08; dirty = true; },
    to(p, now) {
      if (p.ry !== undefined) { while (cur.ry - p.ry > Math.PI) cur.ry -= 2 * Math.PI; while (p.ry - cur.ry > Math.PI) cur.ry += 2 * Math.PI; }
      Object.assign(goal, p);
      if (now) for (const k in p) { cur[k] = p[k]; vel[k] = 0; dirty = true; }
    },
    kick(k, v) { vel[k] += v; dirty = true; },
    /** A word. put(x, y, size, opacity): pixels from the middle of the canvas. */
    word(text, font = 64) {
      const c = document.createElement('canvas'), g = c.getContext('2d'), f = `400 ${font * 2}px Jost, Futura, sans-serif`;
      g.font = f; c.width = Math.ceil(g.measureText(text).width) + 24; c.height = Math.ceil(font * 2.9);
      g.font = f; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 12, c.height * .5);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
      m.visible = false; m.renderOrder = 5; scene.add(m); flat.push(m);
      const k = c.width / c.height;
      return { text, ratio: (c.width - 24) / (font * 2), put: (x, y, px, o, z) => put(m, x, y, px * 1.45 * k, px * 1.45, o, z), free() { scene.remove(m); t.dispose(); m.material.dispose(); m.geometry.dispose(); dirty = true; } };
    },
    /** A thin line that can run through the ring. */
    thread(color) {
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }));
      m.visible = false; m.renderOrder = 4; scene.add(m);
      return { put: (x, y0, y1, w, o) => put(m, x, (y0 + y1) / 2, w, Math.max(.01, y1 - y0), o) };
    },
    /** The iPhone with the app on it. put(x, y, width, turn, tilt, which screen, how far to the next, opacity) */
    phone(urls) {
      const g = new T.Group(), hw = .5, hh = 2796 / 1290 / 2, Z = -9; g.visible = false; scene.add(g);
      const box = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); return s; };
      const body = new T.ExtrudeGeometry(box(hw + .018, hh + .018, .145), { depth: .07, bevelEnabled: true, bevelThickness: .014, bevelSize: .014, bevelSegments: 5, curveSegments: 24 }); body.translate(0, 0, -.07);
      g.add(new T.Mesh(body, new T.MeshPhysicalMaterial({ color: 0x8d8e94, metalness: 1, roughness: .24, envMapIntensity: 1 })));
      const black = new T.Mesh(new T.ShapeGeometry(box(hw + .012, hh + .012, .139), 24), new T.MeshBasicMaterial({ color: 0x000000 })); black.position.z = .0155; g.add(black);
      const glass = new T.ShapeGeometry(box(hw - .012, hh - .012, .118), 24), p = glass.attributes.position, uv = glass.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + .5, p.getY(i) / (2 * hh) + .5);
      const crisp = t => { t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; }; // the smaller copies of a picture are what makes small letters soft
      const load = new T.TextureLoader(), tex = [], get = i => tex[i] || (tex[i] = crisp(load.load(urls[i], () => { dirty = true; })));
      const face = z => { const m = new T.Mesh(glass, new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); m.position.z = z; m.renderOrder = z > .0175 ? 2 : 1; g.add(m); return m; }, a = face(.017), b = face(.018);
      const show = (m, i) => { const t = get(i); if (m.material.map !== t) { const fresh = !m.material.map; m.material.map = t; if (fresh) m.material.needsUpdate = true; } };
      return { /** Gets everything ready while nothing moves, so the phone never stutters when it comes in. */
        warm(rest = () => true) { const next = i => { if (i >= urls.length) return; if (!rest()) { setTimeout(next, 150, i); return; } if (tex[i]) return next(i + 1); new T.ImageLoader().load(urls[i], async im => { try { await im.decode(); } catch (e) { } if (!tex[i]) { const t = tex[i] = crisp(new T.Texture(im)); t.needsUpdate = true; renderer.initTexture(t); dirty = true; } setTimeout(next, 120, i + 1); }); };
          const was = g.visible; show(a, 0); show(b, 1); g.visible = true; renderer.compile(scene, camera); g.visible = was; next(0); }, put(x, y, w, ry, rx, i, f, on) { g.visible = on; if (fine !== on) { fine = on; if (!touch) size(); } dirty = true; if (!on) return; const u = perPx() * (DIST - Z) / DIST; show(a, i); show(b, Math.min(urls.length - 1, i + 1)); b.material.opacity = f; b.visible = f > .004; g.position.set(x * u, -y * u, Z); g.scale.setScalar(w * u); g.rotation.set(rx, ry, 0); } };
    },
    /** The charging case: a round base with a post, and a see-through lid. After this, three more things can be posed:
        box 0 to 1 (the case comes up from below), lift (how high the ring floats over the post, in mm), lid (0 open, 1 closed). */
    withCase() {
      const g = new T.Group(), R = 18.4, TOP = -3.9, LOW = -17, HI = 8; tilt.add(g); g.visible = false;
      const turnOf = (prof, mat, n = 160) => { const m = new T.Mesh(new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), n), mat); return m; };
      const round = (cx, cy, rad, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; }), P = Math.PI;
      const satin = new T.MeshPhysicalMaterial({ color: 0x1b1c1f, metalness: .35, roughness: .36, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: .8 });
      const soft = new T.MeshPhysicalMaterial({ color: 0x0c0c0e, metalness: 0, roughness: .62, envMapIntensity: .7 });
      const base = new T.Group(); g.add(base);
      base.add(turnOf([[0, LOW], ...round(R - 3.6, LOW + 3.6, 3.6, -P / 2, 0, 16), ...round(R - .7, TOP - .1, .7, 0, P / 2), [R - 1.5, TOP + .6]], satin));
      base.add(turnOf([[R - 1.5, TOP + .6], [R - 1.9, TOP], [8.6, TOP - .5], [0, TOP - .5]], soft));
      base.add(turnOf([[8.7, TOP - .5], [8.35, TOP + .2], [8.2, 1.6], ...round(7.2, 1.8, 1, 0, P / 2), [0, 2.95]], satin)); // the post
      for (const a of [-.16, .16]) { const c = new T.Mesh(new T.SphereGeometry(.5, 20, 14), new T.MeshPhysicalMaterial({ color: 0xe9bf59, metalness: 1, roughness: .2 })); c.position.set(Math.sin(P + a) * 8.25, 0, Math.cos(P + a) * 8.25); base.add(c); } // the two contacts
      const lampMat = new T.MeshBasicMaterial({ color: 0xe9bf59, toneMapped: false, transparent: true });
      const lamp = new T.Mesh(new T.CylinderGeometry(R + .03, R + .03, .62, 24, 1, true, -.075, .15), lampMat); lamp.position.y = -9.2; base.add(lamp);
      const lid = new T.Group(); lid.position.set(0, TOP + .7, -R + .3); g.add(lid);
      const glassMat = new T.MeshPhysicalMaterial({ color: 0x1a1b1e, metalness: 0, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.7 });
      const h = HI - TOP - .7, shell = turnOf([[0, h], ...round(R - 5, h - 5, 5, P / 2, 0, 20), [R, 0]], glassMat); shell.position.z = R - .3; shell.renderOrder = 6; lid.add(shell);
      const rim = new T.Mesh(new T.TorusGeometry(R - .15, .26, 12, 160), satin); rim.rotation.x = P / 2; rim.position.z = R - .3; lid.add(rim);
      const pinG = new T.Mesh(new T.CapsuleGeometry(1.05, 7, 8, 24), satin); pinG.rotation.z = P / 2; pinG.position.set(0, TOP + .3, -R - .2); g.add(pinG); // the hinge
      const dark = (rad, y, o) => { const m = new T.Mesh(new T.PlaneGeometry(rad * 2, rad * 2), new T.MeshBasicMaterial({ map: paint((c, w) => { const k = c.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w / 2); k.addColorStop(0, `rgba(0,0,0,${o})`); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(0, 0, w, w); }, 256, 256), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -P / 2; m.position.y = y; g.add(m); return m; };
      dark(27, LOW - .1, .75); const under = dark(15.5, TOP + .12, .8);
      box3d = () => {
        const b = cur.box; g.visible = b > .01; spin.position.y = cur.lift; if (!g.visible) return;
        g.position.y = -(1 - b) * 75; lid.rotation.x = -(1 - Math.min(1, Math.max(0, cur.lid))) * 1.86;
        under.material.opacity = Math.max(0, 1 - Math.abs(cur.lift) / 16);
        lampMat.opacity = .12 + .88 * Math.min(1, Math.max(0, cur.led)) * beat;
        const L = Math.max(0, cur.light); satin.envMapIntensity = .8 * L; glassMat.envMapIntensity = 1.7 * L; soft.envMapIntensity = .7 * L;
      };
      dirty = true;
    },
    /** Where a part of the ring is on the screen, in pixels from the middle. */
    at(part) {
      const v = { touch: [0, 0, OUT], mic: [Math.sin(-.78) * OUT, 0, Math.cos(-.78) * OUT], lights: [0, 0, -IN] }[part];
      spin.updateWorldMatrix(true, false); const q = spin.localToWorld(new T.Vector3(...v)).project(camera); return [q.x * W / 2, -q.y * H1 / 2];
    },
    set beat(v) { beat = v; dirty = true; },
    step(dt, soft = 110) {
      if (canvas.clientWidth !== W || canvas.clientHeight !== H1) size();
      let move = 0;
      for (let n = 0; n < 2; n++) for (const k in cur) { // springs that settle without a wobble
        const s = k === 'press' ? 260 : k === 'light' ? 22 : soft, c = 2 * Math.sqrt(s);
        vel[k] += (s * (goal[k] - cur[k]) - c * vel[k]) * dt / 2; cur[k] += vel[k] * dt / 2;
        move += Math.abs(vel[k]) + Math.abs(goal[k] - cur[k]);
      }
      const q = 1 - Math.exp(-dt * 5), gap = Math.abs(metal.color.r - want.color.r) + Math.abs(metal.color.b - want.color.b);
      if (gap > .002) { metal.color.lerp(want.color, q); metal.roughness += (want.rough - metal.roughness) * q; metal.clearcoat += (want.coat - metal.clearcoat) * q; dirty = true; }
      if (!dirty && move < .004) return;
      dirty = false;
      const u = perPx();
      tilt.position.set(cur.x * u, -cur.y * u, 0);
      tilt.scale.setScalar(Math.max(.01, cur.d) * u / (2 * OUT) * (1 - .03 * cur.press));
      tilt.rotation.set(cur.rx, 0, cur.rz); spin.rotation.y = cur.ry; if (box3d) box3d();
      const L = Math.max(0, cur.light);
      metal.envMapIntensity = 1.15 * L; innerMat.envMapIntensity = L; touchMat.envMapIntensity = .4 * L;
      touchMat.color.setScalar(.25 + .75 * Math.min(1, L));
      touchMat.emissiveIntensity = Math.max(0, cur.press) * 2.4;
      for (const l of leds) l.m.material.color.copy(l.base).multiplyScalar(.08 + Math.max(0, cur.led) * beat);
      renderer.render(scene, camera);
    }
  };
  api.finish('silver', true); size();
  return api;
};
