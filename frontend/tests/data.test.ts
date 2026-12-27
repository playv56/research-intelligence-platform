import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEMO_REPORTS, reportLogo, sixPillarReport } from "../src/data/reports";
import { cleanText, isArabic } from "../src/lib/text";

const source = (id: string) =>
  readFileSync(`../backend/demo/sources/${id}.md`, "utf8").replace(/\s+/g, " ");

describe("demo reports", () => {
  it("has eleven reports on reserved domains", () => {
    expect(DEMO_REPORTS).toHaveLength(11);
    for (const report of DEMO_REPORTS) expect(report.domain).toMatch(/\.example$/);
  });

  it.each(DEMO_REPORTS.map((report) => [report.id, report] as const))(
    "%s matches its PDF source",
    (id, report) => {
      expect(existsSync(`../backend/demo/reports/${id}.pdf`)).toBe(true);
      expect(existsSync(`public${reportLogo(id)}`)).toBe(true);
      const text = source(id);
      expect(text).toContain(report.title);
      expect(text).toContain(report.organization);
      for (const metric of sixPillarReport(id)!["2_baselines_and_metrics"]) {
        const value = metric.national_value.replace("%", "");
        expect(text, metric.indicator_name).toContain(value);
      }
    },
  );
});

describe("text", () => {
  it("removes Markdown and LaTeX marks", () => {
    expect(cleanText("## **Score** $52.40$ \\approx `52`")).toBe("Score 52.40 ≈ 52");
    expect(cleanText(undefined)).toBe("");
  });

  it("recognises Arabic", () => {
    expect(isArabic("الابتكار (Innovation)")).toBe(true);
    expect(isArabic("Innovation")).toBe(false);
  });
});
