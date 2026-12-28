// Annulet's website. One ring for the whole page: every scene says where it stands, the scroll moves it from one to the next.

(async function () {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const part = (p, a, b) => cl((p - a) / (b - a)), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 4);
  const narrow = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)'); // the same line as in style.css
  // On a phone the page scrolls by itself and tells us a moment later. So there: nothing may be pulled along by hand, and nothing may be measured again while it moves.
  const touch = matchMedia('(hover:none) and (pointer:coarse)').matches; let VH = innerHeight; // VH: the tallest the window gets, the same all the time, also while Safari's bar shrinks
  const FACE = Math.PI / 2, TAU = Math.PI * 2, GOLD = '#e9bf59';
  const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };


  const opening = !still && scrollY < 40 && !location.hash;
  if (!opening) root.classList.remove('dark');
  await Promise.race([document.fonts.load('400 64px Jost'), new Promise(r => setTimeout(r, 1500))]);

  const none = { cur: { x: 0, y: 0, d: 200, rx: .5, ry: 0, rz: 0, press: 0, light: 1 }, plain: true, finish() {}, kick() {}, step() {}, word: s => ({ text: s, ratio: s.length * .5, put() {}, free() {} }), thread: () => ({ put() {} }), at: () => [0, 0], get W() { return innerWidth; }, get H() { return $('#ink').clientHeight; } };
  none.goal = none.cur; none.to = p => Object.assign(none.cur, p);
  let ring; try { ring = Ring3D($('#gl')); } catch (e) { ring = null; } ring = ring || none; if (!ring.plain) root.classList.add('gl3');

  const pens = ['#under', '#ink'].map(id => { const c = $(id); return { c, g: c.getContext('2d'), used: true }; }), [under, ink] = pens;
  const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };

  /* ---------- Things more than one scene uses ---------- */
  // Ripples lie flat around the ring, so they follow its tilt.
  let waves = [], lite = false; // lite: the ring stands on a light part
  const ripple = (gold, n = 1) => { for (let i = 0; i < n; i++) waves.push({ t: -i * .16, gold }); };
  function drawWaves(g, dt) {
    const c = ring.cur, k = Math.max(.12, Math.abs(Math.sin(c.rx)));
    waves = waves.filter(w => (w.t += dt) < 1.1);
    for (const w of waves) if (w.t > 0) {
      const q = out(w.t / 1.1), r = c.d * (.5 + .34 * q);
      g.beginPath(); g.ellipse(c.x, c.y, r, r * k, c.rz, 0, TAU); g.lineWidth = 2.5 * (1 - q) + .4; g.globalAlpha = (1 - q) * .8; g.strokeStyle = w.gold ? GOLD : lite ? '#131315' : '#fff'; g.stroke();
    }
    g.globalAlpha = 1;
  }
  // The app's timer: a track, a white arc and the gold drop.
  function dial(g, x, y, r, f, a, gold) {
    const w = Math.max(12, r * .13); g.lineCap = 'butt'; g.lineWidth = w;
    g.globalAlpha = a; g.strokeStyle = '#2a2a2e'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    const e = f * TAU - FACE;
    if (f > .001) { g.strokeStyle = gold ? GOLD : '#fff'; g.beginPath(); g.arc(x, y, r, -FACE, e); g.stroke(); }
    const dx = x + Math.cos(e) * r, dy = y + Math.sin(e) * r, q = w * .69, m = g.createLinearGradient(dx - q, dy - q, dx + q, dy + q);
    m.addColorStop(.15, GOLD); m.addColorStop(.85, '#ca993b');
    g.fillStyle = '#000'; g.beginPath(); g.arc(dx, dy, w * 1.05, 0, TAU); g.fill(); g.fillStyle = m; g.beginPath(); g.arc(dx, dy, q, 0, TAU); g.fill();
    g.globalAlpha = 1; return [dx, dy];
  }
  // A sentence above the ring. Its words fall in one after the other; the ring's front really hides them.
  class Sentence {
    constructor(s) { this.words = s.trim().split(/\s+/).map(w => ring.word(w)); }
    place(x, y, size, max) {
      const gap = size * .28, lines = [[]]; let w = 0;
      for (const o of this.words) { const l = o.ratio * size; if (w && w + gap + l > max) { lines.push([]); w = 0; } lines[lines.length - 1].push(o); w += (w ? gap : 0) + l; }
      lines.forEach((line, n) => { let at = x - (line.reduce((a, o) => a + o.ratio * size, 0) + gap * (line.length - 1)) / 2; for (const o of line) { o.hx = at + o.ratio * size / 2; o.hy = y - (lines.length - 1 - n) * size * 1.22; at += o.ratio * size + gap; } });
      this.size = size;
    }
    draw(q, a) {
      const c = ring.cur, n = this.words.length, end = c.y + c.d * .24;
      this.words.forEach((o, i) => {
        const s = n > 1 ? i / (n - 1) * .55 : 0, r = part(q, s, s + .45), e = r * r * (3 - 2 * r), fit = Math.min(this.size, c.d * .15, c.d * .5 / o.ratio);
        const u = 1 - e, x = mix(o.hx, c.x, e * e), y = u * u * o.hy + 2 * u * e * (c.y - c.d * .62) + e * e * end;
        o.put(x, y, mix(this.size, fit, Math.min(1, e * 1.7)), r > .97 ? 0 : a);
      });
    }
    
    free() { this.words.forEach(o => o.free()); }
  }
  // Boxes that come out of the ring from behind its front.
  function emerge(li, q, S) {
    if (li.q === q) return; li.q = q;
    const e = out(q), dy = S.y + S.w * .24 - li.home, dx = S.x - li.homeX; li.e = e;
    li.style.opacity = q > .02 ? 1 : 0; li.style.transform = `translate(${dx * (1 - e)}px,${dy * (1 - e)}px) scale(${mix(.66, 1, e)})`;
  }
  // Turning the ring by hand.
  const hand = { x: 0, y: 0, v: 0, on: false };
  for (const el of $$('.grab')) el.addEventListener('pointerdown', e => { hand.on = true; hand.px = e.clientX; hand.py = e.clientY; hand.v = 0; });
  addEventListener('pointermove', e => { if (!hand.on) return; hand.v = (e.clientX - hand.px) * .011; hand.y += hand.v; if (e.pointerType === 'mouse') hand.x = cl(hand.x + (e.clientY - hand.py) * .007, -.8, .9); hand.px = e.clientX; hand.py = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => hand.on = false);
  let turn = 0;

  /* ---------- Scenes ---------- */
  const S = {}; // scene name -> where its slot is, in pixels from the middle of the canvas
  const sc = {};

  // Opening: the ring glides in close and silver and turns its microphone to you. Your thoughts fall in, it glows gold, the headline comes.
  const start = { t: opening ? 0 : 9, words: [] };
  const LOOSE = narrow.matches // where the thoughts float, clear of the ring: across and down, from the middle
    ? [['chem worksheet', -.24, .05, 1], ['reply to Mum', .25, .11, .9], ['gym at six', -.28, .19, .85], ['send the invoice', .2, .26, 1], ['slides for Monday', -.2, .34, .95], ['book the dentist', .23, .41, .85], ['buy milk', -.28, -.43, .8]]
    : [['chem worksheet', -.33, -.3, 1.1], ['reply to Mum', -.12, -.41, .9], ['gym at six', -.4, -.07, .8], ['send the invoice', -.25, .05, 1], ['slides for Monday', -.35, .27, .95], ['book the dentist', -.1, .39, .9], ['buy milk', .3, .41, .75]];
  let fade = null, drift = opening ? 0 : 1; // drift: how much the ring turns by itself. First the microphone stays in front for a moment
  if (opening) {
    start.words = LOOSE.map(([s, x, y, k]) => ({ o: ring.word(s), x, y, k }));
    if (!ring.plain && $('#gl').animate) { fade = $('#gl').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out', fill: 'both' }); fade.pause(); const f = fade; f.onfinish = () => f.cancel(); }
  }
  const dq = $('#dq'), dt2 = $('#dt'), demo = $('.demo'), SHOW = [['call mum tomorrow at six', 'Call Mum', 'Tomorrow, 6:00 PM'], ['send the invoice on Friday', 'Send the invoice', 'Friday'], ['read chapter 9 for 30 minutes', 'Read chapter 9', '30 min']];
  const dm = { i: -1, t: 9 };
  if (opening) { demo.classList.add('wait'); dq.textContent = ''; }
  function nextDemo() {
    dm.i = (dm.i + 1) % SHOW.length; dm.t = 0; const [q, n, w] = SHOW[dm.i];
    dq.replaceChildren(...('“' + q + '”').split(' ').flatMap(x => { const e = document.createElement('span'); e.textContent = x; return [e, ' ']; }));
    demo.classList.add('wait'); setTimeout(() => { $('b', dt2).textContent = n; $('small', dt2).textContent = w; }, 320);
  }
  sc.hero = {
    pose(p, s, t) {
      const u = Math.pow(1 - part(start.t, 0, 1.35), 3); // 1 when it comes in, 0 in its place
      return { x: s.x - u * s.w * (narrow.matches ? .08 : .22), y: s.y - p * 30 + u * s.w * .1, d: s.w * (1 + .42 * u), rx: .5 + u * .34 + (still ? 0 : .09 * Math.sin(t * .55)) + hand.x, ry: turn + hand.y - u * 2.7, rz: -.2 + u * .5, led: .15, light: 1, press: start.t > 9 ? 0 : Math.sin(Math.PI * part(start.t, 1.8, 2.75)) };
    },
    tick(p, w, dt) {
      if (!still && start.t > 9 && w > 0) {
        dm.t += dt; if (dm.t > 5.4) nextDemo();
        const q = $$('span', dq); q.forEach((e, i) => e.classList.toggle('on', dm.t > .35 + i * .17));
        const at = .35 + q.length * .17 + .35; if (dm.t > at && demo.classList.contains('wait')) { demo.classList.remove('wait'); ripple(true); }
      }
      if (start.t > 9) return; start.t += dt; if (fade && start.t > .06) { fade.play(); fade = null; }
      const c = ring.cur, W = Math.min(ring.W, 1300), H = VH, base = cl(W * .034, 21, 38);
      start.words.forEach((o, i) => {
        const a = out(part(start.t, .3 + i * .05, .65 + i * .05)), r = part(start.t, .98 + i * .085, 1.6 + i * .085), e = r * r * r, u = 1 - e, sz = base * o.k;
        const hx = o.x * W * (W < 700 ? .92 : 1), hy = o.y * H * .92, k = Math.min(1, e * 1.4);
        o.o.put(u * hx + e * c.x, u * hy + e * (c.y + c.d * .22) - Math.sin(e * Math.PI) * c.d * .22, mix(sz, Math.min(sz, c.d * .5 / o.o.ratio), k), r >= 1 || w <= 0 ? 0 : a);
        if (r >= 1 && !o.in) { o.in = true; ripple(i === start.words.length - 1); }
      });
      if (start.t > 1.75) root.classList.remove('dark');
      if (start.t > 2.8) { start.words.forEach(o => o.o.free()); start.t = 99; }
    }
  };

  // How it works: three heavy cards land on paper, the ring hops from one to the next.
  const slabs = $$('.slabs li');
  sc.how = {
    pose(p, s) {
      const small = narrow.matches, at = part(p, .22, .46) + part(p, .56, .8), i = Math.min(1, Math.floor(at)), k = at - i, A = slabs[i], B = slabs[i + 1];
      const hop = Math.sin(io(k) * Math.PI) * s.w * .3, x = small ? s.x : mix(A.homeX, B.homeX, io(k)), y = small ? s.y : s.y - hop;
      return { x, y, d: s.w, rx: .5 + (still ? 0 : hop / s.w * .7), ry: io(k) * TAU + i * TAU, rz: small ? -.15 : -.12 + .24 * at / 2, led: .15, light: 1 };
    },
    tick(p) { const o = list.find(o => o.name === 'how'), come = 1 - (o.top - y) / VH; slabs.forEach((li, i) => { const q = i ? part(p, [0, .2, .54][i], [0, .42, .76][i]) : part(come, .35, 1), e = out(q), u = 1 - e; li.style.transform = still ? '' : `translate(${u * 60}px,${u * VH * .75}px) rotate(${u * [-9, 8, 11][i] + [-.7, .5, -.4][i]}deg)`; }); }
  };

  // Say: three thoughts in one breath, three tasks.
  const said = ['chem worksheet tomorrow at five', 'text Mum back', 'gym on Saturday at ten'].map(s => new Sentence(s)), sayOut = $$('.say .out li');
  sc.say = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: s.w, rx: .5, ry: -.35 + p * .7, rz: 0, led: .1, light: 1 }),
    tick(p, w) {
      const s = S.say, small = narrow.matches, size = small ? Math.min(23, ring.W * .057) : cl(ring.W * .025, 28, 40);
      said.forEach((o, i) => {
        const a = .03 + i * .3, q = part(p, a + .08, a + .27), seen = i === 0 ? w : part(p, a - .02, a + .05);
        o.place(s.x, s.y - s.w * .55, size, Math.min(ring.W * .86, s.w * 2)); o.draw(q, w * seen * (p > a + .28 ? 0 : 1));
        emerge(sayOut[i], part(p, a + .19, a + .33), s);
      });
    },
    // The tree: a branch from the ring to every task.
    under(g, w, p) {
      const s = S.say, c = ring.cur, small = narrow.matches; g.lineWidth = 2; g.lineCap = 'round';
      for (const li of sayOut) if (li.q > .02) {
        const e = li.e, x = mix(s.x, li.homeX, e), y = mix(s.y + s.w * .24, li.home, e), k = mix(.66, 1, e), y0 = c.y + c.d * .16; let x1, y1;
        g.beginPath(); g.moveTo(c.x, y0);
        if (small) { x1 = x - li.w * k / 2; y1 = y; const l = x1 - 24; g.bezierCurveTo(c.x, y0 + 60, l, y0 + 20, l, Math.max(y0 + 66, y1 - 24)); g.quadraticCurveTo(l, y1, x1, y1); }
        else { x1 = x; y1 = y - li.h * k / 2; const m = (y0 + y1) / 2; g.bezierCurveTo(c.x, m + 10, x1, m - 10, x1, y1); }
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.globalAlpha = w * e; g.stroke();
        g.fillStyle = GOLD; g.beginPath(); g.arc(x1, y1 - (small ? 0 : 3), 5, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
  };

  // Your turn: hold the ring, your sentence falls in.
  const say = $('#say'), hold = $('#hold'), made = $('#made'), hint = $('#holdHint');
  const me = { q: 0, on: false, s: null, len: 1 };
  function press() {
    if (me.on) return; const v = say.value.trim();
    if (!v) { hint.textContent = 'Type something first'; say.focus({ preventScroll: true }); return; }
    if (me.s) me.s.free(); me.s = new Sentence(v); me.on = true; me.q = 0; me.len = cl(.55 + me.s.words.length * .13, .8, 2.2);
    made.replaceChildren(); hint.style.opacity = 0; root.classList.add('talking'); buzz(12);
  }
  function release() {
    if (!me.on || me.auto) return; me.on = false; hint.textContent = 'Hold a bit longer'; hint.style.opacity = 1;
  }
  function sorted() {
    me.on = me.auto = false; me.s.free(); me.s = null; root.classList.remove('talking'); ripple(true, 2); buzz([30, 60, 30]);
    const s = S.try, list = sayToTasks(say.value);
    made.replaceChildren(...list.map((t, i) => { const li = document.createElement('li'), o = document.createElement('i'), b = document.createElement('b'), m = document.createElement('small'); o.className = 'o'; b.textContent = t.name; m.textContent = t.when || 'No date'; li.append(o, b, m); li.style.animationDelay = i * .14 + 's'; return li; }));
    hint.textContent = 'Again'; setTimeout(() => { if (!me.on) hint.style.opacity = 1; }, 900);
  }
  hold.addEventListener('pointerdown', e => { if (e.button === 0) press(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) hold.addEventListener(n, release);
  hold.addEventListener('contextmenu', e => e.preventDefault());
  hold.addEventListener('click', e => { if (e.detail === 0) { press(); me.auto = me.on; } }); // keyboard and screen readers: one press is enough
  say.addEventListener('keydown', e => { if (e.key === 'Enter') { say.blur(); press(); me.auto = me.on; } });
  say.addEventListener('input', () => { hint.textContent = 'Hold me'; });
  for (const b of $$('.picks button')) b.onclick = () => { say.value = b.textContent; hint.textContent = 'Hold me'; made.replaceChildren(); };
  sc.try = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: s.w, rx: .5, ry: .1, rz: 0, led: .1, light: 1, press: me.on ? 1 : 0 }),
    tick(p, w, dt) {
      if (!me.s) return; const s = S.try, small = narrow.matches;
      me.q = me.on ? me.q + dt / me.len : me.q - dt * 4;
      if (me.on && Math.floor(me.q * 3.2) > Math.floor((me.q - dt / me.len) * 3.2)) ripple();
      if (me.q <= 0 && !me.on) { me.s.free(); me.s = null; root.classList.remove('talking'); return; }
      me.s.place(s.x, s.y - s.w * .55, small ? 22 : 30, Math.min(ring.W * .86, s.w * 1.7)); me.s.draw(cl(me.q), w * Math.min(1, me.q * 9));
      if (me.q >= 1) sorted();
    }
  };

  // Day: the ring slides down the day.
  const rows = $$('.hours li'), thread = ring.thread(0x2a2a2e), gone = ring.thread(0xc08d2b);
  const dayY = (p, s) => mix(s.y - s.h / 2 + 20, s.y + s.h / 2 - 12, p);
  sc.day = {
    pose: (p, s) => ({ x: s.x, y: dayY(p, s), d: Math.min(128, s.w * .86), rx: .48, ry: p * 5 - 2.5, rz: 0, led: .1, light: 1 }),
    tick(p, w) {
      const s = S.day, a = s.y - s.h / 2, b = s.y + s.h / 2, y = ring.cur.y;
      thread.put(s.x, a, b, 1.5, w * .4); gone.put(s.x, a, cl(y, a, b), 3, w);
      for (const li of rows) { const g = y - li.mid; li.classList.toggle('now', w > .5 && Math.abs(g) < li.gap / 2); $('.ev', li).classList.toggle('done', w > .2 && g > li.gap * .3); }
    }
  };

  // Focus: set, start, get caught, finish.
  const go = $('#go'), drop = $('#drop'), minEl = $('#min'), minSub = $('#minSub'), line = $('#said'), oneSub = $('#oneSub'), oneTick = $('#oneTick');
  const f = { is: 'set', min: 25, mine: false, left: 0, t: 0 };
  function focus(is) {
    f.is = is; f.t = 0; line.textContent = ''; oneTick.classList.toggle('done', is === 'done'); drop.hidden = is !== 'set';
    oneSub.textContent = { set: 'Drag the gold drop', run: 'Now', caught: 'Still waiting for you', back: 'Now', done: 'Done' }[is];
    go.textContent = { set: 'Start', run: 'Open Instagram', caught: 'Back to it', back: 'Back to it', done: 'Again' }[is]; go.disabled = is === 'back';
    if (is === 'run') f.left = f.min * 60;
    if (is === 'caught') { ring.kick('x', 1500); ripple(false, 3); buzz([60, 50, 60]); line.textContent = 'Annulet brings you back'; }
    if (is === 'done') { ripple(true, 3); buzz([30, 60, 30]); }
  }
  go.onclick = () => focus({ set: 'run', run: 'caught', caught: 'back', done: 'set' }[f.is] || f.is);
  const setMin = m => { f.mine = true; f.min = cl(Math.round(m), 5, 60); };
  const aim = e => { const r = drop.parentNode.getBoundingClientRect(); let a = Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)); if (a < 0) a += TAU; let m = Math.round(a / TAU * 60 / 5) * 5; if (Math.abs(m - f.min) > 35) m = f.min > 30 ? 60 : 5; setMin(m); };
  drop.onpointerdown = e => { drop.setPointerCapture(e.pointerId); drop.on = true; };
  drop.onpointermove = e => { if (drop.on) aim(e); };
  drop.onpointerup = drop.onpointercancel = () => drop.on = false;
  drop.onkeydown = e => { const k = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]; if (k) { e.preventDefault(); setMin(f.min + k); } };
  sc.focus = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: s.w * .8, rx: FACE - .15, ry: 0, rz: 0, led: 0, light: f.is === 'caught' ? .35 : 1 }),
    tick(p, w, dt) {
      if (f.is === 'set' && !f.mine) f.min = still ? 25 : Math.round(mix(5, 25, io(part(p, 0, .3))));
      if (f.is === 'run') f.left = Math.max(0, f.left - dt);
      if (f.is === 'back') { f.t += dt; f.left = f.min * 60 * (1 - io(cl(f.t / 2.4))); if (f.t > 2.5) focus('done'); }
      const l = Math.ceil(f.left), clock = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`;
      text(minEl, f.is === 'set' ? String(f.min) : f.is === 'caught' ? 'Not now' : f.is === 'done' ? 'Done' : clock);
      text(minSub, f.is === 'set' ? 'minutes' : f.is === 'caught' ? clock + ' left' : f.is === 'done' ? f.min + ' minutes' : 'left');
      minEl.classList.toggle('word', f.is === 'caught' || f.is === 'done');
      if (f.shown !== f.min) { f.shown = f.min; drop.setAttribute('aria-valuenow', f.min); }
    },
    ink(g, w, p) {
      const s = S.focus, r = s.w * .465, c = ring.cur, k = f.is === 'set' ? f.min / 60 : f.is === 'done' ? 1 : f.left / 3600;
      const [x, y] = dial(g, c.x, c.y, r, k, w * (f.is === 'caught' ? .4 : 1), f.is === 'done');
      drop.style.transform = `translate(${x - s.x}px,${y - s.y}px)`;
    }
  };

  // Lecture: 4 taps, it listens, 4 taps, notes.
  const TALK = 'So, how does one cell become two? First it copies everything inside. Then it lines up, pulls apart and splits. Draw the four steps for Monday.';
  const tap = $('#tap'), dots = $$('#dots i'), live = $('#live'), note = $('#note'), tapSub = $('#tapSub'), tapStage = $('.taps');
  const l = { is: 'wait', n: 0, last: 0, t: 0, words: 0, hit: 0, mine: false, shake: 9, off: 0 };
  // Until somebody taps, the scroll tells it: 4 taps, a sentence, 4 taps, a shake, gold, and the phone has it.
  const ON = [.05, .09, .13, .17], OFF = [.47, .51, .55, .59], GOT = .65, TOLD = .71, saying = $('#saying'), lock = $('#lock'), yours = $('.yours');
  const heard = 'chem worksheet tomorrow at five'.split(' ').map(w => { const s = document.createElement('span'); s.textContent = w; saying.append(s, ' '); return s; });
  const listens = p => l.mine ? (l.is === 'hear' ? Math.min(1, l.t * 2) : 0) : part(p, .19, .22) * (1 - part(p, .44, .47));
  const poked = p => Math.max(...[...ON, ...OFF].map(a => 1 - Math.abs(p - a) / .014), 0);
  function story(p, w) {
    const n = [...ON, ...OFF].filter(a => p >= a).length, was = l.p ?? p, passed = a => was < a && p >= a && w > .5 && !still; l.p = p;
    l.n = n <= 4 ? (p < .21 ? n : 0) : n - 4;
    heard.forEach((s, i) => s.classList.toggle('on', p > .23 + i * .042)); saying.classList.toggle('off', p > GOT - .02);
    dots.forEach(d => d.classList.toggle('gold', p >= GOT)); lock.classList.toggle('up', p >= GOT + .02); lock.classList.toggle('told', p >= TOLD); yours.classList.toggle('on', p >= TOLD + .07);
    if ([...ON, ...OFF].some(passed)) ripple();
    if (passed(GOT)) { l.shake = 0; ripple(true, 3); buzz([30, 60, 30]); }
  }
  function lecture(is) {
    l.is = is; l.mine = is !== 'wait'; l.t = l.words = 0; l.n = 0; live.replaceChildren(); note.hidden = is !== 'note'; tapStage.classList.toggle('noted', is === 'note');
    tapSub.textContent = { wait: 'Leave your phone in your bag. A quick thought becomes a task. A whole lecture becomes AI notes.', hear: 'It’s listening. Tap 4 times when it’s over.', note: 'Your AI notes are ready.' }[is];
    if (is !== 'wait') { ripple(is === 'note', 3); buzz([25, 40, 25, 40, 25, 40, 25]); }
    layout();
  }
  function tapped() {
    if (l.is === 'note') return; const now = performance.now(); l.n = !l.mine || now - l.last > 2200 ? 1 : l.n + 1; l.mine = true; l.last = now; l.hit = 1; ripple(); buzz(14);
    if (l.n >= 4) { const n = l.is === 'wait' ? 'hear' : 'note'; l.n = 4; l.lock = true; setTimeout(() => { l.lock = false; lecture(n); }, 260); }
  }
  tap.addEventListener('click', () => { if (!l.lock) tapped(); });
  $('#tapAgain').onclick = () => { lecture('wait'); tap.focus({ preventScroll: true }); };
  for (const b of $$('.seg button')) b.onclick = () => { $$('.seg button').forEach(o => o.setAttribute('aria-pressed', o === b)); $('#vn').hidden = b.dataset.v !== 'n'; $('#vm').hidden = b.dataset.v !== 'm'; };
  // The bars of a voice, right through the ring.
  function voice(g, loud, t, wide, ink) {
    const c = ring.cur, n = 46, gap = c.d * wide / n; g.strokeStyle = ink; g.lineWidth = 3; g.lineCap = 'round'; g.globalAlpha = loud;
    for (let i = 0; i < n; i++) { const x = (i - n / 2 + .5) * gap, e = Math.cos(x / (n * gap) * Math.PI), h = 3 + e * c.d * .17 * Math.abs(Math.sin(i * 1.7 + t * 5) * Math.sin(i * .6 - t * 3.1)); g.beginPath(); g.moveTo(c.x + x, c.y - h); g.lineTo(c.x + x, c.y + h); g.stroke(); }
    g.globalAlpha = 1;
  }
  sc.taps = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: s.w * .92, rx: .36, ry: -.12 + (l.is === 'wait' ? p * .24 : 0), rz: 0, led: .1, light: 1, press: l.hit > 0 ? 1 : Math.max(l.mine || still ? 0 : poked(p), listens(p) * .35) }),
    tick(p, w, dt) {
      l.hit = Math.max(0, l.hit - dt * 7);
      if (l.shake < 1.2) { l.shake += dt; const o = Math.max(9, ring.cur.d * .032) * Math.sin(l.shake * 58) * Math.exp(-l.shake * 4.2); ring.cur.x += o - l.off; l.off = o; ring.kick('x', 0); }
      if (l.mine && l.n && !l.lock && performance.now() - l.last > 2200) { l.n = 0; if (l.is === 'wait') l.mine = false; }
      tapStage.classList.toggle('mine', l.mine); if (l.mine) dots.forEach(d => d.classList.remove('gold')); else story(p, w);
      dots.forEach((d, i) => d.classList.toggle('on', i < l.n));
      if (l.is === 'hear') {
        l.t += dt; const all = TALK.split(' '), n = Math.min(all.length, Math.floor(l.t / .17));
        while (l.words < n) { const s = document.createElement('s'); s.textContent = all[l.words++]; live.append(s, ' '); }
        if (l.t > all.length * .17 + 2.5) lecture('note');
      }
    },
    under(g, w, p, t) {
      const loud = listens(p); if (loud) voice(g, w * loud, t, narrow.matches ? 1.9 : 1.26, '#fff');
    }
  };

  // Lectures: every word comes, 4 taps and a green light, then every word comes, the ones that matter fly into the notes, the notes fall into the ring, and the ring is the middle of the map.
  const TALKED = [['Okay, so why is the sea salty?'], ['Rain washes salt out of the rocks.', 0], ['Slowly, but it does.'], ['Rivers carry it down to the sea.', 1], ['Still with me?'], ['The sun takes the water, the salt stays.', 2], ['That took ages. Today it’s about 35 grams a litre. Okay, homework.'], ['Read pages 40 to 44', 3], ['for Tuesday.']];
  const board = $('.board'), sheet = $('.sheet'), core = $('.core'), nodes = $$('.map li'), len = $('#len'), steps = $$('.notes .tabs li'), words = [], STOP = [.34, .6, 1], POKE = [.03, .055, .08, .105], ndots = $$('#ndots i'), jolt = { t: 9, off: 0 }; let step = -1, npick = 2;
  const wordsOf = el => { const s = el.textContent.split(' ').map(w => { const e = document.createElement('span'); e.textContent = w; return e; }); el.replaceChildren(...s.flatMap(e => [e, ' '])); return s; };
  const goals = [...$$('.sheet li'), $('.sheet .ev b')].map(wordsOf);
  for (const [s, k] of TALKED) s.split(' ').forEach((t, j) => { const e = document.createElement('span'); e.textContent = t; $('#talk').append(e, ' '); words.push({ e, k, j, goal: k === undefined ? null : goals[k][j] }); });
  steps.forEach((li, i) => li.onclick = () => { npick = i; if (!still) { const o = list.find(o => o.name === 'notes'); scrollTo({ top: o.top + (o.end - o.top) * STOP[i] }); } });
  sc.notes = {
    now: p => still ? STOP[npick] : p,
    measure() {
      for (const o of words) o.e.style.transform = '';
      const b = board.getBoundingClientRect(), mid = r => [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; sc.notes.b = b;
      const st = $('.notes').getBoundingClientRect(); const m = $('.map').getBoundingClientRect(); S.board = { x: b.left + b.width / 2 - ink.c.clientWidth / 2, y: m.top - st.top + m.height / 2 - ink.c.clientHeight / 2, w: b.width, h: m.height };
      for (const o of words) { o.at = mid(o.e.getBoundingClientRect()); if (o.goal) o.to = mid(o.goal.getBoundingClientRect()); o.s = ''; }
      for (const li of nodes) { const r = $('b', li).getBoundingClientRect(), left = r.left + r.width / 2 < b.left + b.width / 2; li.at = [(left ? r.right : r.left) - b.left - b.width / 2 + S.board.x, r.top - m.top + r.height / 2 - m.height / 2 + S.board.y, left ? -1 : 1]; }
    },
    pose(p, s) {
      p = this.now(p); const b = S.board, e = io(part(p, .74, .81)), hit = still ? 0 : Math.max(...POKE.map(a => 1 - Math.abs(p - a) / .011), 0);
      return { x: mix(s.x, b.x, e), y: mix(s.y, b.y, e), d: mix(s.w, Math.min(b.w * (narrow.matches ? .45 : .36), b.h * .42, b.h - 188), e), rx: mix(.46, FACE - .12, e), ry: mix(-.25 + p * .8, 0, e), rz: 0, led: .1, light: 1, press: Math.max(hit, p > .11 && p < .37 ? .5 : 0) };
    },
    tick(p, w, dt) {
      p = this.now(p); const was = this.was ?? p; this.was = p;
      // Every tap: the ring jolts, a wave goes out, and a dot turns green.
      if (POKE.some(a => was < a && p >= a) && w > .5 && !still) { jolt.t = 0; ripple(); }
      if (jolt.t < .5) { jolt.t += dt; const o = Math.max(5, ring.cur.d * .03) * Math.sin(jolt.t * 62) * Math.exp(-jolt.t * 9); ring.cur.x += o - jolt.off; jolt.off = o; ring.kick('x', 0); }
      ndots.forEach((d, i) => d.classList.toggle('on', p >= POKE[i]));
      const n = words.length, s = S.notes, b = S.board, rx = s.x - b.x + b.w / 2, ry = s.y - b.y + b.h / 2; // the map starts where the board starts
      words.forEach((o, i) => {
        const born = part(p, .145 + i / n * .19, .16 + i / n * .19); let x = 0, y = 0, k = 1, a = born;
        if (!o.goal) a *= 1 - .999 * part(p, .385, .42);
        else {
          const q = io(part(p, .41 + o.k * .02 + o.j * .003, .48 + o.k * .02 + o.j * .003)), r = part(p, .68 + o.k * .013 + o.j * .001, .72 + o.k * .013 + o.j * .001), e = r * r;
          x = (o.to[0] - o.at[0]) * q; y = (o.to[1] - o.at[1]) * q; x += (rx - o.at[0] - x) * e; y += (ry - o.at[1] - y) * e; k = 1 - .75 * e; a *= 1 - part(r, .75, 1);
        }
        const t = `${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(3)}`, z = t + a.toFixed(2);
        if (o.s !== z) { o.s = z; o.e.style.transform = `translate(${t})`; o.e.style.opacity = a; }
      });
      board.classList.toggle('taps4', p < .135); board.classList.toggle('early', p >= .135 && p < .4); sheet.classList.toggle('on', p > .43 && p < .69); core.classList.toggle('on', p > .79);
      nodes.forEach((li, i) => li.classList.toggle('on', p > .84 + i * .033));
      const sec = Math.round(1460 * part(p, .14, .36)); text(len, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
      const at = p < .4 ? 0 : p < .73 ? 1 : 2; if (at !== step) { step = at; steps.forEach((li, i) => li.classList.toggle('on', i === at)); }
      if (p > .76 && was < .76 && w > .5 && !still) ripple(true, 2);
    },
    under(g, w, p, t) {
      p = this.now(p); const c = ring.cur, loud = part(p, .12, .145) * (1 - part(p, .36, .385)); if (loud) voice(g, w * loud, t, 2.1, '#131315');
      g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = '#131315';
      nodes.forEach((li, i) => {
        const q = io(part(p, .805 + i * .033, .855 + i * .033)); if (!q) return; const [x, y, side] = li.at, up = y < c.y ? -1 : 1, x0 = c.x + side * c.d * .1, y0 = c.y + up * c.d * .48, L = Math.hypot(x - x0, y - y0) * 1.3;
        g.globalAlpha = w * .7; g.setLineDash([L * q, L * 2]); g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0, y0 + (y - y0) * .6, x0 + (x - x0) * .3, y, x, y); g.stroke(); g.setLineDash([]);
      });
      g.globalAlpha = 1;
    }
  };

  // Body: close to its lights, on the beat.
  const heart = $('.heart'), nums = $$('.body dd'), RATE = 1.2;
  const pulse = x => { x = ((x % 1) + 1) % 1; const b = (c, w, h) => h * Math.exp(-Math.pow((x - c) / w, 2)); return b(.2, .03, .1) + b(.29, .009, -.14) + b(.32, .012, 1) + b(.352, .011, -.3) + b(.52, .045, .2); };
  sc.body = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: s.w * mix(.86, 1, p), rx: .66, ry: mix(-.3, .3, p), rz: mix(.12, -.06, p), led: 1.1, light: .85 }),
    tick(p, w, dt, t) {
      if (w <= 0) return; const x = still ? .5 : t * RATE % 1, b = Math.exp(-Math.pow((x - .12) / .07, 2)) + .55 * Math.exp(-Math.pow((x - .34) / .08, 2));
      heart.style.setProperty('--b', (1 + .16 * b).toFixed(3)); ring.beat = .45 + .75 * b;
      const q = out(part(p, 0, .35)); for (const d of nums) text(d, Math.round(mix(d.dataset.u ? d.dataset.to * .9 : 0, d.dataset.to, q)).toLocaleString('en') + (d.dataset.u || ''));
    },
    under(g, w, p, t) {
      const c = ring.cur, H = Math.min(150, c.d * .24), L = 330; g.lineJoin = 'round'; g.lineWidth = 2.5; g.beginPath();
      for (let x = -ring.W / 2 - 4; x <= ring.W / 2 + 4; x += 2) { const y = c.y - H * pulse(x / L - (still ? 0 : t * RATE) + .32 - c.x / L); g.lineTo(x, y); }
      const m = g.createLinearGradient(c.x - c.d * .86, 0, c.x, 0); m.addColorStop(0, 'rgba(255,255,255,0)'); m.addColorStop(1, '#fff'); g.strokeStyle = m; g.globalAlpha = w * (narrow.matches ? .7 : .5); g.stroke(); g.globalAlpha = 1;
    }
  };

  // Sleep: a whole night while you scroll.
  const NIGHT = [['l', 14], ['d', 38], ['l', 34], ['r', 12], ['l', 38], ['d', 32], ['l', 44], ['r', 26], ['l', 50], ['d', 22], ['l', 40], ['r', 38], ['l', 30], ['r', 28], ['l', 14]], ALL = NIGHT.reduce((a, n) => a + n[1], 0);
  const wave = $('#wave'), clock = $('#clock'), clockSub = $('#clockSub'), parts = $$('.parts li'), nw = {};
  function drawNight() {
    const W = wave.clientWidth, H = wave.clientHeight, row = { r: 0, l: 1, d: 2 }, h = H / 4.6, y = k => row[k] * (H - h) / 2; let x = 0, s = '', px, py;
    for (const [k, m] of NIGHT) { const w = m / ALL * W; if (px !== undefined) s += `<path d="M${x} ${py + h / 2}V${y(k) + h / 2}" stroke="#55555c"/>`; px = x; py = y(k); x += w; }
    x = 0; for (const [k, m] of NIGHT) { const w = m / ALL * W; s += `<rect x="${x + .5}" y="${y(k)}" width="${Math.max(3, w - 1)}" height="${h}" rx="${Math.min(h / 2, w / 2, 9)}" ${k === 'a' ? 'fill="#000" stroke="#a9a9b0" stroke-width="1.5"' : `fill="${{ d: '#fff', l: '#6d6d74', r: '#b4b4bb' }[k]}"`}/>`; x += w; }
    wave.setAttribute('viewBox', `0 0 ${W} ${H}`); wave.innerHTML = `<defs><clipPath id="nc"><rect id="nr" x="-2" y="-4" width="0" height="${H + 8}"/></clipPath></defs><g clip-path="url(#nc)">${s}</g><circle id="nd" r="6" fill="${GOLD}"/>`;
    Object.assign(nw, { w: W, h: h, y });
  }
  sc.sleep = {
    dark: p => 1 - .86 * (io(part(p, 0, .1)) - io(part(p, .64, .76))),
    pose(p, s) { return { x: s.x, y: s.y, d: s.w * .8, rx: FACE - .15, ry: 0, rz: 0, led: 0, light: this.dark(p) }; },
    tick(p, w) {
      const q = part(p, .06, .64), m = 23 * 60 + 20 + Math.round(q * ALL), H = Math.floor(m / 60) % 24, up = part(p, .68, .86), score = Math.round(95 * out(up));
      if (up > 0) { text(clock, String(score)); text(clockSub, up >= 1 ? 'Great sleep' : 'out of 100'); }
      else { text(clock, `${H % 12 || 12}:${String(m % 60).padStart(2, '0')}`); text(clockSub, H < 12 ? 'AM' : 'PM'); }
      let at = 0, k = 'l', T = q * ALL; for (const [n, l2] of NIGHT) { if (T >= at) k = n; at += l2; }
      const r = $('#nr'), d = $('#nd'); r.setAttribute('width', q * nw.w + 2); d.setAttribute('cx', q * nw.w); d.setAttribute('cy', nw.y(k) + nw.h / 2); d.setAttribute('opacity', q > 0 && q < 1 ? 1 : 0);
      parts.forEach((li, i) => { const e = out(part(p, .7 + i * .035, .86 + i * .035)); li.style.setProperty('--f', (li.dataset.f * e).toFixed(3)); li.style.setProperty('--a', (.28 + .72 * e).toFixed(3)); });
    },
    ink(g, w, p) { const s = S.sleep, c = ring.cur; dial(g, c.x, c.y, s.w * .465, .95 * out(part(p, .68, .86)), w * part(p, .6, .7)); }
  };

  // The app: a phone that turns to its next page.
  const tabs = $$('.app .tabs li'), phone = ring.phone && ring.phone(tabs.map(li => `assets/app-${li.dataset.s}.webp?v=ba0a7c12`)), plain = $('.plainphone'); let shown = -1, pick = 0;
  tabs.forEach((li, i) => li.onclick = () => { pick = i; if (!still) { const o = list.find(o => o.name === 'app'); scrollTo({ top: o.top + (o.end - o.top) * (i + .35) / tabs.length }); } });
  sc.app = {
    near: true, // it scrolls with its part, so it moves until it is out of sight
    pose: (p, s, t) => ({ x: s.x + s.w * .62, y: s.y + s.h * .39, d: s.w * .5, rx: .5, ry: p * 4 - 1, rz: -.22, led: .15, light: 1 }),
    tick(p, w, dt, t) {
      const s = S.app, n = tabs.length, v = still ? pick : Math.min(n - 1, p * n), i = Math.floor(v), f = i < n - 1 ? io(part(v - i, .72, 1)) : 0, now = f > .5 ? i + 1 : i;
      if (now !== shown) { shown = now; tabs.forEach((li, k) => li.classList.toggle('on', k === now)); if (!phone) plain.src = `assets/app-${tabs[now].dataset.s}.webp?v=ba0a7c12`; }
      if (!phone) return; const o = list.find(o => o.name === 'app'), come = still ? 0 : (o.top - y) / VH, up = come > 0 ? come : Math.min(0, (o.end - y) / VH), swing = Math.sin(f * Math.PI);
      phone.put(s.x, s.y + up * VH * (up > 0 ? 1.25 : 1), s.w * (1 - swing * .05), -.2 + (still ? 0 : .025 * Math.sin(t * .6)) + swing * .75 + p * .12, .03 + cl(up, 0, 1) * .7, i, f, still ? w > 0 : Math.abs(up) < 1.1);
    }
  };

  // On the ring: it turns to the part you read about.
  const calls = $$('.callouts li'), PART = ['touch', 'mic', 'lights'], LOOK = [{ rx: .34, ry: -.3 }, { rx: .34, ry: .55 }, { rx: .78, ry: .12 }]; let look = 0;
  sc.ring = {
    pose(p, s) { look = Math.min(2, Math.floor(p * 3)); const a = LOOK[look]; return { x: s.x, y: s.y, d: s.w, rx: a.rx, ry: a.ry, rz: .06, led: look === 2 ? 1 : .15, light: 1, press: look === 0 ? .6 : 0 }; },
    tick(p, w) { if (sc.ring.is !== look) { sc.ring.is = look; calls.forEach((li, i) => li.classList.toggle('on', i === look)); } },
    ink(g, w) {
      const li = calls[look], [x, y] = ring.at(PART[look]), small = narrow.matches, r = 13; g.strokeStyle = '#131315'; g.fillStyle = '#131315'; g.lineWidth = 1.6; g.globalAlpha = w;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#131315'; g.lineWidth = 1.8; g.stroke();
      if (small && look === 2) { g.globalAlpha = 1; return; } // a line would run across the front
      const x0 = small ? 0 : li.right + 18, y0 = small ? li.homeTop - 14 : li.homeTop + 17, a = Math.atan2(y0 - y, (small ? 0 : x0) - x), ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
      for (const [c, l] of [['rgba(255,255,255,.85)', 4.5], ['#131315', 1.7]]) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); if (small) g.lineTo(ex, ey); else { const e = Math.max(x0, li.edge + 10); g.lineTo(e, y0); g.bezierCurveTo(mix(e, ex, .5), y0, mix(e, ex, .45), ey, ex, ey); } g.stroke(); }
      g.globalAlpha = 1;
    }
  };

  // Six steps, or one: the old way is crossed out line by line.
  const olds = $$('.old s');
  sc.versus = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: s.w * mix(.86, 1.02, io(part(p, .62, .82))), rx: .46, ry: p * 2 - 1, rz: -.1, led: .15, light: 1, press: p > .8 ? 1 : 0 }),
    tick(p) { olds.forEach((e, i) => e.style.setProperty('--k', io(part(p, .06 + i * .1, .15 + i * .1)).toFixed(3))); if (p > .8 && !sc.versus.hit && !still) ripple(true, 2); sc.versus.hit = p > .8; }
  };

  // Why it helps: the ring is the zero. Questions: it waits next to them.
  sc.proof = { pose: (p, s) => ({ x: s.x, y: s.y, d: s.w, rx: 1.02, ry: .5, rz: -.3, led: 0, light: 1.25 }) };
  sc.faq = { pose: (p, s, t) => ({ x: s.x, y: s.y, d: s.w, rx: .5, ry: turn, rz: .14, led: .15, light: 1 }) };
  const seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
  $$('.t').forEach((e, i) => { e.style.transitionDelay = i % 3 * .08 + 's'; seen.observe(e); });

  // Colours
  const sw = $$('.sw button');
  const paint = b => { sw.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; }); $('#tone').textContent = b.getAttribute('aria-label'); ring.finish(b.dataset.c); if (!still) hand.v = .32; };
  sw.forEach((b, i) => { b.onclick = () => paint(b); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const n = sw[(i + k + 3) % 3]; n.focus(); paint(n); } }; });
  sc.colour = { pose: (p, s, t) => ({ x: s.x, y: s.y, d: s.w * .92, rx: .56 + (still ? 0 : .08 * Math.sin(t * .6)) + hand.x, ry: turn + hand.y, rz: .16, led: .15, light: 1 }) };

  // End: the ring becomes the logo.
  const mark = $('#mark'), gl = $('#gl');
  sc.end = {
    pose: (p, s) => ({ x: s.x, y: s.y, d: mix(s.w * .9, s.w * .815, part(p, 0, .5)), rx: mix(.5, FACE, io(part(p, 0, .5))), ry: 0, rz: 0, led: 0, light: 1 }),
    tick(p, w) { const m = w > 0 ? io(part(p, .5, .72)) : 0; if (m !== sc.end.m) { mark.style.setProperty('--m', m); gl.style.opacity = 1 - m; if (m > 0 && !(sc.end.m > 0) && !still) ripple(true, 3); sc.end.m = m; } }
  };

  /* ---------- Layout and the loop ---------- */
  const list = $$('section').map(el => ({ el, name: el.dataset.scene, stage: $('.stage', el), slot: $('.slot', el), s: sc[el.dataset.scene], flow: el.hasAttribute('data-flow'), lite: el.dataset.tone === 'light' }));
  function layout() {
    const H = VH = ink.c.clientHeight, W = ink.c.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
    for (const p of pens) if (p.c.width !== Math.round(W * dpr) || p.c.height !== Math.round(H * dpr)) { p.c.width = Math.round(W * dpr); p.c.height = Math.round(H * dpr); p.dpr = dpr; }
    for (const o of list) {
      const a = o.stage.getBoundingClientRect(), r = o.slot.getBoundingClientRect(), b = o.el.getBoundingClientRect();
      o.top = b.top + scrollY; o.end = o.top + Math.max(1, b.height - (o.flow ? 0 : 26) - Math.min(a.height, VH)); o.a = a;
      S[o.name] = { x: r.left + r.width / 2 - W / 2, y: r.top - a.top + r.height / 2 - H / 2, w: r.width, h: r.height };
    }
    for (const li of sayOut) { li.style.transform = ''; li.q = -1; const a = $('.say').getBoundingClientRect(), r = li.getBoundingClientRect(); li.home = r.top - a.top + r.height / 2 - H / 2; li.homeX = r.left + r.width / 2 - W / 2; li.w = r.width; li.h = r.height; }
    const hw = $('.how').getBoundingClientRect(); for (const li of slabs) { const l = li.offsetLeft + li.offsetParent.offsetLeft + li.offsetWidth / 2; li.homeX = hw.left + (li.offsetParent === $('.how') ? li.offsetLeft + li.offsetWidth / 2 : l) - W / 2; }
    const rg = $('.ring').getBoundingClientRect(); for (const li of calls) { const r = li.getBoundingClientRect(), h = $('h3', li), n = document.createRange(); n.selectNodeContents(h); li.right = n.getBoundingClientRect().right - W / 2; n.selectNodeContents($('p', li)); li.edge = n.getBoundingClientRect().right - W / 2; li.homeTop = r.top - rg.top - H / 2; }
    const a = $('.day').getBoundingClientRect(), mids = rows.map(li => { const r = $('.ev', li).getBoundingClientRect(); return r.top - a.top + r.height / 2 - H / 2; });
    rows.forEach((li, i) => { li.mid = mids[i]; li.gap = Math.abs(mids[1] - mids[0]); });
    drawNight(); sc.notes.measure();
  }
  let y = scrollY; layout(); let rs; new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(layout, 60); }).observe(document.body); let wide = innerWidth; addEventListener('resize', () => { if (touch && innerWidth === wide) return; wide = innerWidth; layout(); });
  // Parts that just scroll: there the ring's canvas is put into the page, so the ring moves together with the words.
  let dock = null;
  function setDock(o, raw) {
    const at = o ? Math.round(o.top + S[o.name].y) : null; if (at === dock) return;
    ring.cur.y += (dock === null ? 0 : dock - raw) - (at === null ? 0 : at - raw); dock = at;
    gl.style.position = o ? 'absolute' : ''; gl.style.top = o ? at + 'px' : '';
  }

  let tint = false, movedAt = 0, rawWas = scrollY, last = performance.now(), first = true;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    const was = y; y = still || first ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 14)); if (Math.abs(scrollY - y) < .3) y = scrollY;
    // Which scene, how far, and how much of it is there
    let i = 0; while (i < list.length - 1 && y >= list[i + 1].top) i++;
    const A = list[i], B = list[i + 1], go2 = B && y > A.end ? (y - A.end) / (B.top - A.end) : 0;
    let pose; const raw = scrollY; if (touch && !ring.plain) setDock(B && go2 > .5 ? (B.flow ? B : null) : A.flow ? A : null, raw); if (raw !== rawWas) movedAt = now;
    const moved = raw - rawWas; rawWas = raw; lite = (go2 > .5 && B ? B : A).lite;
    if (touch && lite !== tint) { tint = lite; root.style.backgroundColor = lite ? '#e4e4e7' : ''; } // Safari colours the strip behind its bottom bar with this
    const at = o => { const q = o.s.pose(o.p, S[o.name], t); if (o.flow) q.y += o.top - raw; return q; };
    for (const o of list) { o.p = still ? 1 : cl((y - o.top) / (o.end - o.top)); o.w = 0; }
    A.w = cl(1 - go2 * 2.2); if (B) B.w = cl((go2 - .55) * 2.2);
    // Turning by hand and by itself
    if (!hand.on) { hand.y += hand.v; hand.v *= Math.pow(.05, dt); hand.x *= Math.pow(.3, dt); }
    if (!still && /hero|colour|faq/.test(A.name) && go2 === 0) { if (start.t > 9) drift = Math.min(1, drift + dt * .35); turn += dt * .32 * drift; }
    const pa = at(A); pose = pa;
    if (go2 > 0) {
      const pb = at(B), e = still ? Math.round(go2) : io(go2); pose = {};
      while (pa.ry - pb.ry > Math.PI) pa.ry -= TAU; while (pb.ry - pa.ry > Math.PI) pa.ry += TAU;
      for (const k in pb) pose[k] = mix(pa[k] ?? 0, pb[k], e);
    }
    if (pose.press === undefined) pose.press = 0;
    if (dock !== null) pose.y += raw - dock;
    if (!still && !touch) pose.rz += cl((y - was) / Math.max(dt, .008) * .00005, -.16, .16);
    if (A.flow && !go2 && dock === null) ring.cur.y -= moved; // in a flowing part the ring is glued to its place
    ring.to(pose, first || still);
    for (const o of list) { const close = !!o.s.near && y > o.top - 1.4 * VH && y < o.end + 1.4 * VH; if (o.s.tick && (o.w > 0 || o.was > 0 || first || close || o.close)) { o.s.tick(o.p, o.w, dt, t); o.was = o.w; } o.close = close; } // one last tick after leaving, also when the page jumps
    ring.step(dt); first = false;
    for (const [n, pen] of [['under', under], ['ink', ink]]) {
      const act = list.filter(o => o.w > 0 && o.s[n]), shade = n === 'under' && !ring.plain ? cl(A.lite ? 1 - go2 * 2 : 0) + (B && B.lite ? cl(go2 * 2 - 1) : 0) : 0, busy = act.length || shade > 0 || (n === 'ink' && (waves.length || ring.plain)), g = pen.g;
      if (!busy && !pen.used) continue; pen.used = !!busy;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pen.c.width, pen.c.height); g.setTransform(pen.dpr, 0, 0, pen.dpr, pen.c.width / 2, pen.c.height / 2);
      if (shade > 0) { const c = ring.cur, r = c.d * .56; g.save(); g.translate(c.x, c.y + c.d * (.2 + .22 * Math.abs(Math.cos(c.rx)))); g.scale(1, .3); const m = g.createRadialGradient(0, 0, 0, 0, 0, r); m.addColorStop(0, 'rgba(0,0,0,.42)'); m.addColorStop(.55, 'rgba(0,0,0,.2)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.globalAlpha = shade * Math.min(1, Math.max(0, Math.cos(c.rx)) * 1.4); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
      if (n === 'ink') { if (ring.plain) { const c = ring.cur; g.globalAlpha = 1 - (sc.end.m || 0); g.lineWidth = c.d * .06; g.strokeStyle = lite ? '#5b5b62' : '#d9d9de'; g.beginPath(); g.ellipse(c.x, c.y, c.d * .47, c.d * .47 * Math.max(.2, Math.sin(c.rx)), c.rz, 0, TAU); g.stroke(); g.globalAlpha = 1; } drawWaves(g, dt); }
      for (const o of act) o.s[n](g, o.w, o.p, t);
    }
  }
  requestAnimationFrame(frame);
  const rest = () => performance.now() - movedAt > 350; // getting the pictures ready takes a moment, so only while nothing scrolls
  if (phone) setTimeout(function get() { rest() ? phone.warm(rest) : setTimeout(get, 150); }, opening ? 3200 : 400);
  if (location.search.includes('test')) window.annulet = { nextDemo, list, S, ring, layout, focus, lecture, f, l, me };
})();
