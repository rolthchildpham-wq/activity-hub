import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import JSZip from "jszip";
import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import { describe, expect, it } from "vitest";

const sports = ["badminton", "volleyball", "football", "running", "shuttle", "cooking", "handmade"] as const;
const P = "http://schemas.openxmlformats.org/presentationml/2006/main";
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const REL = "http://schemas.openxmlformats.org/package/2006/relationships";
const CT = "http://schemas.openxmlformats.org/package/2006/content-types";

function parse(xml: string): Document {
  return new DOMParser().parseFromString(xml, "application/xml") as unknown as Document;
}

function reportFor(sport: string) {
  const rows = Array.from({ length: 9 }, (_, i) => ({
    rank: i + 1, name: `Vận động viên ${i + 1}`, played: 4, w: 3, d: 0, l: 1,
    points: 9 - i, for: 12 - i, against: 3 + i, bestTime: "00:12:34", score: 85 - i
  }));
  return {
    title: `TOPKEY ${sport} acceptance`, sport, sportName: sport.toUpperCase(),
    generatedAt: "2026-11-29T00:00:00.000Z", location: "Test venue",
    summary: { teams: 9, participants: 9, matches: 9, categories: 1 },
    mode: sport === "running" ? "time" : sport === "cooking" || sport === "handmade" ? "judged" : "points",
    rankings: { "Bảng A": rows }, top4: { "Bảng A": rows.slice(0, 4) },
    matches: Array.from({ length: 9 }, (_, i) => ({
      category: "Bảng A", teamA: `Đội ${i + 1}`, teamB: `Đội ${i + 2}`,
      result: "2-1", status: "FINISHED", date: "2026-11-29", time: "09:00"
    })),
    prizeStructure: [], finance: { income: 0, expense: 0, balance: 0, rows: [] }
  };
}

describe("real editable PPTX package acceptance", () => {
  it.each(sports)("generates a structurally valid %s PPTX from its canonical template", async sport => {
    const templatePath = resolve(process.cwd(), "../reference-assets/ppt/report-templates", `${sport}-topkey-report.pptx`);
    const templateBytes = readFileSync(templatePath);
    const sandbox: Record<string, unknown> = {
      window: { JSZip },
      JSZip,
      DOMParser,
      XMLSerializer
    };
    const engineSource = readFileSync(resolve(process.cwd(), "public/h112-ppt-template.js"), "utf8");
    runInNewContext(engineSource, sandbox, { filename: "h112-ppt-template.js" });
    const engine = (sandbox.window as { TopkeyPptxTemplateH112: {
      build: (report: unknown, options: unknown) => Promise<{ blob: Blob; stats: { displaySlides: number; bytes: number } }>
    } }).TopkeyPptxTemplateH112;
    const templateBlob = new Blob([templateBytes], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
    const { blob, stats } = await engine.build(reportFor(sport), {
      sport, templateBlob,
      plan: {
        cover: { enabled: true }, summary: { enabled: true }, final: { enabled: true },
        champions: { enabled: false }, rankings: { enabled: true }, results: { enabled: true },
        prizes: { enabled: false }, finance: { enabled: false }, thanks: { enabled: true }
      }
    });

    expect(blob.size).toBeGreaterThan(6000);
    expect(stats.bytes).toBe(blob.size);
    const output = await JSZip.loadAsync(await blob.arrayBuffer());
    const presentation = parse(await output.file("ppt/presentation.xml")!.async("string"));
    const relationships = parse(await output.file("ppt/_rels/presentation.xml.rels")!.async("string"));
    const contentTypes = parse(await output.file("[Content_Types].xml")!.async("string"));
    const rels = Array.from(relationships.getElementsByTagNameNS(REL, "Relationship"));
    const slideIds = Array.from(presentation.getElementsByTagNameNS(P, "sldId"));
    expect(slideIds.length).toBe(stats.displaySlides);
    expect(slideIds.length).toBeGreaterThan(6);

    for (const slideId of slideIds) {
      const relId = slideId.getAttributeNS(R, "id");
      const rel = rels.find(item => item.getAttribute("Id") === relId);
      expect(rel, `missing presentation relationship ${relId}`).toBeTruthy();
      const target = rel!.getAttribute("Target")!;
      expect(target).toMatch(/^slides\/slide\\d+\\.xml$/);
      const slidePath = `ppt/${target}`;
      const slideFile = output.file(slidePath);
      expect(slideFile, `missing referenced slide ${slidePath}`).toBeTruthy();
      const slideXml = await slideFile!.async("string");
      const slideDoc = parse(slideXml);
      expect(slideDoc.getElementsByTagNameNS(P, "spTree").length).toBe(1);
      expect(slideDoc.getElementsByTagName("parsererror").length).toBe(0);
      const override = Array.from(contentTypes.getElementsByTagNameNS(CT, "Override"))
        .find(item => item.getAttribute("PartName") === `/${slidePath}`);
      expect(override, `missing content type for ${slidePath}`).toBeTruthy();
    }

    // Reloading the generated archive must succeed and retain every active slide part.
    const reloaded = await JSZip.loadAsync(await output.generateAsync({ type: "uint8array" }));
    expect(reloaded.file("ppt/presentation.xml")).toBeTruthy();
    expect(reloaded.file("ppt/_rels/presentation.xml.rels")).toBeTruthy();
  });
});
