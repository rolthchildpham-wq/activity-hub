'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'sports/vnext/vnext.bundle.css'), 'utf8');
const navigation = fs.readFileSync(path.join(root, 'navigation-h146.css'), 'utf8');
const dashboard = fs.readFileSync(path.join(root, 'sport-dashboard-h201.css'), 'utf8');

const h204Start = dashboard.indexOf('/* H204 — resolve the H146 fixed-rail / H201 grid collision.');
assert.ok(h204Start >= 0, 'H204 responsive layout owner is missing');
const h204 = dashboard.slice(h204Start);

function mediaBody(source, marker) {
  const start = source.indexOf(marker);
  assert.ok(start >= 0, 'missing responsive rule: ' + marker);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') depth -= 1;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error('unclosed media block: ' + marker);
}

const stylesheetLinks = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
assert.ok(stylesheetLinks.length >= 1, 'VNext must load its production stylesheet and may layer a versioned UI theme overlay');
assert.ok(stylesheetLinks.some(match => /vnext\.bundle\.css/.test(match[0])), 'VNext must retain its feature stylesheet bundle alongside any Clean UI overlay');
const navigationModule = bundle.indexOf('/* Source: topkey/navigation-h146.css */');
const dashboardModule = bundle.indexOf('/* Source: topkey/sport-dashboard-h201.css */');
assert.ok(navigationModule >= 0 && dashboardModule > navigationModule,
  'H201 layout owner must remain after H146 navigation styles inside the consolidated bundle');

const desktop = mediaBody(h204, '@media(min-width:1050px)');
assert.match(desktop, /\.topbar>\.nav\s*\{[\s\S]*?position:\s*sticky!important/);
assert.match(desktop, /left:\s*auto!important/);
assert.match(desktop, /transform:\s*none!important/);
assert.match(desktop, /height:\s*calc\(100dvh\s*-\s*70px\)!important/);
assert.match(desktop, /\.shell\s*\{[\s\S]*?margin-left:\s*0!important/);
assert.match(dashboard, /body\.tk146-nav-collapsed #app-shell:not\(\.hidden\)\{[\s\S]*?grid-template-columns:88px minmax\(0,1fr\)!important/);
assert.match(dashboard, /body\.tk146-nav-collapsed #app-shell:not\(\.hidden\)>\.shell\{margin-left:0!important\}/);

const tablet = mediaBody(h204, '@media(min-width:701px) and (max-width:1049px)');
assert.match(tablet, /\.topbar>\.nav\s*\{[\s\S]*?position:\s*relative!important/);
assert.match(tablet, /width:\s*100%!important/);
assert.match(tablet, /overflow-x:\s*auto!important/);
assert.match(tablet, /transform:\s*none!important/);
assert.match(tablet, /\.shell\s*\{[\s\S]*?margin-left:\s*0!important/);
assert.match(dashboard, /body\.tk146-nav-collapsed #app-shell:not\(\.hidden\)>\.topbar>\.nav\{[\s\S]*?width:100%!important/);

const mobile = mediaBody(h204, '@media(max-width:700px)');
assert.match(mobile, /#app-shell:not\(\.hidden\)\{display:block!important/);
assert.match(mobile, /\.shell\s*\{[\s\S]*?margin-left:0!important/);

// H146 remains the owner of the small-screen drawer and its toggle behavior.
assert.match(navigation, /@media\(max-width:700px\)/);
assert.match(dashboard, /H204 — resolve the H146 fixed-rail \/ H201 grid collision/);
console.log('PASS: VNext desktop rail, tablet horizontal navigation, and H146 mobile drawer have non-conflicting layout ownership.');
