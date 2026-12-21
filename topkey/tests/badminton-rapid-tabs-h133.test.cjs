const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('topkey/sports/badminton/index.html','utf8');
assert.ok(html.includes("new URL('../vnext/index.html', location.href)"),'badminton must use shared VNext runtime');
assert.ok(html.includes("query.set('sport', 'badminton')"),'badminton tab identity must be preserved');
assert.ok(html.includes('location.replace(target.href)'),'production handoff must not leave an inactive legacy shell');
console.log('H133 migration contract: badminton delegates tab rendering to shared VNext runtime.');
