const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function read(relative) {
  return fs.readFileSync(path.join(root, relative), 'utf8');
}
function stylesheetLinks(html) {
  return [...html.matchAll(/<link\\b[^>]*rel=["']stylesheet["'][^>]*>/gi)]
    .map(match => (match[0].match(/href=["']([^"']+)["']/i) || [])[1])
    .filter(Boolean);
}
function validateBundle(name, htmlPath, bundlePath, expectedModules) {
  const links = stylesheetLinks(read(htmlPath));
  const bundleLinks = links.filter(link => {
    try { return new URL(link, 'https://topkey.invalid/').pathname.endsWith('/' + path.basename(bundlePath)); }
    catch { return false; }
  });
  if (bundleLinks.length !== 1) {
    throw new Error(name + ': expected exactly one stylesheet link to ' + bundlePath + ', got ' + JSON.stringify(links));
  }
  const css = read(bundlePath);
  const sourceMarkers = [...css.matchAll(/\\/\\* Source: ([^*]+) \\*\\//g)];
  const modules = sourceMarkers.length;
  if (modules !== expectedModules) throw new Error(name + ': expected ' + expectedModules + ' source modules, got ' + modules);
  for (let index = 0; index < sourceMarkers.length; index++) {
    const marker = sourceMarkers[index];
    const sourcePath = marker[1].trim().replace(/^topkey\\//, '');
    const source = read(sourcePath).trim();
    const start = marker.index + marker[0].length;
    const end = index + 1 < sourceMarkers.length ? sourceMarkers[index + 1].index : css.length;
    const embedded = css.slice(start, end).trim();
    if (embedded !== source) throw new Error(name + ': bundled source differs from ' + marker[1].trim());
  }
  if (/@import\\s+/i.test(css)) throw new Error(name + ': bundle contains @import and would create more CSS requests');
  const relativeUrls = [...css.matchAll(/url\\(([^)]+)\\)/gi)].map(x => x[1])
    .filter(value => !/^['"]?(data:|https?:|#)/i.test(value));
  if (relativeUrls.length) throw new Error(name + ': relative url() paths need rebasing: ' + relativeUrls.join(', '));
  const stripped = css.replace(/\\/\\*[\\s\\S]*?\\*\\//g, '')
    .replace(/"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'/g, '');
  let depth = 0;
  for (const char of stripped) {
    if (char === '{') depth++;
    if (char === '}' && --depth < 0) throw new Error(name + ': unmatched closing brace');
  }
  if (depth !== 0) throw new Error(name + ': unbalanced CSS braces (' + depth + ')');
  console.log('PASS ' + name + ': 1 stylesheet request, ' + modules + ' source modules, ' + Buffer.byteLength(css) + ' bytes');
}

validateBundle('Hub', 'index.html', 'hub.bundle.css', 18);
validateBundle('VNext', 'sports/vnext/index.html', 'sports/vnext/vnext.bundle.css', 32);
