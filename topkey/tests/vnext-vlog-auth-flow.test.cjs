'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const adapter=fs.readFileSync(path.join(root,'vnext-vlog-auth.js'),'utf8');
test('VNext uses VLog-style Firebase identity sign-in, not legacy platform submit guard',()=>{
 assert.match(html,/vnext-vlog-auth\.js\?v=vlog-auth-20261213/);
 assert.doesNotMatch(html,/h108-auth-guard\.js/);
 assert.doesNotMatch(html,/TopkeyPlatform\.startSport\(/);
 assert.match(adapter,/TopkeyFirebaseIdentity/);
 assert.match(adapter,/signIn\(auth,email,password\)/);
 assert.match(adapter,/onAuthStateChanged in the shared auth service/);
});
test('VNext preserves existing sport-specific profile and role validation',()=>{
 assert.match(html,/topkey-shared-auth\.js/);
 assert.match(html,/topkey-firebase-identity\.js/);
 assert.match(adapter,/T\.SPORT/);
 assert.match(adapter,/T\.FIREBASE_CONFIG/);
 assert.match(adapter,/AUTH_ROOT\/users/);
 assert.match(adapter,/topkey-vlog-auth-ready/);
});
