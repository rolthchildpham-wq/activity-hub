import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile, access, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const serverPath = process.env.CHROME_DEVTOOLS_MCP_SERVER;
const nodeModules = process.env.CHROME_DEVTOOLS_MCP_NODE_MODULES;
const baseUrl = process.env.TOPKEY_BASE_URL || 'https://topkey-activity-management.web.app/';
const outDir = process.env.CHROME_MCP_ARTIFACT_DIR || 'artifacts/chrome-devtools-mcp';
if (!serverPath || !nodeModules) throw new Error('MCP server and node_modules paths are required');
await mkdir(outDir, { recursive: true });

const requireFromMcp = createRequire(path.join(nodeModules, '..', 'package.json'));
const { Client } = await import(pathToFileURL(requireFromMcp.resolve('@modelcontextprotocol/client')).href);
const { StdioClientTransport } = await import(pathToFileURL(requireFromMcp.resolve('@modelcontextprotocol/client/stdio')).href);
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverPath, '--headless', '--no-usage-statistics', '--no-performance-crux', '--experimentalVision=true'],
  env: { ...process.env, CI: '1', CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1' },
  cwd: process.env.CHROME_DEVTOOLS_MCP_WORKDIR
});
const client = new Client({ name: 'topkey-activity-hub-ci', version: '1.0.0' });
const report = { startedAt: new Date().toISOString(), baseUrl, pages: [], cardClicks: [], tabClicks: [], screenshots: [], console: '', network: '' };

function textOf(result) {
  return (result?.content || []).filter(x => x.type === 'text').map(x => x.text).join('\n');
}
function value(result) {
  if (result?.structuredContent !== undefined) return result.structuredContent;
  const raw = textOf(result);
  try { return JSON.parse(raw); } catch { return raw; }
}
async function call(name, args = {}, timeout = 60000) {
  const result = await client.callTool({ name, arguments: args }, { timeout });
  if (result?.isError) throw new Error('MCP tool ' + name + ' failed: ' + textOf(result));
  return result;
}
async function evaluate(pageId, fn, timeout = 60000) {
  return call('evaluate_script', { pageId, function: fn, waitForStableDom: false }, timeout);
}
async function screenshot(pageId, name) {
  const tempDir = path.join(tmpdir(), 'topkey-chrome-mcp');
  await mkdir(tempDir, { recursive: true });
  const tempPath = path.join(tempDir, name);
  const artifactPath = path.resolve(outDir, name);
  await call('take_screenshot', { pageId, filePath: tempPath });
  await access(tempPath);
  await copyFile(tempPath, artifactPath);
  return artifactPath;
}

try {
  await client.connect(transport);
  report.server = client.getServerVersion?.() || {};
  const { tools = [] } = await client.listTools();
  const names = tools.map(x => x.name);
  const required = ['new_page', 'navigate_page', 'resize_page', 'evaluate_script', 'take_snapshot', 'take_screenshot', 'list_console_messages', 'list_network_requests', 'click_at'];
  const missing = required.filter(x => !names.includes(x));
  if (missing.length) throw new Error('Missing MCP tools: ' + missing.join(', '));
  report.server.tools = names;

  const opened = value(await call('new_page', { url: baseUrl, timeout: 60000 }));
  let pageId = opened?.pageId ?? opened?.id ?? null;
  if (pageId === null) {
    const pages = value(await call('list_pages'));
    const first = Array.isArray(pages) ? pages[0] : pages?.pages?.[0];
    pageId = first?.pageId ?? first?.id ?? 1;
  }
  report.server.pageId = pageId;
  const probeFn = "() => ({title:document.title,url:location.href,readyState:document.readyState,bodyText:(document.body?.innerText||'').slice(0,3500),bodyTextContent:(document.body?.textContent||'').slice(0,3500),bodyHTML:(document.body?.innerHTML||'').slice(0,5000),bodyChildren:document.body?.children?.length||0,scripts:Array.from(document.scripts).map(s=>({src:s.src,type:s.type,async:s.async,defer:s.defer})),styles:Array.from(document.styleSheets).map(s=>s.href).filter(Boolean),visibleNodes:Array.from(document.querySelectorAll('h1,h2,h3,a,button,[role=button]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).slice(0,35).map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,90))})";
  let rootProbe = value(await evaluate(pageId, probeFn));
  report.pages.push({ name: 'hub-root-probe', result: rootProbe });
  report.screenshots.push(await screenshot(pageId, 'hub-root-probe.png'));
  if (!rootProbe?.bodyText?.trim() && !rootProbe?.bodyTextContent?.trim()) {
    const hubHashUrl = new URL('#topkey-home', baseUrl).href;
    await call('navigate_page', { pageId, url: hubHashUrl, timeout: 45000 }, 50000);
    await new Promise(resolve => setTimeout(resolve, 1200));
    const hashProbe = value(await evaluate(pageId, probeFn));
    report.pages.push({ name: 'hub-hash-probe', result: hashProbe });
    report.screenshots.push(await screenshot(pageId, 'hub-hash-probe.png'));
    rootProbe = hashProbe;
  }
  if (!rootProbe?.bodyText?.trim() && !rootProbe?.bodyTextContent?.trim()) {
    report.hubConsole = textOf(await call('list_console_messages', { pageId }));
    report.hubNetwork = textOf(await call('list_network_requests', { pageId }));
    throw new Error('Production Hub remains blank at root and #topkey-home: ' + JSON.stringify(rootProbe).slice(0, 4500));
  }
  await call('resize_page', { pageId, width: 1440, height: 1000 });
  const hub = value(await evaluate(pageId, "() => ({title:document.title,url:location.href,readyState:document.readyState,viewport:{width:innerWidth,height:innerHeight},bodyText:(document.body?.innerText||'').slice(0,4000),cards:Array.from(document.querySelectorAll('a.sport,a[href*=\"/sports/\"],a[href*=\"sport=\"]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.href.startsWith(location.origin)}).map(e=>{const r=e.getBoundingClientRect();return {label:(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,80),href:e.href,x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}}).slice(0,16)})"));
  if (!hub || typeof hub !== 'object' || !hub.bodyText || !hub.bodyText.trim()) throw new Error('Hub desktop did not render visible page content');
  if (!Array.isArray(hub.cards) || hub.cards.length === 0) throw new Error('No Hub sport cards were found for MCP click testing');
  report.pages.push({ name: 'hub-desktop', result: hub });
  report.hubSnapshot = textOf(await call('take_snapshot', { pageId }));
  report.hubConsole = textOf(await call('list_console_messages', { pageId }));
  report.hubNetwork = textOf(await call('list_network_requests', { pageId }));
  report.screenshots.push(await screenshot(pageId, 'hub-desktop.png'));

  for (let i = 0; i < (hub.cards || []).length; i++) {
    const pos = value(await evaluate(pageId, "()=>{const a=Array.from(document.querySelectorAll('a.sport,a[href*=\"/sports/\"],a[href*=\"sport=\"]')).filter(e=>e.href.startsWith(location.origin));const e=a[" + i + "];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),href:e.href,label:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,80)}}"));
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
    try {
      await call('click_at', { pageId, x: pos.x, y: pos.y, button: 'left' }, 45000);
      await new Promise(resolve => setTimeout(resolve, 1600));
      const landed = value(await evaluate(pageId, "()=>({url:location.href,title:document.title,readyState:document.readyState,text:(document.body?.innerText||'').slice(0,900)})", 45000));
      report.cardClicks.push({ label: pos.label, href: pos.href, landed });
      await call('navigate_page', { pageId, type: 'back', timeout: 45000 }, 50000);
      await new Promise(resolve => setTimeout(resolve, 700));
    } catch (error) {
      report.cardClicks.push({ label: pos.label, href: pos.href, error: String(error) });
      try { await call('navigate_page', { pageId, url: baseUrl, timeout: 45000 }, 50000); } catch {}
    }
  }

  await call('resize_page', { pageId, width: 390, height: 844 });
  report.pages.push({ name: 'hub-mobile', result: value(await evaluate(pageId, "()=>({title:document.title,url:location.href,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,text:(document.body?.innerText||'').slice(0,2800)})")) });
  report.screenshots.push(await screenshot(pageId, 'hub-mobile.png'));

  const vnextUrl = new URL('sports/vnext/index.html?sport=badminton', baseUrl).href;
  await call('navigate_page', { pageId, url: vnextUrl, timeout: 60000 }, 65000);
  await new Promise(resolve => setTimeout(resolve, 2500));
  await call('resize_page', { pageId, width: 1440, height: 1000 });
  report.pages.push({ name: 'vnext-desktop', result: value(await evaluate(pageId, "()=>({title:document.title,url:location.href,readyState:document.readyState,text:(document.body?.innerText||'').slice(0,3500),tabs:Array.from(document.querySelectorAll('[role=\"tab\"],[data-tab],.tab-button,nav a')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,30)})")) });
  const vnextDesktop = report.pages[report.pages.length - 1].result;
  if (!vnextDesktop || typeof vnextDesktop !== 'object' || !vnextDesktop.text || !vnextDesktop.text.trim()) throw new Error('VNext desktop did not render visible page content');
  report.vnextSnapshot = textOf(await call('take_snapshot', { pageId }));
  report.screenshots.push(await screenshot(pageId, 'vnext-desktop.png'));

  report.tabClicks = value(await evaluate(pageId, "async()=>{const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};const tabs=Array.from(document.querySelectorAll('[role=\"tab\"],[data-tab],.tab-button')).filter(visible).slice(0,30);const out=[];for(const e of tabs){const label=(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,80);try{e.click();await new Promise(r=>setTimeout(r,250));out.push({label,selected:e.getAttribute('aria-selected'),active:e.classList.contains('active')||e.classList.contains('selected')})}catch(err){out.push({label,error:String(err)})}}return out}", 60000));
  await call('resize_page', { pageId, width: 390, height: 844 });
  report.pages.push({ name: 'vnext-mobile', result: value(await evaluate(pageId, "()=>({title:document.title,url:location.href,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,text:(document.body?.innerText||'').slice(0,2600)})")) });
  report.screenshots.push(await screenshot(pageId, 'vnext-mobile.png'));

  report.console = textOf(await call('list_console_messages', { pageId }));
  report.network = textOf(await call('list_network_requests', { pageId }));
  report.result = 'PASS';
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ result: report.result, pages: report.pages.map(x=>x.name), cardClicks: report.cardClicks.length, tabClicks: report.tabClicks.length, screenshots: report.screenshots }, null, 2));
} catch (error) {
  report.result = 'FAIL';
  report.error = String(error);
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  throw error;
} finally {
  await client.close().catch(() => {});
}
