// The ring on its own page: drag it, change its colour.
document.fonts.ready.then(() => {
  const $$ = s => [...document.querySelectorAll(s)], cv = document.querySelector('#gl'), box = cv.parentNode, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ring = null; try { ring = Ring3D(cv); } catch (e) { } const hand = { x: 0, y: .3, v: 0 };
  box.onpointerdown = e => { box.setPointerCapture(e.pointerId); hand.on = true; hand.px = e.clientX; hand.py = e.clientY; };
  box.onpointermove = e => { if (!hand.on) return; hand.v = (e.clientX - hand.px) * .011; hand.y += hand.v; if (e.pointerType === 'mouse') hand.x = Math.max(-.8, Math.min(.9, hand.x + (e.clientY - hand.py) * .007)); hand.px = e.clientX; hand.py = e.clientY; };
  box.onpointerup = box.onpointercancel = () => hand.on = false;
  const sw = $$('.sw button'), paint = b => { sw.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; }); document.querySelector('#tone').textContent = b.getAttribute('aria-label'); if (ring) ring.finish(b.dataset.c); if (!still) hand.v = .3; };
  sw.forEach((b, i) => { b.onclick = () => paint(b); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const n = sw[(i + k + 3) % 3]; n.focus(); paint(n); } }; });
  if (!ring) return; let last = performance.now(), first = true, on = true; new IntersectionObserver(l => on = l[0].isIntersecting).observe(box);
  (function frame(now) {
    requestAnimationFrame(frame); if (!on) return; const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) || .016; last = now;
    if (!hand.on) { hand.y += hand.v + (still ? 0 : dt * .32); hand.v *= Math.pow(.05, dt); hand.x *= Math.pow(.3, dt); }
    ring.to({ x: 0, y: 0, d: Math.min(box.clientWidth, box.clientHeight) * .92, rx: .52 + hand.x, ry: hand.y, rz: -.14, led: .4, light: 1, press: 0 }, first); first = false; ring.step(dt);
  })(last);
});
