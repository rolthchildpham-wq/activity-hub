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
  '# The approved ZIP remains the HTML and sport-workspace baseline.',
  'mkdir -p "$FINAL_PUBLIC/ui-system"',
  'cp topkey/ui-system/overrides-scoped.css "$FINAL_PUBLIC/ui-system/overrides-scoped.css"',
  'if grep -Fq \'ui-system/overrides-scoped.css\' "$FINAL_PUBLIC/index.html"; then',
  'ui-system/overrides-scoped.css?v=uipro-sports-20261230-r2',
  'sed -i -E',
  'else',
  './ui-system/overrides-scoped.css?v=uipro-sports-20261230-r2',
  "sed -i 's#</head>#<link rel=\\"stylesheet\\" href=\\"./ui-system/overrides-scoped.css?v=uipro-sports-20261230-r2\\"></head>#' \"$FINAL_PUBLIC/index.html\"",
  "grep -Fq 'ui-system/overrides-scoped.css?v=uipro-sports-20261230-r2' \"$FINAL_PUBLIC/index.html\"",
  'node topkey/tests/ui-ux-pro-max-hub.test.cjs',
  'for asset in upgrade53.js hub-compact-h130.js hub-layout94.js hub-auth-flow.js release-runtime.js release-coordinator.js release.json; do',
  'cp "topkey/$asset" "$FINAL_PUBLIC/$asset"',
  'node --check "$FINAL_PUBLIC/hub-auth-flow.js"',
  'node --check "$FINAL_PUBLIC/release-coordinator.js"',
  'node topkey/tests/hub-design-v12-tokens.test.cjs',
  'firebase deploy --only hosting --project topkey-activity-management',
  '"https://topkey-activity-management.web.app/?release=$GITHUB_SHA"',
  '"https://topkey-activity-management.web.app/sports/vnext/index.html?sport=badminton&release=$GITHUB_SHA"',
  'cmp "$FINAL_PUBLIC/$asset" "$RUNNER_TEMP/live-$asset"'
];
for (const token of required) {
  assert(workflow.includes(token), 'Production ZIP deploy contract missing: ' + token);
}
for (const token of [
  'cp topkey/index.html "$FINAL_PUBLIC/index.html"',
  'cp topkey/hub-design-v12.css "$FINAL_PUBLIC/hub-design-v12.css"',
  'cp topkey/hub-clean-light-h139.css "$FINAL_PUBLIC/hub-clean-light-h139.css"',
  'cp topkey/sports/vnext/index.html "$FINAL_PUBLIC/sports/vnext/index.html"',
]) {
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
console.log('PASS TOPKEY FINAL ZIP deployment contract: ZIP HTML/CSS preserved, runtime/auth scripts validated, live Hub and sport entrypoints checked, Hosting-only');