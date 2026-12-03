const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const sourceBuilder = fs.readFileSync(path.join(__dirname, '..', 'build_h97.py'), 'utf8');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'topkey-h97-builder-'));
try {
  const vnext = path.join(root, 'sports', 'vnext');
  const src = path.join(vnext, 'src');
  fs.mkdirSync(src, {recursive: true});
  fs.writeFileSync(path.join(root, 'build_h97.py'), sourceBuilder);
  const html = '<html><body><script>load("./h97-vnext.bundle.js?v=old")</script></body></html>';
  fs.writeFileSync(path.join(vnext, 'index.html'), html);
  fs.writeFileSync(path.join(src, 'config.js'), 'window.Config = "current-source";\n');
  fs.writeFileSync(path.join(src, 'idb.js'), 'window.DB_VERSION = 3;\n');
  fs.writeFileSync(path.join(vnext, 'h97-vnext.bundle.js'),
    '/* H97 module src/config.js */\nwindow.Config = "stale-bundle";\n;\n\n' +
    '/* H97 module src/idb.js */\nwindow.DB_VERSION = 1;\n;\n');

  const result = spawnSync('python3', [path.join(root, 'build_h97.py')], {
    cwd: root, encoding: 'utf8', timeout: 15000
  });
  assert.equal(result.status, 0, 'H97 builder must rebuild from the existing manifest: ' + (result.stderr || result.stdout));
  const bundle = fs.readFileSync(path.join(vnext, 'h97-vnext.bundle.js'), 'utf8');
  assert.ok(bundle.includes('window.Config = "current-source";'));
  assert.ok(bundle.includes('window.DB_VERSION = 3;'));
  assert.ok(!bundle.includes('stale-bundle'));
  assert.ok(!bundle.includes('window.DB_VERSION = 1;'));
  assert.equal(fs.readFileSync(path.join(vnext, 'index.html'), 'utf8'), html,
    'manifest rebuild must preserve the existing dynamic HTML bootstrap and cache key');
  process.stdout.write('PASS H97 builder rebuilds the existing manifest without rewriting VNext HTML\n');
} finally {
  fs.rmSync(root, {recursive: true, force: true});
}
