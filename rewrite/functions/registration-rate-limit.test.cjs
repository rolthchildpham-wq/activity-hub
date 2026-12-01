'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {WINDOW_MS,MAX_ATTEMPTS,rateLimitKey,applyRateLimit}=require('./registration-rate-limit.cjs');
test('hashes client IP without retaining raw address',()=>{
 const a=rateLimitKey('203.0.113.8'),b=rateLimitKey('203.0.113.8');
 assert.equal(a,b);assert.match(a,/^[a-f0-9]{40}$/);assert.notEqual(a,'203.0.113.8');
 assert.throws(()=>rateLimitKey(''),/CLIENT_IP_UNAVAILABLE/);
});
test('allows five submissions per ten-minute window and blocks the sixth',()=>{
 const now=1_800_000_000_000;let state=null;
 for(let i=0;i<MAX_ATTEMPTS;i++){state=applyRateLimit(state,now);assert.equal(state.count,i+1);}
 assert.equal(applyRateLimit(state,now),null);
});
test('resets counter at the next fixed window',()=>{
 const now=1_800_000_000_000,first=applyRateLimit(null,now);
 const next=applyRateLimit(first,now+WINDOW_MS);
 assert.equal(next.count,1);assert.equal(next.windowStart,Math.floor((now+WINDOW_MS)/WINDOW_MS)*WINDOW_MS);
});
