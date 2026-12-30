import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const serverPath = process.env.CHROME_DEVTOOLS_MCP_SERVER;
const baseUrl = process.env.TOPKEY_BASE_URL || 'https://topkey-activity-management.web.app/';
const outDir = process.env.CHROME_MCP_ARTIFACT_DIR || 'artifacts/chrome-devtools-mcp';
if (!serverPath) throw new Error('CHROME_DEVTOOLS_MCP_SERVER is required');
await mkdir(outDir, { recursive: true });

const server = spawn(process.execPath, [serverPath, '--headless', '--no-usage-statistics', '--no-performance-crux', '--experimentalVision=true'], {
  env: { ...process.env, CI: '1', CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1' },
  stdio: ['pipe', 'pipe', 'pipe']
});
let stderr = '';
server.stderr.setEncoding('utf8');
server.stderr.on('data', chunk => { stderr += chunk; });
const pending = new Map();
let idCounter = 1;
createInterface({ input: server.stdout }).on('line', line => {
  let msg;
  try { msg = JSON.parse(line); } catch { stderr += '\n[stdout] ' + line; return; }
  if (msg.id !== undefined && pending.has(msg.id)) {
    const p = pending.get(msg.id);
    pending.delete(msg.id);
    clearTimeout(p.timer);
    msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
  }
});
function rpc(method, params = {}, timeout = 60000) {
  const id = idCounter++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('MCP timeout: ' + method)); }, timeout);
    pending.set(id, { resolve, reject, timer });
    server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}
function notify(method, params = {}) { server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n'); }
async function call(name, args = {}, timeout = 60000) {
  const r = await rpc('tools/call', { name, arguments: args }, timeout);
  if (r?.isError) throw new Error(name + ': ' + JSON.stringify(r));
  return r;
}
function raw(r) { return (r?.content || []).filter(x => x.type === 'text').map(x => x.text).join('\n'); }
function value(r) { const t = raw(r); try { return JSON.parse(t); } catch { return t; } }
function pageId(r) {
  const s = JSON.stringify(r);
  const m = s.match(/"pageId"\s*:\s*(\d+)/) || s.match(/pageId[=: ]+(\d+)/i) || s.match(/"id"\s*:\s*(\d+)/);
  return m ? Number(m[1]) : null;
}
const evaluate = (page, fn, timeout) => call('evaluate_script', { pageId: page, function: fn, waitForStableDom: false }, timeout);
async function shot(page, name) {
  const filePath = path.resolve(outDir, name);
  await call('take_screenshot', { pageId: page, filePath });
  await access(filePath);
  return filePath;
}
const report = { startedAt: new Date().toISOString(), baseUrl, pages: [], cardClicks: [], tabClicks: [], screenshots: [], console: '', network: '' };

try {
  const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'topkey-ci-mcp-client', version: '1.0.0' } });
  report.server = init.serverInfo || {};
  notify('notifications/initialized');
  const list = await rpc('tools/list');
  const names = (list.tools || []).map(x => x.name);
  const required = ['new_page', 'navigate_page', 'resize_page', 'evaluate_script', 'take_snapshot', 'take_screenshot', 'list_console_messages', 'list_network_requests', 'click_at'];
  const missing = required.filter(x => !names.includes(x));
  if (missing.length) throw new Error('Missing MCP tools: ' + missing.join(', '));
  report.server.tools = names;

  const opened = await call('new_page', { url: baseUrl, timeout: 60000 });
  let page = pageId(opened);
  if (page === null) page = pageId(await call('list_pages'));
  if (page === null) page = 1;
  report.server.pageId = page;
  await new Promise(r => setTimeout(r, 2500));

  await call('resize_page', { pageId: page, width: 1440, height: 1000 });
  const hub = await evaluate(page, "() => ({title:document.title,url:location.href,readyState:document.readyState,viewport:{width:innerWidth,height:innerHeight},bodyText:(document.body?.innerText||'').slice(0,4000),cards:Array.from(document.querySelectorAll('a.sport,a[href*=\"/sports/\"],a[href*=\"sport=\"]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.href.startsWith(location.origin)}).map(e=>{const r=e.getBoundingClientRect();return {label:(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,80),href:e.href,x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}}).slice(0,16)})");
  const hubInfo = value(hub);
  report.pages.push({ name: 'hub-desktop', result: hubInfo });
  await call('take_snapshot', { pageId: page });
  report.screenshots.push(await shot(page, 'hub-desktop.png'));

  for (let i = 0; i < (hubInfo.cards || []).length; i++) {
    const pos = value(await evaluate(page, "()=>{const a=Array.from(document.querySelectorAll('a.sport,a[href*=\"/sports/\"],a[href*=\"sport=\"]')).filter(e=>e.href.startsWith(location.origin));const e=a[" + i + "];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),href:e.href,label:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,80)}}"));
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
    try {
      await call('click_at', { pageId: page, x: pos.x, y: pos.y, button: 'left' }, 45000);
      await new Promise(r => setTimeout(r, 1600));
      const landed = value(await evaluate(page, "()=>({url:location.href,title:document.title,readyState:document.readyState,text:(document.body?.innerText||'').slice(0,900)})", 45000));
      report.cardClicks.push({ label: pos.label, href: pos.href, landed });
      await call('navigate_page', { pageId: page, type: 'back', timeout: 45000 }, 50000);
      await new Promise(r => setTimeout(r, 700));
    } catch (e) {
      report.cardClicks.push({ label: pos.label, href: pos.href, error: String(e) });
      try { await call('navigate_page', { pageId: page, url: baseUrl, timeout: 45000 }, 50000); } catch {}
    }
  }

  await call('resize_page', { pageId: page, width: 390, height: 844 });
  report.pages.push({ name: 'hub-mobile', result: value(await evaluate(page, "()=>({title:document.title,url:location.href,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,text:(document.body?.innerText||'').slice(0,2800)})")) });
  report.screenshots.push(await shot(page, 'hub-mobile.png'));

  const vnextUrl = new URL('sports/vnext/index.html?sport=badminton', baseUrl).href;
  await call('navigate_page', { pageId: page, url: vnextUrl, timeout: 60000 }, 65000);
  await new Promise(r => setTimeout(r, 2500));
  await call('resize_page', { pageId: page, width: 1440, height: 1000 });
  report.pages.push({ name: 'vnext-desktop', result: value(await evaluate(page, "()=>({title:document.title,url:location.href,readyState:document.readyState,text:(document.body?.innerText||'').slice(0,3500),tabs:Array.from(document.querySelectorAll('[role=\"tab\"],[data-tab],.tab-button,nav a')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,30)})")) });
  await call('take_snapshot', { pageId: page });
  report.screenshots.push(await shot(page, 'vnext-desktop.png'));

  report.tabClicks = value(await evaluate(page, "async()=>{const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};const tabs=Array.from(document.querySelectorAll('[role=\"tab\"],[data-tab],.tab-button')).filter(visible).slice(0,30);const out=[];for(const e of tabs){const label=(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,80);try{e.click();await new Promise(r=>setTimeout(r,250));out.push({label,selected:e.getAttribute('aria-selected'),active:e.classList.contains('active')||e.classList.contains('selected')})}catch(err){out.push({label,error:String(err)})}}return out}", 60000));
  await call('resize_page', { pageId: page, width: 390, height: 844 });
  report.pages.push({ name: 'vnext-mobile', result: value(await evaluate(page, "()=>({title:document.title,url:location.href,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,text:(document.body?.innerText||'').slice(0,2600)})")) });
  report.screenshots.push(await shot(page, 'vnext-mobile.png'));

  report.console = raw(await call('list_console_messages', { pageId: page }));
  report.network = raw(await call('list_network_requests', { pageId: page }));
  report.result = 'PASS';
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  await writeFile(path.join(outDir, 'mcp-server-stderr.log'), stderr);
  console.log(JSON.stringify({ result: report.result, pages: report.pages.map(x=>x.name), cardClicks: report.cardClicks.length, tabClicks: report.tabClicks.length, screenshots: report.screenshots }, null, 2));
} catch (error) {
  report.result = 'FAIL';
  report.error = String(error);
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  await writeFile(path.join(outDir, 'mcp-server-stderr.log'), stderr);
  throw error;
} finally {
  try { server.stdin.end(); } catch {}
  server.kill('SIGTERM');
  setTimeout(() => server.kill('SIGKILL'), 3000).unref();
}
