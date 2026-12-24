'use strict';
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
function validatePage(name, htmlPath) {
  const links = stylesheetLinks(read(htmlPath));
  if (!links.length) throw new Error(name + ': page must declare at least one stylesheet');
  let bytes = 0;
  for (const link of links) {
    const url = new URL(link, 'https://topkey.invalid/' + htmlPath);
    if (url.origin !== 'https://topkey.invalid') continue;
    const pathname = decodeURIComponent(url.pathname).replace(/^\\/+/, '');
    const relative = pathname.replace(/^topkey\\//, '');
    if (!fs.existsSync(path.join(root, relative))) {
      throw new Error(name + ': linked stylesheet does not exist: ' + link + ' -> ' + relative);
    }
    const css = read(relative);
    bytes += Buffer.byteLength(css);
    const stripped = css.replace(/\\/\\*[\\s\\S]*?\\*\\//g, '')
      .replace(/"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'/g, '');
    let depth = 0;
    for (const char of stripped) {
      if (char === '{') depth++;
      if (char === '}' && --depth < 0) throw new Error(name + ': unmatched closing brace in ' + relative);
    }
    if (depth !== 0) throw new Error(name + ': unbalanced CSS braces in ' + relative + ' (' + depth + ')');

    // If a linked stylesheet is a generated bundle, verify every embedded source
    // marker against the corresponding checked-in source file. Standalone theme
    // overlays are validated as real linked assets, not forced into legacy bundles.
    const markers = [...css.matchAll(/\\/\\* Source: ([^*]+) \\*\\//g)];
    for (let index = 0; index < markers.length; index++) {
      const marker = markers[index];
      const sourcePath = marker[1].trim().replace(/^topkey\\//, '');
      if (!fs.existsSync(path.join(root, sourcePath))) {
        throw new Error(name + ': bundle references missing source ' + marker[1].trim());
      }
      const source = read(sourcePath).trim();
      const start = marker.index + marker[0].length;
      const end = index + 1 < markers.length ? markers[index + 1].index : css.length;
      if (css.slice(start, end).trim() !== source) {
        throw new Error(name + ': bundled source differs from ' + marker[1].trim());
      }
    }
  }
  console.log('PASS ' + name + ': ' + links.length + ' linked stylesheet(s), ' + bytes + ' bytes; local assets and CSS structure verified');
}

validatePage('Hub', 'index.html');
validatePage('VNext', 'sports/vnext/index.html');
