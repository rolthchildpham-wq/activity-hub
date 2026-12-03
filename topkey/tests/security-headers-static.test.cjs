'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'..','edgeone.json'),'utf8'));
const required={
 'strict-transport-security':'max-age=31536000',
 'x-content-type-options':'nosniff',
 'x-frame-options':'SAMEORIGIN',
 'referrer-policy':'strict-origin-when-cross-origin',
 'permissions-policy':'camera=(self), microphone=(self), geolocation=()'
};
const routes=['/','/index.html','/sports/badminton/index.html','/sports/vnext/index.html',
 '/sports/diy-vlog/index.html','/system-admin.html','/change-password.html','/privacy.html','/terms.html'];
for(const route of routes){
 const rule=cfg.headers.find(x=>x.source===route);
 assert.ok(rule, 'missing EdgeOne header rule for '+route);
 const actual=new Map((rule.headers||[]).map(h=>[h.key.toLowerCase(),h.value]));
 for(const [key,value] of Object.entries(required)) assert.equal(actual.get(key),value,route+' missing '+key);
}
console.log('PASS EdgeOne security headers: '+routes.length+' primary routes');
