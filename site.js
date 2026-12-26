// On every page: the menu, the header's colour, and the App Store link.
const APP_STORE = ''; // The App Store link goes here. Then every "Get it" goes straight to it. Until then the store button says that the link is missing.
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], head = $('header'), btn = $('#menuBtn'), menu = $('#menu');
  if (APP_STORE) for (const a of $$('a.get,a.store')) a.href = APP_STORE;
  else for (const a of $$('a.store')) a.onclick = e => { e.preventDefault(); $('.told1').textContent = 'This is a preview of the site. The App Store link isn’t connected yet.'; };
  const open = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); document.documentElement.classList.toggle('menu', on); for (const e of $$('main,body>footer')) e.inert = on; if (on) menu.querySelector('a').focus({ preventScroll: true }); };
  btn.onclick = () => open(menu.hidden);
  menu.onclick = e => { if (e.target.closest('a')) open(false); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
  matchMedia('(min-width:960px)').addEventListener('change', () => open(false));
  // Dark letters on light parts, white letters on dark ones
  const parts = $$('section,body>footer'); let was, tick = false;
  const tone = () => { tick = false; let t = 'dark'; for (const s of parts) { const r = s.getBoundingClientRect(); if (r.top <= 44 && r.bottom > 44) t = s.dataset.tone || 'dark'; } if (t !== was) head.dataset.tone = was = t; };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(tone); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('tone', ask); tone();
})();
