import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
const script = /<script is:inline define:vars=[^>]*>([\s\S]*?)<\/script>/.exec(src)[1];

// Runs the real inline script from Base.astro against a minimal fake DOM.
function load(ga4) {
  const listeners = [];
  const window = {};
  const document = { addEventListener: (type, fn, capture) => listeners.push({ type, fn, capture }) };
  const ctx = vm.createContext({ window, document, URL, location: { pathname: '/guides/' }, regions: [], ga4 });
  // In browsers window.dataLayer is also the global `dataLayer`.
  Object.defineProperty(ctx, 'dataLayer', { get: () => window.dataLayer });
  vm.runInContext(script, ctx);
  const clicks = listeners.filter((l) => l.type === 'click');
  const click = (link) => clicks.forEach((l) => l.fn({ target: { closest: (sel) => (sel === 'a[data-affiliate-link]' ? link : null) } }));
  const events = () => window.dataLayer.map((a) => [...a]).filter((a) => a[0] === 'event');
  return { clicks, click, events };
}
const bydfi = { href: 'https://www.bydfi.com/en/register?ru=test' };

test('footer BYDFi link keeps the data-affiliate-link hook', () => {
  assert.match(src, /<a href=\{site\.affiliates\.bydfi\}[^>]* data-affiliate-link>/);
});
test('affiliate click sends exactly one affiliate_click event', () => {
  const page = load('G-TEST');
  assert.equal(page.clicks.length, 1);
  assert.equal(page.clicks[0].capture, true);
  page.click(bydfi);
  assert.equal(JSON.stringify(page.events()), JSON.stringify([
    ['event', 'affiliate_click', { merchant: 'bydfi', destination_host: 'www.bydfi.com', placement: 'footer', page_path: '/guides/' }],
  ]));
});
test('other clicks, or a build without a GA4 id, send nothing', () => {
  const page = load('G-TEST');
  page.click(null);
  assert.equal(page.events().length, 0);
  const noGa = load('');
  noGa.click(bydfi);
  assert.equal(noGa.events().length, 0);
});
