'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..','sports','vnext');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const adapter=fs.readFileSync(path.join(root,'vnext-vlog-auth.js'),'utf8');
const sharedAuth=fs.readFileSync(path.join(root,'..','..','topkey-shared-auth.js'),'utf8');
test('VNext uses the shared VLog AuthService and not the legacy platform submit guard',()=>{
 assert.match(html,/vnext-vlog-auth\.js\?v=vlog-auth-20261213/);
 assert.doesNotMatch(html,/h108-auth-guard\.js/);
 assert.doesNotMatch(html,/TopkeyPlatform\.startSport\(/);
 assert.doesNotMatch(html,/production-loader\.js|runtime-contract\.js/);
 assert.match(adapter,/T\.Auth\?\.init/);
 assert.match(adapter,/await T\.Auth\.login\(email,password\)/);
 assert.ok(adapter.includes('W.TopkeyPlatform.state.loginBound=true'),'MCP-visible login readiness must only be set after the shared form handler is bound');
 assert.match(sharedAuth,/auth\.onAuthStateChanged\(/);
});
test('VNext retains shared Firebase identity, sport configuration and permission service',()=>{
 assert.match(html,/topkey-shared-auth\.js/);
 assert.match(html,/topkey-firebase-identity\.js/);
 assert.match(adapter,/T\.SPORT/);
 assert.match(adapter,/T\.FIREBASE_CONFIG/);
 assert.match(adapter,/__platformShell:true/);
 assert.match(adapter,/T\.Data/);
 assert.match(adapter,/topkey:vlog-auth-ready/);
});
