import type { Item, ProjectType } from "@/types";

export interface BriefSectionDef {
  id: string;
  title: string;
  categories: string[];
}

const WEBSITE_SECTIONS: BriefSectionDef[] = [
  { id: "scope", title: "Scope and pages", categories: ["project_type", "pages", "site_scope"] },
  {
    id: "features",
    title: "Features and exclusions",
    categories: ["feature", "contact_form", "blog", "login", "user_registration"],
  },
  { id: "timeline", title: "Timeline and deadline", categories: ["deadline", "timeline"] },
  { id: "budget", title: "Budget", categories: ["budget"] },
  {
    id: "tech",
    title: "Technology and hosting",
    categories: ["hosting", "payment_gateway", "technology", "online_payment"],
  },
  { id: "design", title: "Design", categories: ["design", "style"] },
  { id: "assets", title: "Content and assets", categories: ["assets", "logo", "photos", "content"] },
  { id: "dod", title: "Definition of done", categories: ["definition_of_done"] },
];

const ECOMMERCE_SECTIONS: BriefSectionDef[] = [
  { id: "scope", title: "Store scope & catalog", categories: ["project_type", "product_count", "pages"] },
  {
    id: "features",
    title: "Features and exclusions",
    categories: ["feature", "cart", "checkout", "login", "user_registration"],
  },
  { id: "timeline", title: "Timeline and deadline", categories: ["deadline", "timeline"] },
  { id: "budget", title: "Budget", categories: ["budget"] },
  {
    id: "tech",
    title: "Payments & hosting",
    categories: ["payment_gateway", "online_payment", "hosting", "technology"],
  },
  { id: "assets", title: "Product photos & assets", categories: ["assets", "photos", "logo", "content"] },
  { id: "dod", title: "Definition of done", categories: ["definition_of_done"] },
];

const MOBILE_SECTIONS: BriefSectionDef[] = [
  { id: "scope", title: "Platforms & screens", categories: ["project_type", "platforms", "pages"] },
  {
    id: "features",
    title: "Features and exclusions",
    categories: ["feature", "push_notifications", "login", "user_registration"],
  },
  { id: "timeline", title: "Timeline and deadline", categories: ["deadline", "timeline"] },
  { id: "budget", title: "Budget", categories: ["budget"] },
  { id: "tech", title: "Backend & store release", categories: ["hosting", "technology", "payment_gateway"] },
  { id: "assets", title: "Brand & store assets", categories: ["assets", "logo", "design"] },
  { id: "dod", title: "Definition of done", categories: ["definition_of_done"] },
];

const UIUX_SECTIONS: BriefSectionDef[] = [
  { id: "scope", title: "Deliverables & screens", categories: ["project_type", "pages", "screens"] },
  { id: "design", title: "Visual direction & modes", categories: ["design", "style", "feature"] },
  { id: "timeline", title: "Timeline and deadline", categories: ["deadline", "timeline"] },
  { id: "budget", title: "Budget", categories: ["budget"] },
  { id: "assets", title: "Brand guidelines & assets", categories: ["assets", "logo", "content"] },
  { id: "dod", title: "Definition of done", categories: ["definition_of_done"] },
];

export function getBriefSections(projectType: ProjectType): BriefSectionDef[] {
  switch (projectType) {
    case "E-commerce":
      return ECOMMERCE_SECTIONS;
    case "Mobile App":
      return MOBILE_SECTIONS;
    case "UI/UX":
      return UIUX_SECTIONS;
    default:
      return WEBSITE_SECTIONS;
  }
}

export function isItemApprovedScope(item: Item): boolean {
  return (
    item.approvalState === "approved" &&
    item.status !== "Explicitly Rejected" &&
    item.status !== "Conditional" &&
    String(item.value).trim() !== "" &&
    String(item.value) !== "To be confirmed"
  );
}

export function isItemApprovedExclusion(item: Item): boolean {
  return item.approvalState === "rejected" || item.status === "Explicitly Rejected";
}

export function isSectionFilled(section: BriefSectionDef, items: Item[]): boolean {
  const matching = items.filter((i) => section.categories.includes(i.category));
  if (section.id === "features") {
    return matching.some((i) => isItemApprovedScope(i) || isItemApprovedExclusion(i));
  }
  return matching.some((i) => isItemApprovedScope(i));
}

export function computeBriefCoverage(
  items: Item[],
  projectType: ProjectType,
): {
  filled: number;
  total: number;
  percent: number;
  awaitingApproval: number;
} {
  const sections = getBriefSections(projectType);
  const filled = sections.filter((s) => isSectionFilled(s, items)).length;
  const total = sections.length;
  const percent = total === 0 ? 0 : Math.round((filled / total) * 100);
  const awaitingApproval = items.filter(
    (i) => i.status === "Confirmed" && i.approvalState === "pending",
  ).length;
  return { filled, total, percent, awaitingApproval };
}
