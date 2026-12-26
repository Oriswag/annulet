// On every page: the price in the visitor's own currency, and how many rings are in the cart.
// The prices are fixed amounts from prices.js (written by make.py), so what you see is exactly what you pay.
window.Store = (function () {
  const P = window.PRICES, keep = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const EURO = 'Vienna Brussels Zagreb Helsinki Paris Berlin Busingen Athens Dublin Rome Riga Vilnius Luxembourg Malta Amsterdam Lisbon Bratislava Ljubljana Madrid Tallinn'.split(' ');
  const ZONES = { Singapore: 'SG', Hong_Kong: 'HK', Macau: 'HK', Shanghai: 'CN', Urumqi: 'CN', Taipei: 'TW', Tokyo: 'JP', Seoul: 'KR', Kuala_Lumpur: 'MY', Kuching: 'MY', Bangkok: 'TH', Jakarta: 'ID', Makassar: 'ID', Manila: 'PH', Ho_Chi_Minh: 'VN', Saigon: 'VN', Kolkata: 'IN', Calcutta: 'IN', Dubai: 'AE', Riyadh: 'SA', London: 'GB', Zurich: 'CH', Stockholm: 'SE', Oslo: 'NO', Copenhagen: 'DK', Warsaw: 'PL', Auckland: 'NZ', Toronto: 'CA', Vancouver: 'CA', Montreal: 'CA', Edmonton: 'CA', Winnipeg: 'CA', Halifax: 'CA', Sao_Paulo: 'BR', Mexico_City: 'MX', Monterrey: 'MX', Tijuana: 'MX', Johannesburg: 'ZA', Regina: 'CA', St_Johns: 'CA' };
  // A first guess without asking anyone: the clock's time zone. The country in the language setting wins if both keep the same time (a Singapore phone set to Hong Kong time).
  const guess = () => {
    const [area, city = ''] = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').split(/\/(?=[^/]*$)/), here = area === 'Australia' ? 'AU' : area === 'Europe' && EURO.includes(city) ? 'EU' : ZONES[city] || 'US';
    const said = ((navigator.language || '').match(/-([A-Z]{2})$/) || [])[1], same = ['SG', 'HK', 'MY', 'TW', 'CN', 'PH'];
    return same.includes(here) && same.includes(said) ? said : here;
  };
  const EU = 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG'.split(' '), known = c => P[c] ? c : EU.includes(c) ? 'EU' : 'US';
  let land = keep.get('country'); const chosen = land && P[land]; if (!chosen) land = known(guess());
  const money = (n = 1) => { const p = P[land]; return (land === 'US' && !abroad ? '$' : p.sign) + (p.price * n).toLocaleString('en-US'); };
  let abroad = false; // a country without its own price pays in US dollars, and then it says US$
  const paint = () => {
    for (const e of document.querySelectorAll('[data-price]')) e.textContent = money();
    for (const s of document.querySelectorAll('select.land')) s.value = land;
    for (const e of document.querySelectorAll('[data-land]')) e.textContent = P[land].money;
    dispatchEvent(new Event('money'));
  };
  const set = c => { land = P[c] ? c : 'US'; abroad = false; keep.set('country', land); paint(); };

  // The cart: [{c: colour, n: size, q: how many}], kept only in this browser
  let cart = []; try { cart = JSON.parse(keep.get('cart') || '[]').filter(l => ['silver', 'black', 'gold'].includes(l.c) && l.n >= 7 && l.n <= 13 && l.q > 0 && l.q < 10); } catch (e) { }
  const count = () => cart.reduce((a, l) => a + l.q, 0);
  const badge = () => { const n = count(); for (const a of document.querySelectorAll('.cartb')) { a.hidden = !n; a.querySelector('b').textContent = n; a.setAttribute('aria-label', `Cart, ${n} ${n === 1 ? 'ring' : 'rings'}`); } };
  const save = () => { keep.set('cart', JSON.stringify(cart)); badge(); dispatchEvent(new Event('cart')); };
  const add = (c, n, q = 1) => { const l = cart.find(l => l.c === c && l.n === n); if (l) l.q = Math.min(9, l.q + q); else cart.push({ c, n, q }); save(); };
  const amount = (i, q) => { if (q < 1) cart.splice(i, 1); else cart[i].q = Math.min(9, q); save(); };

  for (const s of document.querySelectorAll('select.land')) { for (const c in P) s.add(new Option(`${P[c].name} (${P[c].money})`, c)); s.onchange = () => set(s.value); }
  paint(); badge();
  addEventListener('storage', e => { if (e.key === 'cart') { try { cart = JSON.parse(e.newValue || '[]'); } catch (x) { } badge(); dispatchEvent(new Event('cart')); } });
  // Hosted at Cloudflare, the site itself says which country the visitor is in. That beats the guess.
  if (!chosen && !/^(localhost|127\.|.*\.github\.io$|.*claude)/.test(location.hostname) && location.protocol === 'https:') fetch('/cdn-cgi/trace').then(r => r.ok ? r.text() : '').then(t => { const c = (t.match(/^loc=([A-Z]{2})$/m) || [])[1]; if (c && !keep.get('country')) { land = known(c); abroad = land === 'US' && c !== 'US'; paint(); } }).catch(() => { });
  return { money, add, amount, count, get cart() { return cart; }, get land() { return land; } };
})();
