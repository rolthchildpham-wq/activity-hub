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
  '# Keep the approved ZIP as the sport-workspace and data baseline.',
  '# Deploy the reviewed main-branch Hub shell so production cannot remain on stale ZIP HTML.',
  'cp topkey/index.html "$FINAL_PUBLIC/index.html"',
  'for asset in hub-design-v12.css hub-clean-light-h139.css; do',
  'cp topkey/ui-system/overrides-scoped.css "$FINAL_PUBLIC/ui-system/overrides-scoped.css"',
  'for asset in executive-sport-insights.js collapsible-panels-h141.js vn-clean-ui.js; do',
  'mkdir -p "$FINAL_PUBLIC/ui-system"',
  'node --check "$FINAL_PUBLIC/hub-auth-flow.js"',
  'node --check "$FINAL_PUBLIC/release-coordinator.js"',
  'node --check "$FINAL_PUBLIC/executive-sport-insights.js"',
  'node --check "$FINAL_PUBLIC/collapsible-panels-h141.js"',
  'node --check "$FINAL_PUBLIC/vn-clean-ui.js"',
  'node topkey/tests/hub-design-v12-tokens.test.cjs',
  'node topkey/tests/ui-ux-pro-max-hub.test.cjs',
  'firebase deploy --only hosting --project topkey-activity-management',
  '"https://topkey-activity-management.web.app/?release=$GITHUB_SHA"',
  '"https://topkey-activity-management.web.app/sports/vnext/index.html?sport=badminton&release=$GITHUB_SHA"',
  'for asset in index.html hub-design-v12.css hub-clean-light-h139.css ui-system/overrides-scoped.css executive-sport-insights.js collapsible-panels-h141.js vn-clean-ui.js upgrade53.js hub-compact-h130.js hub-layout94.js; do',
  'cmp "$FINAL_PUBLIC/$asset" "$RUNNER_TEMP/live-assets/$asset"'
];
for (const token of required) {
  assert(workflow.includes(token), 'Production Hub deploy contract missing: ' + token);
}
for (const token of [
  'cp topkey/sports/vnext/index.html "$FINAL_PUBLIC/sports/vnext/index.html"',
  'cp -a topkey/sports/. "$FINAL_PUBLIC/sports/"'
]) {
  assert(!workflow.includes(token), 'Production deploy must preserve ZIP sport workspace: ' + token);
}
assert(
  !/firebase deploy --only (database|firestore|storage)/.test(workflow),
  'Production release must deploy Firebase Hosting only'
);
assert(
  !/CLEAN_V12_PUBLIC|CLEAN_V12/.test(workflow),
  'Obsolete V12 deployment variables must not remain in the FINAL workflow'
);
console.log('PASS TOPKEY Hub deployment contract: current main Hub shell + scoped UI assets are deployed, ZIP sport workspaces/data remain intact, Hosting-only.');
