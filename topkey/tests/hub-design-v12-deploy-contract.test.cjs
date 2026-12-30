'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflow = fs.readFileSync(
  path.resolve(__dirname, '../../.github/workflows/topkey-firebase-production-deploy.yml'),
  'utf8'
);

const required = [
  '- "TOPKEY-VNext-Clean-UI-DARK-FINAL.zip"',
  'archive="TOPKEY-VNext-Clean-UI-DARK-FINAL.zip"',
  "find firebase-final-deploy/extracted -type f -path '*/topkey/index.html'",
  'cp -a "$source_root/." firebase-final-deploy/public/',
  'echo "FINAL_PUBLIC=$GITHUB_WORKSPACE/firebase-final-deploy/public" >> "$GITHUB_ENV"',
  '# The approved ZIP is the sole source of Hub and sport HTML/CSS.',
  'for asset in upgrade53.js hub-compact-h130.js hub-layout94.js hub-auth-flow.js release-runtime.js release-coordinator.js release.json; do',
  'cp "topkey/$asset" "$FINAL_PUBLIC/$asset"',
  'echo "PASS: ZIP Hub/sport HTML and CSS preserved; runtime/auth scripts validated."',
  'cp topkey/upgrade53.js "$FINAL_PUBLIC/upgrade53.js"',
  'cp topkey/hub-compact-h130.js "$FINAL_PUBLIC/hub-compact-h130.js"',
  'cp topkey/hub-layout94.js "$FINAL_PUBLIC/hub-layout94.js"',
  'node --check "$FINAL_PUBLIC/hub-auth-flow.js"',
  'node --check "$FINAL_PUBLIC/release-coordinator.js"',
  "grep -q 'hub-design-v12.css?v=v12-navy-unslop-20261226-r4'",
  "grep -q 'hub-clean-light-h139.css?v=h139-20261229'",
  'node topkey/tests/hub-design-v12-tokens.test.cjs',
  'firebase deploy --only hosting --project topkey-activity-management',
  'grep -Fq "$marker" "$RUNNER_TEMP/live-final-index.html"',
  'grep -Fq "$marker" "$RUNNER_TEMP/live-vnext-index.html"',
  'cmp "$FINAL_PUBLIC/hub-design-v12.css" "$RUNNER_TEMP/live-hub-design-v12.css"',
  'cmp "$FINAL_PUBLIC/hub-clean-light-h139.css" "$RUNNER_TEMP/live-hub-clean-light-h139.css"',
  'cmp "$FINAL_PUBLIC/$asset" "$RUNNER_TEMP/live-$asset"'
];

for (const token of required) {
  assert(workflow.includes(token), 'Production FINAL deploy contract missing: ' + token);
}

for (const token of ["cp topkey/index.html \"$FINAL_PUBLIC/index.html\"","cp topkey/hub-design-v12.css \"$FINAL_PUBLIC/hub-design-v12.css\"","cp topkey/hub-clean-light-h139.css \"$FINAL_PUBLIC/hub-clean-light-h139.css\""]) {
  assert(!workflow.includes(token), 'Production deploy must not overwrite approved ZIP UI: ' + token);
}

assert(
  !/firebase deploy --only (database|firestore|storage)/.test(workflow),
  'Production release must deploy Firebase Hosting only'
);
assert(
  !/CLEAN_V12_PUBLIC|CLEAN_V12/.test(workflow),
  'Obsolete V12 deployment variables must not remain in the FINAL workflow'
);

console.log('PASS TOPKEY FINAL ZIP deployment contract: correct archive root, reviewed Hub overlays, production HTML marker and asset byte verification, Hosting-only');
