import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("Vendored tools and generated staging output are excluded from source scans", () => {
  const workflow = readFileSync(
    new URL("../../.github/workflows/topkey-chrome-devtools-mcp.yml", import.meta.url),
    "utf8",
  );

  const scanCommands = workflow
    .split("\n")
    .filter((line) => line.includes("find . -type d") && line.includes("-prune"));

  assert.equal(
    scanCommands.length,
    3,
    "syntax, Node test discovery, and Python compile scans must all share the same exclusion policy",
  );

  for (const command of scanCommands) {
    assert.match(
      command,
      /-name \.tools.*-name dist-edgeone.*\) -prune/,
      `third-party MCP checkout and generated EdgeOne output must be pruned from scan: ${command.trim()}`,
    );
  }
});


test("release verification contracts track the current Hub and Sports VNext source markers", () => {
  const root = new URL("../../", import.meta.url);
  const read = (path) => readFileSync(new URL(path, root), "utf8");
  const hub = read("topkey/index.html");
  const vnext = read("topkey/sports/vnext/index.html");
  const edge = read(".github/workflows/topkey-edgeone-preview.yml");
  const chrome = read(".github/workflows/topkey-chrome-devtools-mcp.yml");

  assert.match(hub, /canva-ui-system\.css\?v=canva-ui-v7-20261129/,
    "Hub source has moved to Canva UI v7");
  assert.match(hub, /activity-command-h260\.js\?v=h260-activity-command-20261129/,
    "Hub source must include the Activity Command H260 module");
  assert.match(hub, /retro-diner-theme\.css\?v=liberty-diner-v3-activity-command-20261129/,
    "Hub source must include the Activity Command workspace theme");
  assert.match(edge, /canva-ui-system\.css\?v=canva-ui-v7-20261129/,
    "EdgeOne readiness must verify the current Hub CSS marker");
  assert.match(edge, /activity-command-h260\.js\?v=h260-activity-command-20261129/,
    "EdgeOne readiness must verify the Activity Command module reference");
  assert.match(edge, /retro-diner-theme\.css\?v=liberty-diner-v3-activity-command-20261129/,
    "EdgeOne readiness must verify the Activity Command theme reference");
  assert.doesNotMatch(edge, /canva-ui-system\.css\?v=canva-ui-v6-h254-20261128/,
    "EdgeOne readiness must not gate on the superseded Hub CSS marker");

  assert.match(vnext, /workspace-contrast-runtime-h238\.js\?v=h252-settings-clock-targeted-aa-20261128/,
    "Sports VNext source has moved the contrast runtime marker to H252");
  assert.match(edge, /workspace-contrast-runtime-h238\.js\?v=h252-settings-clock-targeted-aa-20261128/,
    "EdgeOne readiness must verify the current H252 runtime marker");
  assert.match(chrome, /workspace-contrast-runtime-h238\.js\?v=h252-settings-clock-targeted-aa-20261128/,
    "Chrome production gate must verify the current H252 runtime marker");
  assert.match(chrome, /activity-command-h260\.js\?v=h260-activity-command-20261129/,
    "Chrome production gate must verify the Activity Command module asset");
  assert.match(chrome, /retro-diner-theme\.css\?v=liberty-diner-v3-activity-command-20261129/,
    "Chrome production gate must verify the Activity Command theme asset");
  assert.doesNotMatch(chrome, /h251-podium-medal-unconditional-aa-20261127/,
    "Chrome production gate must not wait for the superseded H251 URL or content marker");

  assert.match(chrome, /document\.querySelector\("link\[rel=icon\]"\)/,
    "favicon check must use shell-safe CSS selector syntax inside the MCP evaluate_script call");
});
