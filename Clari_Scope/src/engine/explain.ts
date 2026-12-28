import type { BlockLevel, Item, ProjectType } from "@/types";
import { candidateMeanings } from "./ambiguity";
import { questions } from "./questions";

export interface ItemExplanation {
  why: string;
  ask?: string;
  impact?: {
    level: BlockLevel;
    label: "Blocks Quote" | "Blocks Design-Dev" | "Nice to know";
    whyItMatters: string;
  };
  howToResolve: string;
}

function impactLabel(level: BlockLevel): "Blocks Quote" | "Blocks Design-Dev" | "Nice to know" {
  if (level === "blocks_quote") return "Blocks Quote";
  if (level === "blocks_design_dev") return "Blocks Design-Dev";
  return "Nice to know";
}

export function explainItem(item: Item, template: ProjectType): ItemExplanation {
  const q = questions([item], template)[0];
  const impact = q
    ? {
        level: q.blockLevel,
        label: impactLabel(q.blockLevel),
        whyItMatters: q.whyItMatters,
      }
    : undefined;

  if (item.status === "Unclear") {
    const meanings = candidateMeanings(item);
    const m1 = meanings[0] ?? "option A";
    const m2 = meanings[1] ?? "option B";
    const m3 = meanings[2] ?? "option C";
    const quote = item.quote ?? item.label;
    return {
      why: `The client wrote "${quote}", a vague term that can mean: ${m1}; ${m2}; ${m3}.`,
      ...(q ? { ask: q.text } : {}),
      ...(impact ? { impact } : {}),
      howToResolve: "Ask the client to pick a concrete meaning or confirm in Ambiguity Radar.",
    };
  }

  if (item.status === "Missing") {
    const field = item.label || item.category.replaceAll("_", " ");
    return {
      why: `Your ${template} template needs ${field}, but the request never mentions it. Nothing was assumed.`,
      ...(q ? { ask: q.text } : {}),
      ...(impact ? { impact } : {}),
      howToResolve: "Ask the client for this detail, or supply a confirmed value before approving.",
    };
  }

  if (item.status === "Conditional") {
    return {
      why: `This item depends on an unresolved condition ("${item.quote ?? item.label}") and is excluded from confirmed scope.`,
      ...(q ? { ask: q.text } : {}),
      ...(impact ? { impact } : {}),
      howToResolve: "Confirm with the client whether this condition applies to the current phase.",
    };
  }

  if (item.status === "Explicitly Rejected") {
    return {
      why: `The client explicitly declined this ("${item.quote ?? item.label}"). It stays in Explicit Exclusions.`,
      howToResolve: "Keep excluded unless the client reverses this decision in a later reply.",
    };
  }

  if (item.status === "Conflict Detected") {
    return {
      why: `Two statements in the request contradict each other around "${item.label}".`,
      ...(q ? { ask: q.text } : {}),
      ...(impact ? { impact } : {}),
      howToResolve: "Ask the client which statement is final before approving into scope.",
    };
  }

  // Confirmed
  return {
    why: "Stated by the client. Not yet approved.",
    howToResolve:
      item.approvalState === "approved"
        ? "Approved into active scope."
        : "Review the verbatim quote and click Approve to move into active scope.",
  };
}
