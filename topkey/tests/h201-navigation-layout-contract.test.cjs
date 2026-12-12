'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
const navigation = fs.readFileSync(path.join(root, 'navigation-h146.css'), 'utf8');
const dashboard = fs.readFileSync(path.join(root, 'sport-dashboard-h201.css'), 'utf8');

const navigationLink = html.indexOf('navigation-h146.css');
const dashboardLink = html.indexOf('sport-dashboard-h201.css');
assert.ok(navigationLink >= 0 && dashboardLink > navigationLink,
  'H201 layout owner must load after H146 navigation styles');

const desktop = dashboard.match(/@media\s*\(min-width:\s*1050px\)\s*\{([\s\S]*?)\n\}/);
assert.ok(desktop, 'desktop layout override is required');
assert.match(desktop[1], /\.topbar>\.nav\s*\{[\s\S]*?position:\s*sticky!important/);
assert.match(desktop[1], /left:\s*auto!important/);
assert.match(desktop[1], /transform:\s*none!important/);
assert.match(desktop[1], /height:\s*calc\(100dvh\s*-\s*70px\)!important/);
assert.match(desktop[1], /\.shell\s*\{[\s\S]*?margin-left:\s*0!important/);

const tablet = dashboard.match(/@media\s*\(min-width:\s*701px\)\s*and\s*\(max-width:\s*1049px\)\s*\{([\s\S]*?)\n\}/);
assert.ok(tablet, 'tablet layout override is required');
assert.match(tablet[1], /\.topbar>\.nav\s*\{[\s\S]*?position:\s*relative!important/);
assert.match(tablet[1], /width:\s*100%!important/);
assert.match(tablet[1], /overflow-x:\s*auto!important/);
assert.match(tablet[1], /transform:\s*none!important/);
assert.match(tablet[1], /\.shell\s*\{[\s\S]*?margin-left:\s*0!important/);

// H146 remains the owner of the small-screen drawer and its toggle behavior.
assert.match(navigation, /@media\(max-width:700px\)/);
assert.match(dashboard, /H204 — resolve the H146 fixed-rail \/ H201 grid collision/);
console.log('PASS: VNext desktop rail, tablet horizontal navigation, and H146 mobile drawer have non-conflicting layout ownership.');
