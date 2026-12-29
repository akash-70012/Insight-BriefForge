import type { Item, ProjectType } from "@/types";
import {
  getBriefSections,
  isItemApprovedExclusion,
  isItemApprovedScope,
  type BriefSectionDef,
} from "./briefSections";

export function buildBriefSummarySentence(items: Item[], projectType: ProjectType): string {
  const approved = items.filter(isItemApprovedScope);
  const exclusions = items.filter(isItemApprovedExclusion);

  const featureLabels = approved
    .filter((i) => !["project_type", "deadline", "timeline", "budget"].includes(i.category))
    .map((i) => String(i.value || i.label));

  const deadlineItem = approved.find((i) => i.category === "deadline" || i.category === "timeline");
  const budgetItem = approved.find((i) => i.category === "budget");

  const featuresText = featureLabels.length ? featureLabels.join(", ") : "core requirements";
  const deadlineText = deadlineItem ? String(deadlineItem.value) : "To be confirmed";
  const budgetText = budgetItem ? String(budgetItem.value) : "To be confirmed";
  const excludedText = exclusions.length ? exclusions.map((i) => i.label).join(", ") : "none";

  return `Build a ${projectType} with ${featuresText}. Deadline: ${deadlineText}. Budget: ${budgetText}. Excluded: ${excludedText}.`;
}

export function groupChecklistItems(items: Item[]): {
  approved: Item[];
  rejected: Item[];
  open: Item[];
} {
  const approved = items.filter(isItemApprovedScope);
  const rejected = items.filter(isItemApprovedExclusion);
  const open = items.filter((i) => !isItemApprovedScope(i) && !isItemApprovedExclusion(i));
  return { approved, rejected, open };
}

export function buildBriefAndChecklistMarkdown({
  title,
  objectives,
  projectType,
  items,
}: {
  title: string;
  objectives: string;
  projectType: ProjectType;
  items: Item[];
}): string {
  const sections: BriefSectionDef[] = getBriefSections(projectType);
  const summary = buildBriefSummarySentence(items, projectType);
  const { approved, rejected, open } = groupChecklistItems(items);

  const lines: string[] = [
    `# ${title.trim() || `${projectType} Project Brief`}`,
    "",
    objectives.trim() ? `**Objectives:** ${objectives.trim()}\n` : "",
    `## Summary`,
    summary,
    "",
    `## Brief Sections`,
  ];

  for (const sec of sections) {
    const secItems = items.filter((i) => sec.categories.includes(i.category));
    const secApproved = secItems.filter(isItemApprovedScope);
    const secStated = secItems.filter((i) => i.status === "Confirmed" && i.approvalState === "pending");
    lines.push(`### ${sec.title}`);
    if (secApproved.length) {
      for (const item of secApproved) {
        lines.push(`- [x] **${item.label}:** ${String(item.value)}${item.quote ? ` — "${item.quote}"` : ""}`);
      }
    } else if (secStated.length) {
      for (const item of secStated) {
        lines.push(`- [ ] **${item.label} (Awaiting approval):** ${String(item.value)}${item.quote ? ` — "${item.quote}"` : ""}`);
      }
    } else {
      lines.push(`- [ ] To be confirmed`);
    }
    lines.push("");
  }

  lines.push(`## Checklist`);
  lines.push(`### Approved (${approved.length})`);
  if (approved.length === 0) lines.push(`- None yet`);
  for (const i of approved) {
    lines.push(`- [x] ${i.label}: ${String(i.value)}${i.quote ? ` ("${i.quote}")` : ""}`);
  }
  lines.push("");

  lines.push(`### Still Open (${open.length})`);
  if (open.length === 0) lines.push(`- None`);
  for (const i of open) {
    lines.push(`- [ ] ${i.label} [${i.status}]${i.quote ? ` ("${i.quote}")` : " (To be confirmed)"}`);
  }
  lines.push("");

  lines.push(`### Rejected / Exclusions (${rejected.length})`);
  if (rejected.length === 0) lines.push(`- None`);
  for (const i of rejected) {
    lines.push(`- ~~${i.label}~~${i.quote ? ` ("${i.quote}")` : ""}`);
  }

  return lines.filter((l) => l !== undefined).join("\n");
}
