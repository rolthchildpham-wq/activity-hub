'use strict';
const crypto=require('node:crypto');
const WINDOW_MS=10*60*1000;
const MAX_ATTEMPTS=5;
function rateLimitKey(ip){
 const normalized=typeof ip==='string'?ip.trim():'';
 if(!normalized)throw new Error('CLIENT_IP_UNAVAILABLE');
 return crypto.createHash('sha256').update(normalized).digest('hex').slice(0,40);
}
function applyRateLimit(current,now=Date.now(),maxAttempts=MAX_ATTEMPTS){
 const windowStart=Math.floor(now/WINDOW_MS)*WINDOW_MS;
 const previous=current&&current.windowStart===windowStart?current:{windowStart,count:0};
 if(previous.count>=maxAttempts)return null;
 return {windowStart,count:previous.count+1,expiresAt:windowStart+WINDOW_MS};
}
module.exports={WINDOW_MS,MAX_ATTEMPTS,rateLimitKey,applyRateLimit};
