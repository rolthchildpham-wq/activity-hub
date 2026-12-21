const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('topkey/sports/vnext/index.html','utf8');
const start=html.indexOf('<script id="tk88-public-preboot">');
assert.notEqual(start,-1,'VNext preboot must exist');
const bodyStart=html.indexOf('>',start)+1;
const bodyEnd=html.indexOf('</script>',bodyStart);
assert.ok(bodyEnd>bodyStart,'VNext preboot script must close');
const preboot=html.slice(bodyStart,bodyEnd);
assert.ok(match,'VNext preboot must exist');
function boot(search,hash=''){
 const classes=[];
 const context={location:{search,hash},window:{},document:{documentElement:{classList:{add:value=>classes.push(value)}}},URLSearchParams};
 vm.runInNewContext(preboot,context);
 return {guest:context.window.__TOPKEY_GUEST_MODE,classes};
}
assert.equal(boot('?sport=football&entry=hub&hubTicket=valid').guest,false,'normal Hub entry must require account authentication');
assert.equal(boot('?sport=football&guest=1').guest,false,'guest mode must not be enabled by a bare query flag');
assert.equal(boot('?sport=football&guest=1&testlab=1').guest,true,'explicit Test Lab guest mode remains available');
assert.equal(boot('?sport=football&secure=1').guest,false,'secure production mode remains authenticated');
assert.equal(boot('?sport=football','#spectator').guest,false,'public spectator route must not enter guest admin shell');
console.log('VNext production auth entry regression: normal Hub route is authenticated; guest requires explicit Test Lab flags.');
