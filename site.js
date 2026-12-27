// On every page: the menu, the header's colour, and the App Store link.
const APP_STORE = ''; // The App Store link goes here. Until then the buttons say that the app opens there soon.
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], head = $('header'), btn = $('#menuBtn'), menu = $('#menu');
  if (APP_STORE) for (const a of $$('a.store')) a.href = APP_STORE;
  else for (const a of $$('a.store')) a.onclick = e => { e.preventDefault(); (a.parentNode.querySelector('.storenote') || a.closest('section').querySelector('.storenote')).textContent = 'The app opens on the App Store soon.'; };
  const open = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); document.documentElement.classList.toggle('menu', on); for (const e of $$('main,body>footer')) e.inert = on; if (on) menu.querySelector('a').focus({ preventScroll: true }); };
  btn.onclick = () => open(menu.hidden);
  menu.onclick = e => { if (e.target.closest('a')) open(false); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
  matchMedia('(min-width:960px)').addEventListener('change', () => open(false));
  // The colour you chose goes along to the product page
  addEventListener('click', e => { const b = e.target.closest?.('.sw [data-c]'); if (b) for (const a of $$('a.get[href^="get.html"]')) a.href = 'get.html?c=' + b.dataset.c; });
  // Dark letters on light parts, white letters on dark ones
  const parts = $$('section,body>footer'); let was, tick = false;
  const tone = () => { tick = false; let t = 'dark'; for (const s of parts) { const r = s.getBoundingClientRect(); if (r.top <= 44 && r.bottom > 44) t = s.dataset.tone || 'dark'; } if (t !== was) head.dataset.tone = was = t; };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(tone); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('tone', ask); tone();
})();
