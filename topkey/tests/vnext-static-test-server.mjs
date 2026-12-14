#!/usr/bin/env node
/**
 * Static TOPKEY browser-test origin.
 * The only mocked route is the optional display-translation proxy; it returns
 * source strings unchanged so the app exercises its documented no-provider fallback.
 * No Firebase/Auth/profile/session API is mocked.
 */
import http from 'node:http';
import {createReadStream, readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.PORT||4173);
const mime={
 '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
 '.webmanifest':'application/manifest+json','.svg':'image/svg+xml',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
 '.woff2':'font/woff2','.ico':'image/x-icon'
};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url||'/',`http://127.0.0.1:${port}`);
 if(req.method==='POST'&&url.pathname==='/api/topkey-translate'){
  let body='';
  req.on('data',chunk=>{body+=chunk;if(body.length>128*1024)req.destroy()});
  req.on('end',()=>{
   try{
    const input=JSON.parse(body||'{}');
    if(!['vi','en','zh'].includes(input.target)||!Array.isArray(input.segments)||input.segments.length>16)
      throw new Error('invalid translation test payload');
    res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
    res.end(JSON.stringify({ok:true,translations:input.segments.map(value=>String(value??''))}));
   }catch{
    res.writeHead(400,{'content-type':'application/json'});res.end(JSON.stringify({ok:false,error:'invalid test payload'}));
   }
  });
  return;
 }
 if(url.pathname==='/favicon.ico'&&(req.method==='GET'||req.method==='HEAD')){res.writeHead(204,{'cache-control':'no-store'});res.end();return}
 if(req.method!=='GET'&&req.method!=='HEAD'){
  res.writeHead(405,{'allow':'GET, HEAD'});res.end('method not allowed');return;
 }
 let pathname;
 try{pathname=decodeURIComponent(url.pathname)}catch{res.writeHead(400);res.end('bad path');return}
 const qaProfile=url.searchParams.get('__qa_profile')|| (url.searchParams.get('__qa_minimal')==='1'?'minimal':'');
 if(qaProfile&&url.pathname==='/sports/vnext/index.html'){
  // Diagnostic-only script isolation. Production responses are never transformed.
  const profiles={
   minimal:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/config\.js(?:\?|$)/,
   sport:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/(?:config|testlab-preboot122-hotfix|webrtc-client-h154|sport-identities-h132)\.js(?:\?|$)|\/runtime-lifecycle\.js/,
   schedule:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/(?:config|schedule-date-h134|schedule-delete-h138|roster-csv-recovery|volleyball-roster-registration-audit)\.js(?:\?|$)|\/schedule-format-h139\.js/,
   live:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/(?:config|live-state-h143|webrtc-client-h154|commentary-pronunciation-h152|smart-commentary-h153|live-publisher-h154|live-studio-h144|live-two-scroll-h155|fullscreen-referee-h156|youtube-live-h157|commentary-audio-h160|score-audio-auto-h162|twitch-mobile-live-h161)\.js(?:\?|$)/,
    runtime:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/config\.js(?:\?|$)|\/vendor\/qrcode\.min\.js/,
    i18n:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/config\.js(?:\?|$)|\/topkey-dynamic-i18n\.js/,
    navigation:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/config\.js(?:\?|$)|\/navigation-h146\.js/,
    dashboard:/\/(?:release-runtime|topkey-platform-core|topkey-hub-guard-core|topkey-firebase-identity|topkey-shared-auth|runtime-contract|production-loader|vnext-vlog-auth)\.js|hub-entry-guard\.js|firebase-(?:app|auth|database)-compat\.js|\/src\/config\.js(?:\?|$)|\/sport-dashboard-h201\.js|\/src\/dashboard-truth-h202\.js/,
   all:/\.js(?:\?|$)/
  };
  const keepSrc=profiles[qaProfile];
  if(!keepSrc){res.writeHead(400,{'content-type':'text/plain'});res.end('unknown QA profile');return}
  const chunks=[];
  createReadStream(path.resolve(root,'.'+url.pathname)).on('data',chunk=>chunks.push(chunk)).on('end',()=>{
   let html=Buffer.concat(chunks).toString('utf8');
   html=html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,(tag,attrs,body)=>{
    const src=attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    if(src)return keepSrc.test(src)?tag:'';
    return /tk88-public-preboot|tk132-sport-prepaint/.test(attrs)||/TopkeyPlatform\.startSport/.test(body)?tag:'';
   });
   const body=Buffer.from(html);
   res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-length':body.length,'cache-control':'no-store','x-topkey-qa-profile':qaProfile});
   res.end(body);
  }).on('error',()=>{res.writeHead(500);res.end('diagnostic transform failed')});
  return;
 }
 if(pathname==='/')pathname='/index.html';
 const file=path.resolve(root,'.'+pathname);
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end('forbidden');return}
 let stat;
 try{stat=statSync(file);if(!stat.isFile())throw new Error('not file')}catch{res.writeHead(404);res.end('not found');return}
 if(req.method==='HEAD'){
  res.writeHead(200,{'content-type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','content-length':stat.size,'cache-control':'no-store'});res.end();return;
 }
 // QA-only trace: identify the exact H97 concatenated module that blocks the
 // Chromium renderer. Production files are served byte-for-byte unchanged.
 if(pathname.endsWith('/sports/vnext/index.html')){
  let source=readFileSync(file,'utf8');
  source=source.replace('vnext-vlog-auth.js?v=vlog-auth-20261213','vnext-vlog-auth.js?v=vlog-auth-20261213&__qa_trace_h97=1');
  const body=Buffer.from(source);
  res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-length':body.length,'cache-control':'no-store','x-topkey-qa-transform':'h97-trace-query'});res.end(body);return;
 }
 if(pathname.endsWith('/sports/vnext/vnext-vlog-auth.js')&&url.searchParams.get('__qa_trace_h97')==='1'){
  let source=readFileSync(file,'utf8');
  source=source.replace('h97-vnext.bundle.js?v=vlog-auth-20261213','h97-vnext.bundle.js?v=vlog-auth-20261213&__qa_trace_h97=1');
  const body=Buffer.from(source);
  res.writeHead(200,{'content-type':'text/javascript; charset=utf-8','content-length':body.length,'cache-control':'no-store','x-topkey-qa-transform':'vnext-h97-trace-loader'});res.end(body);return;
 }
 if(pathname.endsWith('/sports/vnext/h97-vnext.bundle.js')&&url.searchParams.get('__qa_trace_h97')==='1'){
  const source=readFileSync(file,'utf8').replace(/\/\* H97 module ([^*]+) \*\//g,(_match,name)=>'/* H97 module '+name+' */\nconsole.info("[H97-TRACE] START '+name.replace(/[^a-zA-Z0-9_./-]/g,'_')+'");');
  const body=Buffer.from(source);
  res.writeHead(200,{'content-type':'text/javascript; charset=utf-8','content-length':body.length,'cache-control':'no-store','x-topkey-qa-transform':'h97-module-start-trace'});res.end(body);return;
 }
 res.writeHead(200,{'content-type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','content-length':stat.size,'cache-control':'no-store'});
 createReadStream(file).pipe(res);
});
server.listen(port,'127.0.0.1',()=>process.stdout.write(`TOPKEY test origin listening on 127.0.0.1:${port}\n`));
