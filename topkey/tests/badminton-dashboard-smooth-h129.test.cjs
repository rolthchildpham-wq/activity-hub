const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('topkey/sports/badminton/index.html','utf8');
assert.ok(html.includes("new URL('../vnext/index.html', location.href)"),'badminton production entry must hand off to shared VNext');
assert.ok(html.includes("query.set('sport', 'badminton')"),'badminton identity must be retained');
assert.ok(html.includes("location.replace(target.href)"),'handoff must navigate to shared production runtime');
console.log('H129 migration contract: badminton production entry delegates to shared VNext runtime.');
