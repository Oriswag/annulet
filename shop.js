// The product page: pictures, colour, size, how many, the cart, and finding your size.
// The address that starts the payment (worker.js). It only exists at Cloudflare: getannulet.com and ….workers.dev. Anywhere else the cart says that paying isn't connected.
const CHECKOUT = /(^|\.)getannulet\.com$|\.workers\.dev$/.test(location.hostname) ? '/checkout' : '';
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NAME = { silver: 'Silver', black: 'Black', gold: 'Gold' }, order = { c: 'silver', size: null, q: 1 }, told = $('#told');
  // A row where one thing is chosen: click, or the arrow keys.
  const choose = (all, on) => all.forEach((b, i) => { b.onclick = () => on(b); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const n = all[(i + k + all.length) % all.length]; n.focus(); on(n); } }; });
  const mark = (all, b) => all.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; });
  const sw = $$('.opts .sw button'), sizes = $$('.sizes button'), views = $$('.views button');

  // Colour: every picture changes with it
  let ring = null;
  const paint = b => { mark(sw, b); order.c = b.dataset.c; $('#cname').textContent = NAME[order.c]; for (const i of $$('img[data-shot]')) { i.src = `assets/shop/${i.dataset.shot}-${order.c}.webp`; if (i.alt) i.alt = i.alt.replace(/silver|black|gold/, order.c); } if (ring) ring.finish(order.c); };
  const fit = n => { mark(sizes, sizes.find(b => b.dataset.n === String(n))); order.size = n; $('#sname').textContent = n; $('.sizes').classList.remove('ask'); told.textContent = ''; };
  choose(sw, paint); choose(sizes, b => fit(+b.dataset.n));
  const want = new URLSearchParams(location.search).get('c'), first = sw.find(b => b.dataset.c === want); if (first) paint(first);

  // How many
  const many = q => { order.q = clamp(q, 1, 9); $('#q').textContent = order.q; $('#less').disabled = order.q === 1; $('#more').disabled = order.q === 9; };
  $('#less').onclick = () => many(order.q - 1); $('#more').onclick = () => many(order.q + 1); many(1);

  // The cart
  const cart = $('#cart'), list = $('#lines'), note = $('#cnote');
  const line = (l, i) => `<li><img src="assets/shop/studio-${l.c}.webp" alt="" width="88" height="88"><div><b>Annulet ring</b><span>${NAME[l.c]}, size ${l.n}</span><div class="step"><button type="button" data-i="${i}" data-d="-1" aria-label="${l.q === 1 ? 'Remove' : 'One less'}: ${NAME[l.c]}, size ${l.n}">−</button><span aria-label="How many">${l.q}</span><button type="button" data-i="${i}" data-d="1" ${l.q === 9 ? 'disabled' : ''} aria-label="One more: ${NAME[l.c]}, size ${l.n}">+</button></div></div><p>${Store.money(l.q)}</p></li>`;
  const fill = () => { const n = Store.count(); list.innerHTML = Store.cart.map(line).join(''); cart.classList.toggle('empty', !n); $('#total').textContent = n ? Store.money(n) : ''; };
  const show = () => { note.textContent = ''; fill(); if (!cart.open) cart.showModal(); };
  list.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, d = b.dataset.d; Store.amount(i, Store.cart[i].q + +d); (list.querySelector(`[data-i="${i}"][data-d="${d}"]:not(:disabled)`) || $('#shut')).focus(); };
  addEventListener('cart', fill); addEventListener('money', fill);
  $('#shut').onclick = $('#keep').onclick = () => cart.close();
  cart.onclick = e => { if (e.target === cart) cart.close(); };
  for (const a of $$('.cartb')) a.onclick = e => { e.preventDefault(); show(); };
  if (location.hash === '#cart') { history.replaceState(null, '', location.pathname + location.search); show(); }

  const ready = () => {
    if (order.size) return true;
    $('.sizes').classList.add('ask'); told.textContent = 'Choose your size first.'; $('.sizes').scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); sizes[0].focus({ preventScroll: true }); return false;
  };
  const add = () => { if (ready()) { Store.add(order.c, order.size, order.q); many(1); show(); } };
  $('#addb').onclick = $('#quickb').onclick = add;
  $('#payb').onclick = async e => {
    if (!CHECKOUT) { note.textContent = 'This is a preview of the site, so paying isn’t connected yet.'; return; }
    const b = e.currentTarget; b.disabled = true; note.textContent = 'Opening the payment page.';
    try { const r = await fetch(CHECKOUT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ country: Store.land, items: Store.cart }) }), d = await r.json(); if (!r.ok || !d.url) throw d; location.href = d.url; }
    catch (x) { note.textContent = x.show ? x.error : 'The payment page didn’t open. Check your internet and try again.'; b.disabled = false; }
  };
  // On a phone the button stays at the bottom while the real one is out of sight
  new IntersectionObserver(l => { const r = l[0]; $('#quick').classList.toggle('on', !r.isIntersecting && r.boundingClientRect.top < 0); }).observe($('#addb'));

  // Pictures: swipe, arrows or the small ones below
  const shots = $('#shots'), figs = $$('#shots figure'), thumbs = $$('.thumbs button'); let at = 0;
  const go = i => shots.scrollTo({ left: figs[(i + figs.length) % figs.length].offsetLeft, behavior: still ? 'auto' : 'smooth' });
  const seen = i => { at = i; thumbs.forEach((b, n) => b.toggleAttribute('aria-current', n === i)); if (figs[i].id === 'turn') start(); };
  thumbs.forEach((b, i) => b.onclick = () => go(i)); $('#prev').onclick = () => go(at - 1); $('#next').onclick = () => go(at + 1);
  let tick = false; shots.addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; const i = Math.round(shots.scrollLeft / shots.clientWidth); if (i !== at) seen(i); }); } }, { passive: true });
  addEventListener('resize', () => shots.scrollTo({ left: figs[at].offsetLeft, behavior: 'instant' }));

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

  // The 3D ring is made when you get to it
  const box = $('#look'), hand = { x: 0, y: .35, v: 0 }; let inCase = false, begun = false;
  choose(views, b => { mark(views, b); inCase = b.dataset.v === 'case'; });
  box.onpointerdown = e => { box.setPointerCapture(e.pointerId); hand.on = true; hand.px = e.clientX; hand.py = e.clientY; };
  box.onpointermove = e => { if (!hand.on) return; hand.v = (e.clientX - hand.px) * .011; hand.y += hand.v; if (e.pointerType === 'mouse') hand.x = clamp(hand.x + (e.clientY - hand.py) * .007, -.5, .7); hand.px = e.clientX; hand.py = e.clientY; };
  box.onpointerup = box.onpointercancel = () => hand.on = false;
  function start() {
    if (begun) return; begun = true;
    document.fonts.ready.then(() => {
      try { ring = Ring3D($('#gl')); } catch (e) { } if (!ring) { box.textContent = 'Your browser can’t show 3D.'; return; }
      ring.withCase(); ring.finish(order.c, true); let onA = true, last = performance.now(), fresh = true;
      new IntersectionObserver(l => onA = l[0].isIntersecting, { root: null }).observe(box);
      (function frame(now) {
        requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) || .016; last = now; if (!onA) return;
        if (!hand.on) { hand.y += hand.v + (still ? 0 : dt * (inCase ? .16 : .3)); hand.v *= Math.pow(.05, dt); hand.x *= Math.pow(.3, dt); }
        const c = ring.cur, m = Math.min(box.clientWidth, box.clientHeight), high = c.lift > 11;
        // Into the case: the case comes up, then the ring sinks onto the post. Out of it: the other way round.
        const g = inCase ? { box: 1, lift: c.box > .9 ? 0 : 17 } : c.box < .1 ? { box: 0, lift: 0 } : { box: high || c.box < .9 ? 0 : 1, lift: 17 };
        if (still) { g.box = +inCase; g.lift = 0; }
        ring.to({ x: 0, y: inCase ? m * .008 : -m * .03, d: m * (inCase ? .27 : .6), rx: (inCase ? .44 : .52) + hand.x, ry: hand.y, rz: inCase ? 0 : -.14, led: inCase ? 1 : .4, light: 1, press: 0, lid: 0, ...g }, fresh || (still && c.box !== g.box)); fresh = false; ring.step(dt);
      })(last);
    });
  }
})();
