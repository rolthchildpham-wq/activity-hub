import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile, access, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const serverPath = process.env.CHROME_DEVTOOLS_MCP_SERVER;
const nodeModules = process.env.CHROME_DEVTOOLS_MCP_NODE_MODULES;
const baseUrl = process.env.TOPKEY_BASE_URL || 'https://topkey-activity-management.web.app/#topkey-home';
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
function uidFromSnapshot(snapshot, preferredText) {
  const lines = String(snapshot || '').split(/\r?\n/);
  const readUid = line => {
    const match = line.match(/\[uid=([^\]]+)\]/i) || line.match(/\buid\s*[:=]\s*["']?([A-Za-z0-9._:-]+)/i);
    return match ? match[1].replace(/^["']|["']$/g, '') : null;
  };
  const pick = candidates => {
    for (const line of candidates) {
      const uid = readUid(line);
      if (uid) return uid;
    }
    return null;
  };
  if (preferredText) {
    const preferred = lines.filter(line => line.toLowerCase().includes(preferredText.toLowerCase()));
    const uid = pick([
      ...preferred.filter(line => /\bheading\b/i.test(line)),
      ...preferred.filter(line => /\b(link|button|tab|region|group)\b/i.test(line)),
      ...preferred
    ]);
    if (uid) return uid;
  }
  for (const pattern of [/\bheading\b/i, /\b(link|button|tab)\b/i, /\b(region|group|banner|navigation)\b/i, /\bmain\b/i, /.*/]) {
    const uid = pick(lines.filter(line => pattern.test(line)));
    if (uid) return uid;
  }
  return null;
}
function pageIdFrom(result) {
  const structured = result?.structuredContent;
  if (Number.isInteger(structured?.pageId)) return structured.pageId;
  if (Number.isInteger(structured?.id)) return structured.id;
  const raw = textOf(result);
  const match = raw.match(/(?:pageId|page\s*id|Page ID)\s*[:=#]?\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}
function value(result) {
  if (result?.structuredContent !== undefined) {
    const structured = result.structuredContent;
    if (structured && typeof structured === 'object' && structured.result !== undefined && Object.keys(structured).length === 1) return structured.result;
    return structured;
  }
  const raw = textOf(result);
  const fenced = raw.match(/\x60\x60\x60json\s*([\s\S]*?)\s*\x60\x60\x60/i);
  const candidate = fenced ? fenced[1] : raw;
  try { return JSON.parse(candidate.trim()); } catch { return raw; }
}
async function call(name, args = {}, timeout = 60000) {
  let result;
  try { result = await client.callTool({ name, arguments: args }, { timeout }); }
  catch (error) { throw new Error('MCP tool ' + name + ' request failed: ' + String(error)); }
  if (result?.isError) throw new Error('MCP tool ' + name + ' failed: ' + textOf(result));
  return result;
}
async function evaluate(pageId, fn, timeout = 60000) {
  return call('evaluate_script', { pageId, function: fn, waitForStableDom: false }, timeout);
}
async function screenshot(pageId, name, snapshotText, preferredText) {
  const uid = uidFromSnapshot(snapshotText, preferredText);
  if (!uid) throw new Error('No accessible snapshot UID available for screenshot: ' + name);
  const targetLine = String(snapshotText || '').split(/\r?\n/).find(line => line.includes('uid=' + uid)) || '';
  report.screenshotTargets ||= [];
  report.screenshotTargets.push({ name, uid, targetLine });
  const tempDir = path.join(tmpdir(), 'topkey-chrome-mcp');
  await mkdir(tempDir, { recursive: true });
  const tempName = name.replace(/\.png$/i, '.jpg');
  const tempPath = path.join(tempDir, tempName);
  const artifactPath = path.resolve(outDir, tempName);
  await new Promise(resolve => setTimeout(resolve, 4000));
  await call('take_screenshot', { pageId, uid, filePath: tempPath, format: 'jpeg', quality: 60, fullPage: false }, 360000);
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

  const openedResult = await call('new_page', { url: baseUrl, timeout: 60000 }, 70000);
  const opened = value(openedResult);
  report.newPageResult = textOf(openedResult);
  let pageId = opened?.pageId ?? opened?.id ?? pageIdFrom(openedResult);
  const pages = value(await call('list_pages'));
  report.initialPages = pages;
  const pageList = Array.isArray(pages) ? pages : (pages?.pages || pages?.tabs || []);
  const targetPage = pageList.find(p => String(p.url || p.href || '').includes(new URL(baseUrl).host) && String(p.url || p.href || '').includes('#topkey-home'));
  const selectedPage = targetPage || pageList[pageList.length - 1];
  if (selectedPage?.pageId !== undefined) pageId = selectedPage.pageId;
  else if (selectedPage?.id !== undefined) pageId = selectedPage.id;
  if (pageId === null) pageId = 1;
  pageId = Number(pageId);
  report.server.pageId = pageId;
  await call('select_page', { pageId });
  await call('navigate_page', { pageId, url: baseUrl, timeout: 60000 }, 75000);
  await call('wait_for', { pageId, text: ['Bộ môn', 'Bóng đá'], timeout: 45000, visible: true }, 60000);
  await call('resize_page', { pageId, width: 1365, height: 900 });
  const initialHubSnapshot = textOf(await call('take_snapshot', { pageId }));
  const languageButton = value(await evaluate(pageId, "()=>{const e=Array.from(document.querySelectorAll('button')).find(e=>(e.innerText||e.getAttribute('aria-label')||'').includes('Tiếng Việt'));if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),visible:r.width>0&&r.height>0}}"));
  if (languageButton?.visible) {
    await call('click_at', { pageId, x: languageButton.x, y: languageButton.y, button: 'left' }, 45000);
    await call('wait_for', { pageId, text: 'Bộ môn', timeout: 15000, visible: true }, 20000);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  report.languageModalDismissed = Boolean(languageButton?.visible);
  const languageDialogVisible = value(await evaluate(pageId, "()=>Array.from(document.querySelectorAll('[role=dialog],dialog')).some(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0})"));
  if (languageDialogVisible) throw new Error('Language selection dialog remained open after selecting Tiếng Việt');
  const hub = value(await evaluate(pageId, "() => ({title:document.title,url:location.href,readyState:document.readyState,viewport:{width:innerWidth,height:innerHeight},bodyText:(document.body?.innerText||'').slice(0,4000),cards:Array.from(document.querySelectorAll('main a.sport,main a[href*=\"/sports/\"],main a[href*=\"sport=\"]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.href.startsWith(location.origin)}).map(e=>{const r=e.getBoundingClientRect();return {label:(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,80),href:e.href,x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}}).slice(0,16)})"));
  if (!hub || typeof hub !== 'object' || !hub.bodyText || !hub.bodyText.trim()) throw new Error('Hub desktop did not render visible page content');
  if (!Array.isArray(hub.cards) || hub.cards.length === 0) throw new Error('No Hub sport cards were found for MCP click testing');
  report.pages.push({ name: 'hub-desktop', result: hub });
  report.hubSnapshot = textOf(await call('take_snapshot', { pageId }));
  report.hubConsole = textOf(await call('list_console_messages', { pageId }));
  report.hubNetwork = textOf(await call('list_network_requests', { pageId }));
  report.screenshots.push(await screenshot(pageId, 'hub-desktop.png', report.hubSnapshot, 'Bóng đá Mở'));

  for (let i = 0; i < (hub.cards || []).length; i++) {
    const pos = value(await evaluate(pageId, "()=>{const a=Array.from(document.querySelectorAll('main a.sport,main a[href*=\"/sports/\"],main a[href*=\"sport=\"]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.href.startsWith(location.origin)});const e=a[" + i + "];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),href:e.href,label:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,80)}}"));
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
  if (report.cardClicks.length !== hub.cards.length) {
    throw new Error('Not every visible Hub sport card was clicked: ' + report.cardClicks.length + '/' + hub.cards.length);
  }
  const failedCardClicks = report.cardClicks.filter(item => item.error || !item.landed?.url);
  if (failedCardClicks.length) {
    throw new Error('Hub sport-card navigation failed: ' + failedCardClicks.map(item => item.label).join(', '));
  }

  await call('resize_page', { pageId, width: 390, height: 844 });
  const hubMobile = value(await evaluate(pageId, "()=>({title:document.title,url:location.href,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,text:(document.body?.innerText||'').slice(0,2800)})"));
  if (hubMobile?.horizontalOverflow) throw new Error('Hub mobile has horizontal overflow');
  report.pages.push({ name: 'hub-mobile', result: hubMobile });
  report.hubMobileSnapshot = textOf(await call('take_snapshot', { pageId }));
  report.screenshots.push(await screenshot(pageId, 'hub-mobile.png', report.hubMobileSnapshot, 'Bóng đá Mở'));

  const vnextUrl = new URL('sports/vnext/index.html?sport=badminton', baseUrl).href;
  await call('navigate_page', { pageId, url: vnextUrl, timeout: 60000 }, 65000);
  await new Promise(resolve => setTimeout(resolve, 2500));
  await call('resize_page', { pageId, width: 1365, height: 900 });
  report.pages.push({ name: 'vnext-desktop', result: value(await evaluate(pageId, "()=>({title:document.title,url:location.href,readyState:document.readyState,text:(document.body?.innerText||'').slice(0,3500),tabs:Array.from(document.querySelectorAll('[role=\"tab\"],[data-tab],.tab-button,nav a')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,30)})")) });
  const vnextDesktop = report.pages[report.pages.length - 1].result;
  if (!vnextDesktop || typeof vnextDesktop !== 'object' || !vnextDesktop.text || !vnextDesktop.text.trim()) throw new Error('VNext desktop did not render visible page content');
  report.vnextSnapshot = textOf(await call('take_snapshot', { pageId }));
  report.screenshots.push(await screenshot(pageId, 'vnext-desktop.png', report.vnextSnapshot, 'Cầu lông'));

  report.tabClicks = value(await evaluate(pageId, "async()=>{const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};const tabs=Array.from(document.querySelectorAll('[role=\"tab\"],[data-tab],.tab-button')).filter(visible).slice(0,30);const out=[];for(const e of tabs){const label=(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,80);try{e.click();await new Promise(r=>setTimeout(r,250));out.push({label,selected:e.getAttribute('aria-selected'),active:e.classList.contains('active')||e.classList.contains('selected')})}catch(err){out.push({label,error:String(err)})}}return out}", 60000));
  await call('resize_page', { pageId, width: 390, height: 844 });
  const vnextMobile = value(await evaluate(pageId, "()=>({title:document.title,url:location.href,viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,text:(document.body?.innerText||'').slice(0,2600)})"));
  if (vnextMobile?.horizontalOverflow) throw new Error('VNext mobile has horizontal overflow');
  report.pages.push({ name: 'vnext-mobile', result: vnextMobile });
  report.vnextMobileSnapshot = textOf(await call('take_snapshot', { pageId }));
  report.screenshots.push(await screenshot(pageId, 'vnext-mobile.png', report.vnextMobileSnapshot, 'Cầu lông'));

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
