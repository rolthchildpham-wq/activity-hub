'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const workflow = fs.readFileSync(
  path.resolve(__dirname, '../../.github/workflows/topkey-firebase-production-deploy.yml'),
  'utf8'
);
const smoke = fs.readFileSync(path.resolve(__dirname, 'chrome-devtools-mcp-smoke.mjs'), 'utf8');
const smokeSyntax = spawnSync(process.execPath, ['--check', path.resolve(__dirname, 'chrome-devtools-mcp-smoke.mjs')], { encoding: 'utf8' });
assert.equal(smokeSyntax.status, 0, 'Chrome MCP smoke script syntax error: ' + (smokeSyntax.stderr || 'unknown error'));
const required = [
  'topkey/tests/chrome-devtools-mcp-smoke.mjs',
  'chrome-mcp-audit:',
  'needs: deploy',
  'repository: ChromeDevTools/chrome-devtools-mcp',
  'ref: c8b74b6ef217e6471ead2cb8eeb490b365ad89ae',
  'DEVTOOLS_FRONTEND_COMMIT: 67f4107830e60aeac665a5779d9bf80951502142',
  'CHROME_FOR_TESTING_VERSION: 160.0.8195.19',
  'npx puppeteer browsers install "chrome@$CHROME_FOR_TESTING_VERSION"',
  'protocolTimeout: 300_000,',
  'node --check topkey/tests/chrome-devtools-mcp-smoke.mjs',
  'node topkey/tests/chrome-devtools-mcp-smoke.mjs',
  'actions/upload-artifact@v4',
  'pull_request:',
  "format('pr-{0}', github.event.pull_request.number)",
  "'production-main'",
  "cancel-in-progress: ${{ github.event_name == 'pull_request' }}",
  '- "topkey/club-planning.js"',
  '- "topkey/topkey-dynamic-i18n.js"',
  'name: Verify current Hub shell without deploying',
  "if: github.event_name == 'pull_request'",
  "if: github.event_name != 'pull_request'",
  'node topkey/tests/hub-design-v12-deploy-contract.test.cjs',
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
  'if grep -Fq \'ui-system/overrides-scoped.css\' "$FINAL_PUBLIC/index.html"; then',
  'ui-system/overrides-scoped.css?v=uipro-sports-20261230-r3',
  'sed -i -E',
  'else',
  './ui-system/overrides-scoped.css?v=uipro-sports-20261230-r3',
  "grep -Fq 'ui-system/overrides-scoped.css?v=uipro-sports-20261230-r3' \"$FINAL_PUBLIC/index.html\"",
  'for asset in executive-sport-insights.js collapsible-panels-h141.js vn-clean-ui.js; do',
  'for asset in upgrade53.js hub-compact-h130.js hub-layout94.js hub-auth-flow.js release-runtime.js release-coordinator.js release.json sw.js club-planning.js topkey-dynamic-i18n.js; do',
  'node --check "$FINAL_PUBLIC/hub-auth-flow.js"',
  'node --check "$FINAL_PUBLIC/release-coordinator.js"',
  'node --check "$FINAL_PUBLIC/executive-sport-insights.js"',
  'node --check "$FINAL_PUBLIC/collapsible-panels-h141.js"',
  'node --check "$FINAL_PUBLIC/vn-clean-ui.js"',
  'node --check "$FINAL_PUBLIC/sw.js"',
  'node --check "$FINAL_PUBLIC/club-planning.js"',
  'node --check "$FINAL_PUBLIC/topkey-dynamic-i18n.js"',
  'node topkey/tests/hub-auth-flow-release-fallback.test.cjs',
  'node topkey/tests/hub-design-v12-tokens.test.cjs',
  'node topkey/tests/sport-branding-contrast.test.cjs',
  'node topkey/tests/ui-ux-pro-max-hub.test.cjs',
  'firebase deploy --only hosting --project topkey-activity-management',
  '"https://topkey-activity-management.web.app/?release=$GITHUB_SHA"',
  '"https://topkey-activity-management.web.app/sports/vnext/index.html?sport=badminton&release=$GITHUB_SHA"',
  'grep -Fq \'class="tk-bi-hub tk-architect-ui"\' "$RUNNER_TEMP/live-final-index.html"',
  'grep -Fq \'tk-architect-sidebar\' "$RUNNER_TEMP/live-final-index.html"',
  'grep -Fq \'hub-design-v12.css\' "$RUNNER_TEMP/live-final-index.html"',
  'grep -Fq \'hub-clean-light-h139.css\' "$RUNNER_TEMP/live-final-index.html"',
  'grep -Fq \'ui-system/overrides-scoped.css?v=uipro-sports-20261230-r3\' "$RUNNER_TEMP/live-final-index.html"',
  'for asset in hub-design-v12.css hub-clean-light-h139.css ui-system/overrides-scoped.css executive-sport-insights.js collapsible-panels-h141.js vn-clean-ui.js upgrade53.js hub-compact-h130.js hub-layout94.js sw.js club-planning.js topkey-dynamic-i18n.js; do',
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
assert(smoke.includes('uidFromSnapshot') && smoke.includes('take_screenshot'), 'Chrome MCP screenshots must use snapshot element UIDs');
assert(smoke.includes('Tiếng Việt') && smoke.includes('languageModalDismissed') && smoke.includes('button.click()') && smoke.includes("document.getElementById('tk28-language-modal')") && smoke.includes("classList.contains('tk28-hidden')"), 'Chrome audit must dismiss the first-visit language dialog through MCP');
assert(!smoke.includes("button: 'left'"), 'Chrome MCP click_at must use the pinned server tool schema');
assert(smoke.includes("text: ['Bộ môn', 'Bóng đá']"), 'Chrome MCP wait_for text must use the server array schema');
assert(smoke.includes('main a.sport') && smoke.includes('Bóng đá Mở') && smoke.includes('Cầu lông'), 'Chrome audit must target main sport cards and compact VNext elements');
assert(smoke.includes('quality: 60') && smoke.includes('360000'), 'Chrome MCP screenshot capture must use the CI timeout/quality settings');
assert(smoke.includes('click_at') && smoke.includes('list_console_messages') && smoke.includes('list_network_requests'), 'Chrome audit must click cards and inspect console/network through MCP tools');
assert(smoke.includes('Not every visible Hub sport card was clicked') && smoke.includes('failedCardClicks'), 'Chrome audit must verify every visible Hub sport card navigation');
assert(smoke.includes('Hub mobile has horizontal overflow') && smoke.includes('VNext mobile has horizontal overflow'), 'Chrome audit must reject mobile horizontal overflow');
console.log('PASS TOPKEY Hub deployment contract: current main Hub shell + scoped UI assets are deployed, ZIP sport workspaces/data remain intact, Hosting-only.');
