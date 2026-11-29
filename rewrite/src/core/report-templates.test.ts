import { describe, expect, it } from "vitest";
import { reportTemplateFor, reportTemplateModules } from "./report-templates";

describe("report template registry", () => {
  it("maps every supported module to its preserved source template", () => {
    expect(reportTemplateModules).toEqual([
      "badminton", "volleyball", "football", "running", "shuttle", "cooking", "handmade"
    ]);
    for (const module of reportTemplateModules) {
      const template = reportTemplateFor(module);
      expect(template.module).toBe(module);
      expect(template.path).toMatch(/^reference-assets\/ppt\/report-templates\/.+-topkey-report\.pptx$/);
      expect(template.format).toBe("pptx");
    }
  });

  it("uses the canonical shuttle template without rewriting either source asset", () => {
    expect(reportTemplateFor("shuttle").path).toBe("reference-assets/ppt/report-templates/shuttle-topkey-report.pptx");
  });
});
