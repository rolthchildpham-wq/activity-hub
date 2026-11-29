import { defineConfig } from "vitest/config";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const templateRoot = fileURLToPath(new URL("../reference-assets/ppt/report-templates/", import.meta.url));
const templateNames = ["badminton", "volleyball", "football", "running", "shuttle", "cooking", "handmade"]
  .map(name => name + "-topkey-report.pptx");

function reportTemplateAssets() {
  return {
    name: "topkey-report-template-assets",
    configureServer(server: { middlewares: { use: (path: string, handler: (req: { url?: string }, res: { statusCode: number; setHeader: (key: string, value: string) => void; end: (data?: Uint8Array) => void }, next: () => void) => void } }) {
      server.middlewares.use("/report-templates", (req, res, next) => {
        const name = decodeURIComponent((req.url || "").split("?")[0].replace(/^\\/+/, ""));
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
  };
}

export default defineConfig({
  root: ".",
  plugins: [reportTemplateAssets()],
  build: { outDir: "dist", emptyOutDir: true },
  test: { environment: "node" }
});
