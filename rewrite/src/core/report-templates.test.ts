import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { reportTemplateFor, reportTemplateModules } from "./report-templates";

describe("report template registry", () => {
  it("maps every supported module to an existing preserved source template", () => {
    expect(reportTemplateModules).toEqual([
      "badminton", "volleyball", "football", "running", "shuttle", "cooking", "handmade"
    ]);
    for (const module of reportTemplateModules) {
      const template = reportTemplateFor(module);
      expect(template.module).toBe(module);
      expect(template.format).toBe("pptx");
      const asset = fileURLToPath(new URL("../../../" + template.path, import.meta.url));
      expect(existsSync(asset), template.path).toBe(true);
    }
  });

  it("uses the canonical shuttle template without rewriting either source asset", () => {
    expect(reportTemplateFor("shuttle").path).toBe("reference-assets/ppt/report-templates/shuttle-topkey-report.pptx");
    expect(reportTemplateFor("shuttlecock" as never)).toBeUndefined();
  });

  it("returns a copy so callers cannot mutate the shared registry", () => {
    const first = reportTemplateFor("badminton");
    first.path = "changed.pptx";
    expect(reportTemplateFor("badminton").path).toBe("reference-assets/ppt/report-templates/badminton-topkey-report.pptx");
  });
});
