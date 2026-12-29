import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runFullCheck } from "@/engine/pipeline";
import { readiness } from "@/engine/readiness";
import { GOLDEN_SAMPLE } from "@/engine/debug-cases";
import { computeBriefCoverage, getBriefSections } from "@/ui/briefSections";
import {
  buildBriefAndChecklistMarkdown,
  buildBriefSummarySentence,
  groupChecklistItems,
} from "@/ui/briefBuilder";

describe("Brief & Checklist helpers", () => {
  it("computes 0% coverage when no items are approved and leaves readiness verdict unchanged", () => {
    const items = runFullCheck(GOLDEN_SAMPLE, "Website");
    const cov0 = computeBriefCoverage(items, "Website");
    expect(cov0.filled).toBe(0);
    expect(cov0.percent).toBe(0);
    expect(cov0.awaitingApproval).toBe(4);

    const beforeVerdict = readiness(items, "Website").verdict;
    expect(beforeVerdict).toBe("Not ready (5 blockers)");

    // Approve one Confirmed item
    const updated = items.map((i) =>
      i.status === "Confirmed" && i.label === "online payment"
        ? { ...i, approvalState: "approved" as const }
        : i,
    );
    const covPartial = computeBriefCoverage(updated, "Website");
    expect(covPartial.filled).toBeGreaterThan(0);
    expect(covPartial.percent).toBeGreaterThan(0);

    // Readiness verdict still counts blockers, never percentage
    expect(readiness(updated, "Website").verdict).toBe("Not ready (5 blockers)");
  });

  it("computes 100% coverage when every section has an approved item", () => {
    const sections = getBriefSections("Website");
    const items = sections.map((sec, idx) => ({
      id: `item-${idx}`,
      category: sec.categories[0] ?? "feature",
      status: "Confirmed" as const,
      label: sec.title,
      value: `Approved ${sec.title}`,
      quote: `quote ${idx}`,
      startOffset: 0,
      endOffset: 5,
      sourceVersion: 1,
      source: { type: "initial" as const },
      approvalState: "approved" as const,
      ruleId: "test",
      reason: "",
      history: [],
    }));
    const cov = computeBriefCoverage(items, "Website");
    expect(cov.filled).toBe(cov.total);
    expect(cov.percent).toBe(100);
  });

  it("never includes negated or conditional items in approved scope", () => {
    const items = runFullCheck(
      "We need a portfolio site. I do not want user registration. Add online payment if we decide to sell products.",
      "Website",
    );
    const approvedAll = items.map((i) => ({ ...i, approvalState: "approved" as const }));
    const summary = buildBriefSummarySentence(approvedAll, "Website");
    expect(summary).toContain("Excluded: user registration");
    expect(summary).not.toContain("online payment");

    const grouped = groupChecklistItems(items);
    expect(grouped.rejected.some((i) => i.status === "Explicitly Rejected")).toBe(true);

    const md = buildBriefAndChecklistMarkdown({
      title: "Test Brief",
      objectives: "",
      projectType: "Website",
      items,
    });
    expect(md).toContain("## Checklist");
    expect(md).toContain("### Rejected / Exclusions");
  });

  it("ensures readiness.ts does not import briefSections.ts", () => {
    const src = readFileSync(resolve(process.cwd(), "src/engine/readiness.ts"), "utf-8");
    expect(src).not.toContain("briefSections");
    expect(src).not.toContain("computeBriefCoverage");
  });
});
