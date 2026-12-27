// On every page: the price in the visitor's own currency, and how many rings are in the cart.
// The prices are fixed amounts from prices.js (written by make.py), so what you see is exactly what you pay.
window.Store = (function () {
  const P = window.PRICES, keep = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const EU = 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG'.split(' '), known = c => P[c] ? c : EU.includes(c) ? 'EU' : 'US';
  // A country somebody picked themselves stays. Otherwise the connection says it (below), and until then nothing is guessed.
  let land = keep.get('land'); const chosen = land && P[land]; if (!chosen) land = 'US';
  const money = (n = 1) => { const p = P[land]; return (land === 'US' && !abroad ? '$' : p.sign) + (p.price * n).toLocaleString('en-US'); };
  let abroad = false; // a country without its own price pays in US dollars, and then it says US$
  const paint = () => {
    for (const e of document.querySelectorAll('[data-price]')) e.textContent = money();
    for (const s of document.querySelectorAll('select.land')) s.value = land;
    for (const e of document.querySelectorAll('[data-land]')) e.textContent = P[land].money;
    dispatchEvent(new Event('money'));
  };
  const set = c => { land = P[c] ? c : 'US'; abroad = false; keep.set('land', land); paint(); show(); };

  // The cart: [{c: colour, n: size, q: how many}], kept only in this browser
  const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const read = s => { try { return JSON.parse(s || '[]').filter(l => l && ['silver', 'black', 'gold'].includes(l.c) && whole(l.n, 7, 13) && whole(l.q, 1, 9)); } catch (e) { return []; } };
  let cart = read(keep.get('cart'));
  const count = () => cart.reduce((a, l) => a + l.q, 0);
  const badge = () => { const n = count(); for (const a of document.querySelectorAll('.cartb')) { a.hidden = !n; a.querySelector('b').textContent = n; a.setAttribute('aria-label', `Cart, ${n} ${n === 1 ? 'ring' : 'rings'}`); } };
  const save = () => { keep.set('cart', JSON.stringify(cart)); badge(); dispatchEvent(new Event('cart')); };
  const add = (c, n, q = 1) => { const l = cart.find(l => l.c === c && l.n === n); if (l) l.q = Math.min(9, l.q + q); else cart.push({ c, n, q }); save(); };
  const amount = (i, q) => { if (q < 1) cart.splice(i, 1); else cart[i].q = Math.min(9, q); save(); };

  for (const s of document.querySelectorAll('select.land')) { for (const c in P) s.add(new Option(`${P[c].name} (${P[c].money})`, c)); s.onchange = () => set(s.value); }
  paint(); badge();
  addEventListener('storage', e => { if (e.key === 'cart') { cart = read(e.newValue); badge(); dispatchEvent(new Event('cart')); } });
  // Which country the visitor is really in, from the connection. Not from the clock: a Mac set to Hong Kong time can be in Singapore.
  // The price waits for the answer, so it never jumps from one currency to another. No answer in 1.5 seconds: US dollars.
  const root = document.documentElement, show = () => root.classList.remove('pricing'), use = c => { land = known(c); abroad = land === 'US' && c !== 'US'; paint(); };
  if (!chosen) {
    let c; try { c = sessionStorage.getItem('here'); } catch (e) { }
    if (c) use(c); else {
      root.classList.add('pricing'); const late = setTimeout(show, 1500);
      const ask = u => fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.text() : '').then(t => (t.match(/^loc=([A-Z]{2})$/m) || [])[1]);
      // On Cloudflare our own address knows it. Anywhere else, Cloudflare's own page does.
      const near = !/^(localhost|127\.|.*\.github\.io$)/.test(location.hostname);
      (near ? ask('/cdn-cgi/trace').catch(() => { }) : Promise.resolve()).then(c => c || ask('https://www.cloudflare.com/cdn-cgi/trace')).then(c => {
        if (!c || keep.get('land')) return; try { sessionStorage.setItem('here', c); } catch (e) { } use(c);
      }).catch(() => { }).finally(() => { clearTimeout(late); show(); });
    }
  }
  return { money, add, amount, count, get cart() { return cart; }, get land() { return land; } };
})();
