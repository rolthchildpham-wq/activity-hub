import { defineConfig } from "vitest/config";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";

const templateRoot = fileURLToPath(new URL("../reference-assets/ppt/report-templates/", import.meta.url));
const topkeyRoot = fileURLToPath(new URL("../topkey/", import.meta.url));
const vnextRoot = join(topkeyRoot, "sports/vnext");
const vnextSharedRuntimeFiles = [
  "release-runtime.js",
  "h114-runtime-fixes.js",
  "topkey-platform-core.js",
  "topkey-hub-guard-core.js",
  "topkey-shared-auth.js",
  "h108-auth-guard.js",
  "runtime-lifecycle.js",
  "topkey-dynamic-i18n.js",
  "collapsible-panels-h141.js",
  "sport-dashboard-h201.js",
  "retro-diner-theme.css",
  "retro-diner-shell.js",
  "vendor/qrcode.min.js",
  "sports/schedule-format-h139.js",
  "sports/topkey-sports-shell.js"
];
const templateNames = ["badminton", "volleyball", "football", "running", "shuttle", "cooking", "handmade"]
  .map(name => name + "-topkey-report.pptx");

function reportTemplateAssets() {
  return {
    name: "topkey-report-template-assets",
    configureServer(server: any) {
      server.middlewares.use("/report-templates", (req: IncomingMessage, res: ServerResponse, next: (err?: Error) => void) => {
        const name = decodeURIComponent((req.url || "").split("?")[0]).split("/").filter(Boolean).join("/");
        if (!templateNames.includes(name)) { next(); return; }
        const file = join(templateRoot, name);
        if (!existsSync(file)) { res.statusCode = 404; res.end(); return; }
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
        res.setHeader("Cache-Control", "no-store");
        res.end(readFileSync(file));
      });
    },
    closeBundle() {
      const out = resolve("dist/report-templates");
      mkdirSync(out, { recursive: true });
      for (const name of templateNames) {
        const source = join(templateRoot, name);
        if (!existsSync(source)) throw new Error("Missing canonical report template: " + name);
        copyFileSync(source, join(out, name));
      }
    }
  } as any;
}


function sharedVNextAssets() {
  return {
    name: "topkey-shared-vnext-workspaces",
    closeBundle() {
      if (!existsSync(join(vnextRoot, "index.html"))) {
        throw new Error("Missing shared VNext entry point: " + join(vnextRoot, "index.html"));
      }
      const out = resolve("dist/sports/vnext");
      mkdirSync(out, { recursive: true });
      cpSync(vnextRoot, out, { recursive: true, force: true });
      for (const relativePath of vnextSharedRuntimeFiles) {
        const source = join(topkeyRoot, relativePath);
        const destination = resolve("dist", relativePath);
        if (!existsSync(source)) {
          throw new Error("Missing shared VNext runtime dependency: " + relativePath);
        }
        mkdirSync(join(destination, ".."), { recursive: true });
        copyFileSync(source, destination);
      }
    }
  } as any;
}

export default defineConfig({
  root: ".",
  plugins: [reportTemplateAssets(), sharedVNextAssets()],
  build: { outDir: "dist", emptyOutDir: true },
  test: { environment: "node", exclude: ["functions/**", "node_modules/**", "dist/**"] }
});
