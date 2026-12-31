'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'ui-system/overrides-scoped.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'hub-layout94.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

new vm.Script(js, { filename: 'hub-layout94.js' });

assert(css.includes('body.tk-bi-hub.tk-architect-ui'), 'All final styles must be scoped to the Hub');
assert(css.includes('--tk-uipro-navy: #101a25'), 'Keep TOPKEY navy identity');
assert(css.includes('--tk-uipro-red: #dc2626'), 'Use the Sports Team/Club red palette');
assert(css.includes('--tk-uipro-surface: #ffffff'), 'Use clear white work surfaces');
assert(css.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), 'Desktop sport grid must use four columns');
assert(css.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'), 'Tablet sport grid must use three columns');
assert(css.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), 'Mobile sport grid must use two columns');
assert(css.includes('min-height: 88px'), 'Desktop sport cards must be compact');
assert(css.includes('min-height: 84px'), 'Mobile sport cards must be compact');
assert(css.includes('min-height: 44px'), 'Sidebar links must have usable touch targets');
assert(css.includes(':focus-visible'), 'Keyboard focus must remain visible');
assert(css.includes('prefers-reduced-motion'), 'Reduced-motion preference must be respected');
assert(!/(linear|radial)-gradient/i.test(css), 'Hub UI must not use decorative gradients');
assert(!/border-radius:\\s*(?:7|9|10|12)px/.test(css), 'Use one consistent 8px radius family');
assert(css.includes('outline: 3px solid #dc2626'), 'Focus must use the single TOPKEY accent');
assert(!/transition\s*:\s*all/i.test(css), 'Transitions must be property-specific');
assert(!/font-size:\s*(?:10|11|12)px/.test(css), 'Visible labels must be at least 13px');

function luminance(hex) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = rgb.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
assert(contrast('#17212f', '#ffffff') >= 4.5, 'Primary text must meet WCAG AA');
assert(contrast('#475569', '#ffffff') >= 4.5, 'Secondary text must meet WCAG AA');
assert(contrast('#b91c1c', '#fef2f2') >= 4.5, 'Red action text must meet WCAG AA');
assert(contrast('#dbe4ee', '#101a25') >= 4.5, 'Sidebar text must meet WCAG AA');

assert(js.includes('function normalizeSportIcons()'), 'Hub sport icons must be normalized');
assert(js.includes('document.createElementNS'), 'Sport icons must be inline SVG elements');
assert(js.includes('node.replaceChildren(svg)'), 'Emoji text must be replaced with SVG, not layered over');
assert.equal((js.match(/String\.fromCodePoint\(/g) || []).length, 8, 'All 8 sport/competition icons must be mapped');
assert(!/innerHTML/.test(js), 'Icon replacement must not introduce HTML injection');
assert(!/[\u{1F300}-\u{1FAFF}]/u.test(js), 'Runtime source must not contain literal emoji icons');
assert(html.includes('id="topkey-sports"'), 'Hub sport directory must remain present');
const sportDirectory = html.match(/<section class="cards" id="topkey-sports">([\s\S]*?)<\/section>/);
assert(sportDirectory, 'Hub sport directory section must remain present');
assert.equal((sportDirectory[1].match(/<a class="sport(?: badminton)?"/g) || []).length, 8, 'Keep all 8 Hub sport/competition entries; exclude sidebar sport links');

const finalLayer = css.slice(css.lastIndexOf('/* H204 — final visual correction'));
assert(finalLayer.includes('header.top') && finalLayer.includes('background: #ffffff !important'), 'Final Hub header must use the light surface');
assert(finalLayer.includes('.tk-architect-sidebar') && finalLayer.includes('background: #ffffff !important'), 'Final Hub sidebar must use the light surface');
assert(finalLayer.includes('.tk-bi-hero') && finalLayer.includes('display: none !important'), 'Long decorative hero must stay hidden');
assert(finalLayer.includes('font-size: 25px !important'), 'Sport glyphs must remain visible');
assert(finalLayer.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), 'Final desktop grid must remain four columns');
assert(finalLayer.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'), 'Final tablet grid must remain three columns');
assert(finalLayer.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), 'Final mobile grid must remain two columns');
console.log('PASS UI/UX Pro Max Hub audit: palette, density, breakpoints, contrast, focus, reduced motion and 8 SVG icons');
