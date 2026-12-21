const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('topkey/sports/badminton/index.html','utf8');
assert.ok(html.includes("new URL('../vnext/index.html', location.href)"),'badminton reports must run inside shared VNext runtime');
assert.ok(html.includes("query.set('sport', 'badminton')"),'report routes must retain badminton identity');
assert.ok(html.includes('location.replace(target.href)'),'legacy report page must not be used as production entry');
console.log('H135 migration contract: badminton reporting uses the shared VNext production runtime.');
