// The product page: pictures, colour, size, how many, the cart, and finding your size.
// The address that starts the payment (worker.js). It only exists at Cloudflare: getannulet.com and ….workers.dev. Anywhere else the cart says that paying isn't connected.
const CHECKOUT = /(^|\.)getannulet\.com$|\.workers\.dev$/.test(location.hostname) ? '/checkout' : '';
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NAME = { silver: 'Silver', black: 'Black', gold: 'Gold' }, order = { c: 'silver', size: null, q: 1 }, told = $('#told');
  // A row where one thing is chosen: click, or the arrow keys.
  const choose = (all, on) => all.forEach((b, i) => { b.onclick = () => on(b); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); const n = all[(i + k + all.length) % all.length]; n.focus(); on(n); } }; });
  const mark = (all, b) => all.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; });
  const sw = $$('.opts .sw button'), sizes = $$('.sizes button');

  // Colour: every picture changes with it
  let ring = null, open3 = null;
  // A picture that is already there waits until its new colour has arrived, so nothing goes white in between.
  const dye = (i, c) => {
    const to = `assets/shop/${i.dataset.shot}-${c}.webp?v=ba0a7c12`; if (i.alt) i.alt = i.alt.replace(/silver|black|gold/, c);
    if (!i.complete || !i.naturalWidth) { i.src = to; return; }
    const n = new Image(); n.src = to; const set = () => { if (order.c === c) i.src = to; }; n.decode().then(set, set);
  };
  const picked = () => { $('#pick').textContent = NAME[order.c] + (order.size ? ', size ' + order.size : ''); };
  const paint = b => { mark(sw, b); order.c = b.dataset.c; $('#cname').textContent = NAME[order.c]; for (const i of $$('img[data-shot]')) dye(i, order.c); picked(); if (ring) ring.finish(order.c); if (open3) open3.finish(order.c); };
  const fit = n => { mark(sizes, sizes.find(b => b.dataset.n === String(n))); order.size = n; $('#sname').textContent = n; $('.sizes').classList.remove('ask'); told.textContent = ''; picked(); };
  choose(sw, paint); choose(sizes, b => fit(+b.dataset.n));
  const want = new URLSearchParams(location.search).get('c'), first = sw.find(b => b.dataset.c === want); if (first) paint(first);

  // How many
  const many = q => { order.q = clamp(q, 1, 9); $('#q').textContent = order.q; $('#less').disabled = order.q === 1; $('#more').disabled = order.q === 9; };
  $('#less').onclick = () => many(order.q - 1); $('#more').onclick = () => many(order.q + 1); many(1);

  // The cart
  const cart = $('#cart'), list = $('#lines'), note = $('#cnote');
  const line = (l, i) => `<li><img src="assets/shop/studio-${l.c}.webp?v=ba0a7c12" alt="" width="88" height="88"><div><b>Annulet smart ring</b><span>${NAME[l.c]}, size ${l.n}</span><div class="step"><button type="button" data-i="${i}" data-d="-1" aria-label="${l.q === 1 ? 'Remove' : 'One less'}: ${NAME[l.c]}, size ${l.n}">−</button><span aria-label="How many">${l.q}</span><button type="button" data-i="${i}" data-d="1" ${l.q === 9 ? 'disabled' : ''} aria-label="One more: ${NAME[l.c]}, size ${l.n}">+</button></div></div><p>${Store.money(l.q)}</p></li>`;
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
  let paying = false;
  const going = on => {
    const b = $('#payb'); paying = on; b.classList.toggle('going', on && !still); b.setAttribute('aria-busy', on);
    if (on) b.setAttribute('aria-label', 'Opening the payment page'); else b.removeAttribute('aria-label');
    if (still) b.querySelector('span').textContent = on ? 'One moment' : 'Go to payment';
  };
  $('#payb').onclick = async () => {
    if (!CHECKOUT) { note.textContent = 'This is a preview of the site, so paying isn’t connected yet.'; return; }
    if (paying) return;
    going(true); note.textContent = '';
    // At least this long, so the ring closes and goes around once instead of flickering.
    const turn = new Promise(r => setTimeout(r, still ? 0 : 1300));
    try { const r = await fetch(CHECKOUT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ country: Store.land, items: Store.cart }) }), d = await r.json(); if (!r.ok || !d.url) throw d; await turn; location.href = d.url; }
    catch (x) { note.textContent = x.show ? x.error : 'The payment page didn’t open. Check your internet and try again.'; going(false); }
  };
  // Back from the payment page: the button is a button again.
  addEventListener('pageshow', e => { if (e.persisted) going(false); });
  // The buy bar stays at the bottom while the real button is out of sight
  // It also steps aside while the box is in the middle of the screen: that one has its own buttons down there.
  let past = false, atBox = false; const bar = () => $('#quick').classList.toggle('on', past && !atBox);
  new IntersectionObserver(l => { const r = l.at(-1); past = !r.isIntersecting && r.boundingClientRect.top < 0; bar(); }).observe($('#addb'));
  new IntersectionObserver(l => { atBox = l.at(-1).isIntersecting; bar(); }, { rootMargin: '0px 0px -15% 0px' }).observe($('#say3'));

  // Pictures: swipe, arrows or the small ones below
  const shots = $('#shots'), figs = $$('#shots figure'), thumbs = $$('.thumbs button'); let at = 0;
  const go = i => shots.scrollTo({ left: figs[(i + figs.length) % figs.length].offsetLeft, behavior: still ? 'auto' : 'smooth' });
  const seen = i => { at = i; thumbs.forEach((b, n) => b.toggleAttribute('aria-current', n === i)); { const b = thumbs[i], r = b.parentNode; r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } if (figs[i].id === 'turn') start(); };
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

  // The 3D parts are half a megabyte, so they only come when somebody gets near the box or opens the 3D picture.
  let parts3 = null;
  const three = () => parts3 ||= ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', 'parts3d.js', 'ring3d.js', 'box3d.js'].reduce((p, src, n) => p.then(() => new Promise((ok, no) => {
    const s = document.createElement('script'); if (!n) { s.integrity = 'sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O'; s.crossOrigin = 'anonymous'; }
    s.onload = ok; s.onerror = no; s.src = src; document.head.append(s);
  })), document.fonts.ready).catch(() => { parts3 = null; });
  // Once the page itself is there and quiet, they are fetched ahead, so the box isn't empty when you scroll to it.
  if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || (f => f()))(() => three()), 1500));
  // The 3D ring is made when you get to it
  const box = $('#look'), hand = { x: 0, y: .35, v: 0 }; let begun = false;
  box.onpointerdown = e => { box.setPointerCapture(e.pointerId); hand.on = true; hand.px = e.clientX; hand.py = e.clientY; };
  box.onpointermove = e => { if (!hand.on) return; hand.v = (e.clientX - hand.px) * .011; hand.y += hand.v; if (e.pointerType === 'mouse') hand.x = clamp(hand.x + (e.clientY - hand.py) * .007, -.5, .7); hand.px = e.clientX; hand.py = e.clientY; };
  box.onpointerup = box.onpointercancel = () => hand.on = false;
  function start() {
    if (begun) return; begun = true;
    three().then(() => {
      try { ring = Ring3D($('#gl')); } catch (e) { } if (!ring) { box.textContent = 'Your browser can’t show 3D.'; return; }
      ring.finish(order.c, true); let onA = true, last = performance.now(), fresh = true;
      new IntersectionObserver(l => onA = l[0].isIntersecting, { root: null }).observe(box);
      (function frame(now) {
        requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) || .016; last = now; if (!onA) return;
        if (!hand.on) { hand.y += hand.v + (still ? 0 : dt * .3); hand.v *= Math.pow(.05, dt); hand.x *= Math.pow(.3, dt); }
        const m = Math.min(box.clientWidth, box.clientHeight);
        ring.to({ x: 0, y: 0, d: m * .62, rx: .52 + hand.x, ry: hand.y, rz: -.14, led: .4, light: 1, press: 0 }, fresh); fresh = false; ring.step(dt);
      })(last);
    });
  }

  // The box: a tap or the button does the next thing, dragging turns what you hold, holding the ring lights it up
  const stage = $('#stage3'), next = $('#nextb'), again = $('#backb'), say = $('#say3');
  const STEP = [['The box', 'Tap it, or lift the lid.', 'Lift the lid'], ['The charging case', 'Your ring is inside.', 'Open the case'], ['Your ring', 'Charging on its post. 2 hours, and it’s full.', 'Take the ring'], ['Yours', 'Drag to turn it. Hold it, and it listens.', 'Put it all back']];
  let on3 = 0, hold3 = null, timer = 0, saw = false, made = false;
  const tell = () => { const [a, b, c] = STEP[on3]; say.innerHTML = `<b>${a}</b><span>${b}</span>`; next.textContent = c; again.hidden = on3 === 0 || on3 === 3; stage.dataset.step = on3; };
  const goTo = n => { on3 = (n + 4) % 4; tell(); if (open3) open3.go(on3, still); };
  next.onclick = () => goTo(on3 + 1); again.onclick = () => goTo(on3 - 1);
  const area = $('#area3');
  area.onpointerdown = e => { if (e.button) return; area.setPointerCapture(e.pointerId); hold3 = { x: e.clientX, y: e.clientY, far: 0 }; if (on3 === 3) timer = setTimeout(() => open3 && open3.glow(true), 160); };
  area.onpointermove = e => { if (!hold3) return; const d = e.clientX - hold3.x; hold3.far += Math.abs(d) + Math.abs(e.clientY - hold3.y); hold3.x = e.clientX; hold3.y = e.clientY; if (open3 && hold3.far > 5) open3.turn(d * .009); };
  const free = tap => { clearTimeout(timer); if (open3) open3.glow(false); if (tap && hold3 && hold3.far < 6 && on3 < 3) goTo(on3 + 1); hold3 = null; };
  area.onpointerup = () => free(true); area.onpointercancel = () => free(false); area.oncontextmenu = e => e.preventDefault();
  tell();
  new IntersectionObserver(l => { saw = l[0].isIntersecting; if (saw && !made) { made = true; three().then(() => {
    try { open3 = Box3D($('#gl2')); } catch (e) { } if (!open3) { stage.classList.add('flat'); return; }
    stage.classList.add('there'); open3.finish(order.c); open3.go(on3, true); let last = performance.now();
    (function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) || .016; last = now; if (saw) open3.step(dt, !!hold3, !still); })(last);
  }); } }, { rootMargin: '900px 0px' }).observe(stage);

  // The app: choose a part, see its screen
  const parts = $$('.inapp [role=tab]'), screens = $$('.inapp .phone img');
  const part = b => { parts.forEach(o => { o.setAttribute('aria-selected', o === b); o.tabIndex = o === b ? 0 : -1; }); screens.forEach(s => { const y = s.dataset.s === b.dataset.s; s.classList.toggle('on', y); s.setAttribute('aria-hidden', !y); }); $('#apptext').textContent = b.dataset.d; };
  choose(parts, part);
})();
