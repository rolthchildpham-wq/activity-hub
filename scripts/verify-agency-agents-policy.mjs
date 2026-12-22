import { readFileSync, existsSync } from "node:fs";

const required = [
  ".github/agency-agents/README.md",
  ".github/agency-agents/LICENSE",
  ".github/agency-agents/manifest.json",
  ".github/agency-agents/orchestration/agents-orchestrator.md",
  ".github/agency-agents/engineering/minimal-change-engineer.md",
  ".github/agency-agents/engineering/frontend-developer.md",
  ".github/agency-agents/engineering/code-reviewer.md",
  ".github/agency-agents/engineering/devops-automator.md",
  ".github/agency-agents/design/ui-designer.md",
  ".github/agency-agents/security/application-security-engineer.md",
  ".github/agency-agents/testing/reality-checker.md",
];
const missing = required.filter((path) => !existsSync(path));
if (missing.length) {
  console.error("Agency Agents policy gate: missing files:", missing.join(", "));
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(".github/agency-agents/manifest.json", "utf8"));
if (manifest.revision !== "b279797b8f4427a466657b6e051cc329c1374a5b" || manifest.license !== "MIT") {
  console.error("Agency Agents policy gate: upstream pin/license metadata changed unexpectedly.");
  process.exit(1);
}
for (const file of manifest.files) {
  if (!existsSync(file.path) || !/^[a-f0-9]{40}$/.test(file.blob_sha)) {
    console.error("Agency Agents policy gate: invalid profile entry:", file.path);
    process.exit(1);
  }
}
const agents = readFileSync("AGENTS.md", "utf8");
const copilot = readFileSync(".github/copilot-instructions.md", "utf8");
for (const [name, body] of [["AGENTS.md", agents], [".github/copilot-instructions.md", copilot]]) {
  const lower = body.toLowerCase();
  if (!lower.includes("before each individual command") && !lower.includes("before every command")) {
    console.error(`Agency Agents policy gate: per-command preflight missing from ${name}`);
    process.exit(1);
  }
  if (!body.includes("agents-orchestrator.md") || !body.includes("minimal-change-engineer.md")) {
    console.error(`Agency Agents policy gate: mandatory roles missing from ${name}`);
    process.exit(1);
  }
}
console.log(`Agency Agents policy gate: PASS — ${manifest.files.length} pinned profiles, MIT license, mandatory per-command instructions present.`);
