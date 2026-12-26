// The product page: choose a colour and a size, see the ring in its case, find your size, buy.
const CHECKOUT = ''; // The payment link goes here (for example from Stripe). The chosen colour and size are added to it. Until then the button says that paying isn't connected.
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const order = { c: 'silver', size: null }, rings = [], NAME = { silver: 'Silver', black: 'Black', gold: 'Gold' }, told = $('#told'), buy = $('#buyb');
  // A row where one thing is chosen: click, or the arrow keys.
  const choose = (all, on) => { all.forEach((b, i) => { b.onclick = () => on(b); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const n = all[(i + k + all.length) % all.length]; n.focus(); on(n); } }; }); };
  const mark = (all, b) => all.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; });
  const sw = $$('.sw button'), sizes = $$('.sizes button'), views = $$('.views button');
  const paint = b => { mark(sw, b); order.c = b.dataset.c; $('#cname').textContent = NAME[order.c]; for (const r of rings) r.finish(order.c); told.textContent = ''; hand.v = still ? 0 : .16; };
  const fit = n => { const b = sizes.find(b => b.dataset.n === String(n)); mark(sizes, b); order.size = n; $('#sname').textContent = n; $('.sizes').classList.remove('ask'); told.textContent = ''; };
  const hand = { x: 0, y: .35, v: 0 }; let inCase = false;
  const look = b => { mark(views, b); inCase = b.dataset.v === 'case'; };
  choose(sw, paint); choose(sizes, b => fit(+b.dataset.n)); choose(views, look);
  buy.onclick = () => {
    if (!order.size) { $('.sizes').classList.add('ask'); told.textContent = 'Choose your size first.'; sizes[0].focus({ preventScroll: true }); $('.sizes').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); return; }
    if (CHECKOUT) { location.href = CHECKOUT + (CHECKOUT.includes('?') ? '&' : '?') + 'client_reference_id=' + order.c + '-' + order.size; return; }
    told.textContent = `${NAME[order.c]}, size ${order.size}. This is a preview of the site, so paying isn’t connected yet.`;
  };

  // Find your size: millimetres around the finger. Between two sizes, the bigger one.
  const mm = $('#mm'), use = $('#use'); let found = 9;
  const measure = () => {
    const v = +mm.value, n = Math.ceil((v - 36.9) / 2.55), ok = n >= 7 && n <= 13; found = ok ? n : null;
    mm.style.setProperty('--at', (v - mm.min) / (mm.max - mm.min)); mm.setAttribute('aria-valuetext', v + ' millimetres' + (ok ? ', size ' + n : ''));
    $('#mmv').textContent = v + ' mm'; $('#fit').textContent = ok ? 'Size ' + n : n < 7 ? 'Too small' : 'Too big';
    $('#fitp').textContent = ok ? 'Between two sizes, take the bigger one. That’s already done here.' : n < 7 ? 'Our smallest is size 7. Try a bigger finger.' : 'Our biggest is size 13. Try a smaller finger.';
    use.hidden = !ok; if (ok) use.textContent = 'Use size ' + n;
  };
  mm.oninput = measure; measure();
  use.onclick = () => { fit(found); $('#buy').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };

  const want = new URLSearchParams(location.search).get('c'), first = sw.find(b => b.dataset.c === want); if (first) { paint(first); hand.v = 0; }

  // The two 3D pictures: the ring next to the price, and the case further down.
  document.fonts.ready.then(() => {
    const box = $('#look'), scene = $('#casebox'), part = $('.casing'), steps = $$('.steps3 li');
    const make = cv => { let r = null; try { r = Ring3D(cv); } catch (e) { } if (r) { r.withCase(); r.finish(order.c, true); rings.push(r); } return r; };
    const A = make($('#gl')); if (!A) document.documentElement.classList.add('flat');
    let B = null, onA = true, onB = false, last = performance.now(), fresh = true, freshB = true;
    box.onpointerdown = e => { box.setPointerCapture(e.pointerId); hand.on = true; hand.px = e.clientX; hand.py = e.clientY; };
    box.onpointermove = e => { if (!hand.on) return; hand.v = (e.clientX - hand.px) * .011; hand.y += hand.v; if (e.pointerType === 'mouse') hand.x = clamp(hand.x + (e.clientY - hand.py) * .007, -.5, .7); hand.px = e.clientX; hand.py = e.clientY; };
    box.onpointerup = box.onpointercancel = () => hand.on = false;
    new IntersectionObserver(l => onA = l[0].isIntersecting).observe(box);
    new IntersectionObserver(l => { onB = l[0].isIntersecting; if (onB && !B && A) B = make($('#gl2')); }, { rootMargin: '60% 0px' }).observe(part);
    let step = -1;
    (function frame(now) {
      requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) || .016; last = now;
      if (A && onA) {
        if (!hand.on) { hand.y += hand.v + (still ? 0 : dt * (inCase ? .16 : .3)); hand.v *= Math.pow(.05, dt); hand.x *= Math.pow(.3, dt); }
        const c = A.cur, m = Math.min(box.clientWidth, box.clientHeight), high = c.lift > 11;
        // Into the case: the case comes up, then the ring sinks onto the post. Out of it: the other way round.
        const g = inCase ? { box: 1, lift: c.box > .9 ? 0 : 17 } : c.box < .1 ? { box: 0, lift: 0 } : { box: high || c.box < .9 ? 0 : 1, lift: 17 };
        if (still) { g.box = +inCase; g.lift = 0; }
        A.to({ x: 0, y: inCase ? m * .13 : 0, d: m * (inCase ? .36 : .8), rx: (inCase ? .44 : .52) + hand.x, ry: hand.y, rz: inCase ? 0 : -.14, led: inCase ? 1 : .4, light: 1, press: 0, lid: 0, ...g }, fresh || (still && c.box !== g.box)); fresh = false; A.step(dt);
      }
      const r = part.getBoundingClientRect(), p = still ? .5 : clamp(-r.top / Math.max(1, r.height - innerHeight));
      const n = still ? 3 : p < .3 ? 0 : p < .62 ? 1 : 2; if (n !== step) { step = n; steps.forEach((l, i) => l.classList.toggle('on', still || i === n)); }
      if (B && onB) {
        const m = Math.min(scene.clientWidth, scene.clientHeight), ease = t => t * t * (3 - 2 * t), down = ease(clamp((p - .04) / .26)), shut = ease(clamp((p - .36) / .28)), done = clamp((p - .66) / .06);
        B.to({ x: 0, y: m * (.115 - .075 * shut), d: m * (.345 + .1 * shut), rx: .46 - .1 * shut, ry: .5 + 2.2 * (1 - down), rz: 0, lift: 19 * (1 - down), box: 1, lid: still ? 0 : shut, led: still ? 1 : done, light: 1, press: 0 }, freshB); freshB = false; B.step(dt, 160);
      }
    })(last);
  });
})();
