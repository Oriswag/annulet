// Runs at Cloudflare (free). Every page of the site is a plain file; only two addresses run this. /checkout: the cart comes in, a Stripe payment page comes back. /ai: the app's class notes.
// Cloudflare puts a new version up by itself after every push. Its settings are in wrangler.jsonc.
// The prices are looked up here, so nobody can change them in their browser.
// Trying it: in Cloudflare, add the secret STRIPE_KEY with Stripe's test key. With a test key every country works and delivery costs 0.
// The test key only works at ….workers.dev. At getannulet.com the cart says that orders aren't open, so no real customer lands on a pretend payment page.
// Real selling: 1. fill in DELIVERY below. 2. Put Stripe's live key in STRIPE_KEY. That opens the shop at getannulet.com.
import PRICES from './prices.mjs'
import notes from './notes.mjs' // the AI for class notes, made from Server/worker.js

// What delivery costs, in that country's own money. Only countries in this list can order. For example: { SG: 5, MY: 25 }
// Free everywhere (Jason, 27 Dec 2026). To charge for a country, put its amount after the list: { ...FREE, US: 5 }
const FREE = Object.fromEntries(Object.keys(PRICES).map(c => [c, 0]))
const DELIVERY = { ...FREE }
// Countries without their own price: they pay in US dollars, together with the United States.
const OTHERS = 'US AD AL AM AR AZ BA BB BD BH BM BN BO BS BW BZ CL CO CR CZ DO DZ EC EG FJ GE GH GI GT GY HN HU IL IS JM JO KE KH KW KZ LA LI LK MA MC MD ME MK MN MO MU MV NA NG NP OM PA PE PG PK PR PY QA RO RS RW SN SM SV TN TR TT TZ UG UY UZ ZM'.split(' ')
const EURO = 'AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG'.split(' ')
const WHOLE = ['jpy', 'krw', 'vnd'] // currencies without cents
const COLOUR = { silver: 'Silver', black: 'Black', gold: 'Gold' }
const say = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

async function pay(request, env) {
  let cart
  try { cart = await request.json() } catch { return say({ error: 'Not a cart' }, 400) }
  const p = Object.hasOwn(PRICES, String(cart?.country)) && PRICES[cart.country], items = cart?.items
  const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b
  if (!p || !Array.isArray(items) || items.length < 1 || items.length > 21 || !items.every(i => i && Object.hasOwn(COLOUR, i.c) && whole(i.n, 7, 13) && whole(i.q, 1, 9))) return say({ error: 'Not a cart' }, 400)

  const key = String(env.STRIPE_KEY ?? '').trim(), trial = /^[rs]k_test_/.test(key)
  if (!/^[rs]k_(test|live)_/.test(key)) {
    // Says what is wrong with the key, never the key itself.
    const why = key.startsWith('pk_') ? 'publishable key, needs the secret one' : key ? 'not a Stripe secret key' : Object.keys(env).some(n => n !== 'STRIPE_KEY' && /stripe|secret|key/i.test(n)) ? 'key has another name, needs STRIPE_KEY' : 'no key'
    return say({ error: 'Paying isn’t connected yet.', show: true, why }, 503)
  }
  if (trial && !/\.workers\.dev$/.test(new URL(request.url).hostname)) return say({ error: 'Orders aren’t open yet.', show: true }, 503)
  if (!trial && !Object.hasOwn(DELIVERY, cart.country)) return say({ error: 'We don’t deliver to this country yet.', show: true }, 400)

  const site = new URL(request.url).origin, currency = p.money.toLowerCase(), f = new URLSearchParams({ mode: 'payment', success_url: site + '/thanks', cancel_url: site + '/get#cart', 'phone_number_collection[enabled]': 'true' })
  const cents = n => Math.round(n * (WHOLE.includes(currency) ? 1 : 100)), send = 'shipping_options[0][shipping_rate_data]'
  ;(cart.country === 'EU' ? EURO : cart.country === 'US' ? OTHERS : [cart.country]).forEach((c, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, c))
  f.set(send + '[type]', 'fixed_amount'); f.set(send + '[display_name]', DELIVERY[cart.country] ? 'Delivery' : 'Free delivery'); f.set(send + '[fixed_amount][amount]', trial && !Object.hasOwn(DELIVERY, cart.country) ? 0 : cents(DELIVERY[cart.country])); f.set(send + '[fixed_amount][currency]', currency)
  items.forEach((it, i) => {
    f.set(`line_items[${i}][quantity]`, it.q)
    f.set(`line_items[${i}][price_data][currency]`, currency)
    f.set(`line_items[${i}][price_data][unit_amount]`, cents(p.price))
    f.set(`line_items[${i}][price_data][product_data][name]`, `Annulet smart ring, ${COLOUR[it.c]}, size ${it.n}`)
  })
  // The payment page in our own look, with a picture of the chosen ring. If Stripe refuses any of it, the plain page opens instead: selling comes first.
  const nice = new URLSearchParams(f), pics = 'https://getannulet.com/assets/'
  items.forEach((it, i) => { nice.set(`line_items[${i}][price_data][product_data][images][0]`, `${pics}shop/pay-${it.c}.jpg`); nice.set(`line_items[${i}][price_data][product_data][description]`, 'With its charging case and the app') })
  for (const [k, v] of Object.entries({ display_name: 'Annulet', background_color: '#f4f4f6', button_color: '#131315', border_style: 'pill' })) nice.set(`branding_settings[${k}]`, v)
  const ask = body => fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/x-www-form-urlencoded' }, body })
  let r = await ask(nice)
  if (r.status === 400) { console.error('Stripe refused the look', (await r.json().catch(() => ({})))?.error?.param); r = await ask(f) }
  if (!r.ok) { console.error('Stripe said no', r.status); return say({ error: 'No payment page' }, 502) }
  return say({ url: (await r.json()).url })
}

// Sixty a minute from one connection is plenty, also for a whole school behind one. It keeps a script from using up the free AI or opening thousands of payment pages.
const tooMany = async (request, env) => !!env.CROWD && !(await env.CROWD.limit({ key: request.headers.get('cf-connecting-ip') ?? '' }).catch(() => ({ success: true }))).success

export default {
  async fetch(request, env) {
    const u = new URL(request.url), real = /(^|\.)getannulet\.com$/.test(u.hostname)
    // One address, always the secure one: http and www go to https://getannulet.com
    if (real && (u.protocol === 'http:' || u.hostname !== 'getannulet.com')) return Response.redirect('https://getannulet.com' + u.pathname + u.search, 301)
    if (request.method === 'POST' && await tooMany(request, env)) return say({ error: 'Too many tries. Wait a minute.', show: true, why: 'slow down' }, 429)
    if (u.pathname.startsWith('/ai/')) { // The notes only get the AI and the counters, never the Stripe key.
      const to = new URL(u); to.pathname = u.pathname.slice(3)
      return notes.fetch(new Request(to, request), { AI: env.AI, COUNTS: env.COUNTS, RATE: env.RATE })
    }
    if (u.pathname !== '/checkout') {
      const page = await env.ASSETS.fetch(request), r = new Response(page.body, page)
      r.headers.set('x-content-type-options', 'nosniff'); r.headers.set('referrer-policy', 'strict-origin-when-cross-origin'); r.headers.set('x-frame-options', 'SAMEORIGIN')
      // Pictures and the letters stay in the browser for a day, so the next page is there at once. Pages and code are always asked for again: they have to fit together.
      if (page.ok && u.pathname.startsWith('/assets/')) r.headers.set('cache-control', 'public, max-age=86400, stale-while-revalidate=604800')
      if (real) r.headers.set('strict-transport-security', 'max-age=15552000') // the browser remembers to use the secure address for half a year
      else r.headers.set('x-robots-tag', 'noindex') // the testing address stays out of Google
      return r
    }
    return request.method === 'POST' ? pay(request, env) : say({ error: 'Only a cart can go here' }, 405)
  }
}
