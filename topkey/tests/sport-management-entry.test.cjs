'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const hub=fs.readFileSync(path.join(root,'index.html'),'utf8');
const launcher=fs.readFileSync(path.join(root,'sport-management-launch.js'),'utf8');
const styles=fs.readFileSync(path.join(root,'sport-management-launch.css'),'utf8');

// H200/H203 Hub cleanup intentionally removed the duplicate management panel.
// The module source remains archived for reference but must not be wired into the production Hub.
assert.doesNotMatch(hub,/id="sport-management"/);
assert.doesNotMatch(hub,/sport-management-launch\.(?:js|css)/);
assert.match(hub,/id="system-admin-launch"/);
assert.match(hub,/id="password-change-launch"/);
assert.match(launcher,/const SPORTS=/);
assert.match(styles,/@media\(max-width:680px\)/);
console.log('PASS: retired duplicate sport-management panel stays out of the production Hub; native per-sport routes and system admin remain.');
