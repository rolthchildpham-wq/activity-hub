import { defineConfig } from "vitest/config";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { IncomingMessage, ServerResponse } from "node:http";

const templateRoot = fileURLToPath(new URL("../reference-assets/ppt/report-templates/", import.meta.url));
const vnextRoot = fileURLToPath(new URL("../topkey/sports/vnext/", import.meta.url));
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
    }
  } as any;
}

export default defineConfig({
  root: ".",
  plugins: [reportTemplateAssets(), sharedVNextAssets()],
  build: { outDir: "dist", emptyOutDir: true },
  test: { environment: "node", exclude: ["functions/**", "node_modules/**", "dist/**"] }
});
