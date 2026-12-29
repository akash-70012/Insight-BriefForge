import { useState } from "react";
import {
  ArrowRight,
  CircleHelp,
  ShieldCheck,
  Check,
  X,
  Pencil,
  Clock,
  MessageCircleQuestion,
  TriangleAlert,
  CheckCircle2,
  ScanSearch,
  Scale,
  History as HistoryIcon,
  ClipboardCheck,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Chip, GlassCard, GradientButton, OutlineButton } from "@/components/design-system";
import { EmptyState } from "@/components/empty-state";
import { useProject } from "@/store";
import { statuses, type Item } from "@/types";
import { readiness } from "@/engine/readiness";
import { explainItem } from "@/engine/explain";
import { assertSubstring } from "@/engine/extract";
import { getSourceText } from "@/engine/source";
import { StatusBadge, jump } from "./status";
import { Evidence } from "./evidence";
import { AmbiguityRadar } from "./ambiguity-radar";
import { LivingBrief } from "./living-brief";
import { Timeline } from "./timeline";
import { BriefAndChecklist } from "./brief-checklist";

type PrimarySection = "evidence" | "decisions" | "brief_checklist" | "history";
type EvidenceSubTab = "lens" | "radar";
type DecisionsSubTab = "all" | "in_scope" | "pending" | "excluded" | "conflicts" | "duplicates";
type HistorySubTab = "timeline" | "brief";

function matchesDecisionFilter(
  item: Item,
  filter: DecisionsSubTab,
  duplicateIds: Set<string>,
): boolean {
  if (filter === "all") return true;
  if (filter === "in_scope")
    return item.approvalState === "approved" && item.status !== "Explicitly Rejected";
  if (filter === "excluded")
    return item.approvalState === "rejected" || item.status === "Explicitly Rejected";
  if (filter === "conflicts") return item.status === "Conflict Detected";
  if (filter === "duplicates") return duplicateIds.has(item.id);
  return (
    (item.approvalState === "pending" || item.approvalState === "needs_clarification") &&
    item.status !== "Explicitly Rejected"
  );
}

export function Review({
  onAsk,
  onNewRequest,
}: {
  onAsk: () => void;
  onNewRequest?: (() => void) | undefined;
}) {
  const { state, approve, reject, clarify, pending, edit } = useProject();
  const [section, setSection] = useState<PrimarySection>("evidence");
  const [evidenceSub, setEvidenceSub] = useState<EvidenceSubTab>("lens");
  const [decisionsSub, setDecisionsSub] = useState<DecisionsSubTab>("pending");
  const [historySub, setHistorySub] = useState<HistorySubTab>("timeline");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editValue, setEditValue] = useState("");
  const [supplyItem, setSupplyItem] = useState<Item | null>(null);
  const [supplyValue, setSupplyValue] = useState("");
  const [density, setDensity] = useState<"compact" | "comfortable">(() => {
    if (typeof window === "undefined") return "compact";
    try {
      const saved = window.localStorage.getItem("insight.decisions.density");
      return saved === "comfortable" ? "comfortable" : "compact";
    } catch {
      return "compact";
    }
  });
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleDensity = (next: "compact" | "comfortable") => {
    setDensity(next);
    try {
      window.localStorage.setItem("insight.decisions.density", next);
    } catch {
      // ignore
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const report = readiness(state.items, state.projectType);
  const source = getSourceText(state, 1);
  if (!source) return null;

  // Identify any items sharing the same normalized label (for Duplicates sub-tab)
  const labelCounts = new Map<string, number>();
  for (const item of state.items) {
    const key = item.label.trim().toLowerCase();
    labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
  }
  const duplicateIds = new Set(
    state.items
      .filter((i) => (labelCounts.get(i.label.trim().toLowerCase()) ?? 0) > 1)
      .map((i) => i.id),
  );

  const isReady = report.verdict.startsWith("Ready");

  const startEdit = (item: Item) => {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditValue(item.value === "To be confirmed" ? "" : String(item.value));
  };

  const saveEdit = (item: Item) => {
    if (!editValue.trim()) {
      toast.error("Please enter a concrete value before saving.");
      return;
    }
    edit(item.id, editLabel, editValue.trim(), "Edited interpretation in Review");
    setEditingId(null);
    toast.success("Interpretation updated and logged.");
  };

  const jumpToCard = (itemId: string) => {
    setSection("evidence");
    setEvidenceSub("lens");
    setTimeout(() => jump(`card-${itemId}`), 60);
  };

  const decisionsTabs: { id: DecisionsSubTab; label: string; count: number }[] = [
    {
      id: "in_scope",
      label: "In scope",
      count: state.items.filter((i) => matchesDecisionFilter(i, "in_scope", duplicateIds)).length,
    },
    {
      id: "pending",
      label: "Pending",
      count: state.items.filter((i) => matchesDecisionFilter(i, "pending", duplicateIds)).length,
    },
    {
      id: "excluded",
      label: "Excluded",
      count: state.items.filter((i) => matchesDecisionFilter(i, "excluded", duplicateIds)).length,
    },
    {
      id: "conflicts",
      label: "Conflicts",
      count: state.items.filter((i) => matchesDecisionFilter(i, "conflicts", duplicateIds)).length,
    },
    {
      id: "duplicates",
      label: "Duplicates",
      count: duplicateIds.size,
    },
    { id: "all", label: "All", count: state.items.length },
  ];

  const renderRequirementCards = (itemsToShow: Item[], emptyTitle: string, emptyDesc: string) => {
    if (itemsToShow.length === 0) {
      return (
        <EmptyState
          title={emptyTitle}
          description={emptyDesc}
          action={
            onNewRequest ? (
              <OutlineButton size="sm" onClick={onNewRequest}>
                + New request
              </OutlineButton>
            ) : undefined
          }
        />
      );
    }

    return statuses.map((status) => {
      const group = itemsToShow.filter((i) => i.status === status);
      if (!group.length) return null;
      return (
        <div key={status} className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {status}
            </h2>
            <span className="provenance">{group.length} ITEMS</span>
          </div>
          {group.map((item) => {
            const sourceText = getSourceText(state, item.sourceVersion)?.text ?? "";
            const verified = assertSubstring(item, sourceText);
            const isMissingUnfilled =
              item.status === "Missing" &&
              (item.value === "To be confirmed" || !String(item.value).trim());
            const isEditing = editingId === item.id;

            return (
              <article
                id={`card-${item.id}`}
                key={item.id}
                className={`requirement requirement-${item.status.replaceAll(" ", "-")}`}
                tabIndex={0}
                aria-label={`${item.label}, ${item.status}`}
                onClick={() => item.quote && jump(`evidence-${item.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && item.quote) jump(`evidence-${item.id}`);
                }}
              >
                <div className="flex justify-between gap-3 items-start flex-wrap">
                  <h3 className="font-display font-semibold text-sm text-foreground">
                    {item.label}
                    {item.value !== item.label && item.value !== "To be confirmed" && (
                      <span className="text-xs text-muted-foreground font-normal ml-2">
                        ({String(item.value)})
                      </span>
                    )}
                  </h3>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      title={
                        item.status === "Confirmed"
                          ? "Confirmed means explicitly stated by the client, not agreed. Approve it to put it in scope."
                          : undefined
                      }
                    >
                      <StatusBadge status={item.status} />
                    </span>
                    <span className="status-badge">{item.approvalState.replaceAll("_", " ")}</span>
                  </div>
                </div>

                <div className="eyebrow mt-2">{item.category.replaceAll("_", " ")}</div>

                <blockquote className="quote">
                  {item.quote ? `“${item.quote}”` : String(item.value)}
                </blockquote>

                {item.proposedResolution && (
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 mb-2">
                    Proposed meaning: {item.proposedResolution}
                  </p>
                )}

                {item.reason && (
                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    {item.reason}
                  </p>
                )}

                <div className="provenance">
                  {item.source.type} · v{item.sourceVersion} · {item.ruleId}
                  {item.startOffset !== null ? ` · [${item.startOffset}, ${item.endOffset})` : ""}
                </div>

                {item.quote && (
                  <p
                    className={`text-[11px] font-medium mt-2 ${
                      verified ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                    }`}
                  >
                    {verified ? "Quote verified ✓" : "Evidence mismatch — demoted to Unclear"}
                  </p>
                )}

                {(() => {
                  const exp = explainItem(item, state.projectType);
                  return (
                    <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-semibold text-foreground flex items-center gap-1.5">
                          <MessageCircleQuestion size={13} className="text-indigo-500" />
                          Comment
                        </span>
                        {exp.impact && <span className="status-badge">{exp.impact.label}</span>}
                      </div>
                      <p className="text-muted-foreground leading-relaxed">{exp.why}</p>
                      {exp.ask && (
                        <div className="flex items-start justify-between gap-2 pt-1 border-t border-border/60">
                          <span className="text-foreground/90 font-medium">{exp.ask}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-[10px] shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              void navigator.clipboard?.writeText(exp.ask ?? "");
                              toast.success("Copied question");
                            }}
                          >
                            Copy
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {isEditing ? (
                  <div
                    className="mt-3 pt-3 border-t border-border space-y-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap gap-2">
                      <Input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        placeholder="Label"
                        className="h-8 text-xs w-40 rounded-lg"
                        aria-label="Edit label"
                      />
                      <Input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder="Enter concrete value…"
                        className="h-8 text-xs flex-1 min-w-[140px] rounded-lg"
                        aria-label="Edit value"
                      />
                    </div>
                    <div className="flex gap-2">
                      <GradientButton size="sm" onClick={() => saveEdit(item)}>
                        Save
                      </GradientButton>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs rounded-xl"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="mt-3 pt-3 border-t border-border flex flex-wrap gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      size="sm"
                      variant={item.approvalState === "approved" ? "default" : "ghost"}
                      className={`h-8 text-xs px-3 rounded-xl font-medium ${
                        item.approvalState === "approved"
                          ? "btn-gradient text-white shadow-xs"
                          : "border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
                      }`}
                      title={
                        isMissingUnfilled
                          ? "Missing items need a value before approval — click to supply value"
                          : "Approve for active scope"
                      }
                      onClick={() => {
                        if (isMissingUnfilled) {
                          setSupplyItem(item);
                          setSupplyValue("");
                          return;
                        }
                        const prev = item.approvalState;
                        approve(item.id);
                        toast.success(`Approved "${item.label}".`, {
                          duration: 6000,
                          action: {
                            label: "Undo",
                            onClick: () => {
                              if (prev === "rejected") reject(item.id, "Undo approve");
                              else if (prev === "needs_clarification")
                                clarify(item.id, "Undo approve");
                              else pending(item.id, "Undo approve");
                            },
                          },
                        });
                      }}
                    >
                      <Check size={13} /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant={item.approvalState === "rejected" ? "destructive" : "ghost"}
                      className={`h-8 text-xs px-3 rounded-xl font-medium ${
                        item.approvalState === "rejected"
                          ? ""
                          : "border border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10"
                      }`}
                      onClick={() => {
                        const prev = item.approvalState;
                        reject(item.id);
                        toast.success(`Moved "${item.label}" to Explicit Exclusions.`, {
                          duration: 6000,
                          action: {
                            label: "Undo",
                            onClick: () => {
                              if (prev === "approved") approve(item.id, "Undo reject");
                              else if (prev === "needs_clarification")
                                clarify(item.id, "Undo reject");
                              else pending(item.id, "Undo reject");
                            },
                          },
                        });
                      }}
                    >
                      <X size={13} /> Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs px-3 rounded-xl border border-border hover:bg-muted/70"
                      onClick={() => startEdit(item)}
                    >
                      <Pencil size={13} /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant={item.approvalState === "needs_clarification" ? "secondary" : "ghost"}
                      className="h-8 text-xs px-3 rounded-xl border border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
                      onClick={() => {
                        const prev = item.approvalState;
                        clarify(item.id);
                        toast.success(`Marked "${item.label}" for clarification.`, {
                          duration: 6000,
                          action: {
                            label: "Undo",
                            onClick: () => {
                              if (prev === "approved") approve(item.id, "Undo clarify");
                              else if (prev === "rejected") reject(item.id, "Undo clarify");
                              else pending(item.id, "Undo clarify");
                            },
                          },
                        });
                      }}
                    >
                      <MessageCircleQuestion size={13} /> Clarify
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs px-3 rounded-xl border border-border text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        pending(item.id);
                        toast.success(`Marked "${item.label}" pending.`);
                      }}
                    >
                      <Clock size={13} /> Pending
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      );
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow mb-1.5">Step 03 / Review</div>
          <h1 className="page-title">Evidence Lens</h1>
        </div>
        <GradientButton onClick={onAsk}>
          Client questions
          <ArrowRight size={15} />
        </GradientButton>
      </div>

      {/* Phase 1: Two equal square-ish boxes (Scope Readiness + Original Request) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <GlassCard
          className={`p-5 sm:p-6 border flex flex-col justify-between lg:aspect-square lg:max-h-[440px] overflow-y-auto ${
            isReady
              ? "border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 via-card/80 to-cyan-500/10"
              : "border-amber-500/35 bg-gradient-to-br from-amber-500/10 via-card/80 to-rose-500/10"
          }`}
          aria-label="Readiness"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Scope readiness</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 rounded-full"
                    aria-label="How is this calculated?"
                  >
                    <CircleHelp size={14} />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="text-xs leading-relaxed">
                  Blockers = unresolved Blocks-Quote topics, counted once each, plus open
                  conflicts. Ready also requires every Confirmed item to be approved via the Human
                  Approval Gate. Confirmed means explicitly stated by the client, not agreed.
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex items-center gap-2.5">
              {isReady ? (
                <CheckCircle2
                  size={24}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <TriangleAlert
                  size={24}
                  className="text-amber-600 dark:text-amber-400 shrink-0"
                  aria-hidden="true"
                />
              )}
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {report.verdict}
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">{report.designMessage}</p>
          </div>

          <div className="pt-4 border-t border-border/60 space-y-3">
            <div>
              <div className="eyebrow mb-2">Quote blockers</div>
              <div className="flex flex-wrap gap-1.5">
                {report.blockers.map((q) => (
                  <Chip
                    key={q.id}
                    onClick={() =>
                      jumpToCard(
                        q.itemIds.find(
                          (id) => state.items.find((i) => i.id === id)?.status === "Missing",
                        ) ??
                          q.itemIds[0] ??
                          "",
                      )
                    }
                  >
                    {q.topic.replaceAll("_", " ")}
                  </Chip>
                ))}
                {report.conflicts.map((i) => (
                  <Chip key={i.id} onClick={() => jumpToCard(i.id)}>
                    {i.label}
                  </Chip>
                ))}
                {!report.blockers.length && !report.conflicts.length && (
                  <span className="text-xs text-muted-foreground">No unresolved quote topics</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck size={14} className="text-indigo-500 shrink-0" />
              <span>{report.pending} Confirmed items awaiting human approval</span>
            </div>
          </div>
        </GlassCard>

        <div className="lg:aspect-square lg:max-h-[440px] flex flex-col min-h-0">
          <Evidence source={source} items={state.items} />
        </div>
      </div>

      {/* Status Counts */}
      <div className="flex flex-wrap items-center gap-2" aria-label="Requirement counts">
        {statuses
          .filter((s) => state.items.some((i) => i.status === s))
          .map((status) => (
            <StatusBadge
              key={status}
              status={status}
              count={state.items.filter((i) => i.status === status).length}
            />
          ))}
        {(() => {
          const rejectedCount = state.items.filter(
            (i) => i.approvalState === "rejected" || i.status === "Explicitly Rejected",
          ).length;
          if (!rejectedCount) return null;
          return (
            <button
              type="button"
              onClick={() => {
                setSection("decisions");
                setDecisionsSub("excluded");
              }}
              className="status-badge status-Explicitly-Rejected cursor-pointer hover:brightness-95 transition-all"
              title="View all rejected / excluded items"
            >
              <X size={12} aria-hidden="true" />
              <span>{rejectedCount} Rejected (view)</span>
            </button>
          );
        })()}
      </div>

      {/* Level 1: Primary Segmented Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div
          className="inline-flex p-1 rounded-2xl border border-border bg-muted/60 backdrop-blur-sm self-start"
          role="tablist"
          aria-label="Review sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === "evidence"}
            onClick={() => setSection("evidence")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              section === "evidence"
                ? "btn-gradient text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ScanSearch size={14} />
            Evidence
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === "decisions"}
            onClick={() => setSection("decisions")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              section === "decisions"
                ? "btn-gradient text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Scale size={14} />
            Decisions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === "brief_checklist"}
            onClick={() => setSection("brief_checklist")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              section === "brief_checklist"
                ? "btn-gradient text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ClipboardCheck size={14} />
            Brief &amp; Checklist
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === "history"}
            onClick={() => setSection("history")}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              section === "history"
                ? "btn-gradient text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <HistoryIcon size={14} />
            History
          </button>
        </div>

        {/* Level 2 Sub-tabs */}
        {section === "evidence" && (
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Evidence sub-tabs">
            <Chip active={evidenceSub === "lens"} onClick={() => setEvidenceSub("lens")}>
              Lens
            </Chip>
            <Chip active={evidenceSub === "radar"} onClick={() => setEvidenceSub("radar")}>
              Radar ({report.counts.Unclear})
            </Chip>
          </div>
        )}

        {section === "decisions" && (
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Decisions sub-tabs">
            {decisionsTabs.map((dt) => (
              <Chip
                key={dt.id}
                active={decisionsSub === dt.id}
                onClick={() => setDecisionsSub(dt.id)}
              >
                {dt.label} ({dt.count})
              </Chip>
            ))}
          </div>
        )}

        {section === "history" && (
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="History sub-tabs">
            <Chip active={historySub === "timeline"} onClick={() => setHistorySub("timeline")}>
              Timeline ({state.decisionLog.length})
            </Chip>
            <Chip active={historySub === "brief"} onClick={() => setHistorySub("brief")}>
              Living Brief
            </Chip>
          </div>
        )}
      </div>

      {/* Active Content */}
      {section === "evidence" && evidenceSub === "lens" && (
        <section aria-label="Requirement cards" className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {renderRequirementCards(
            state.items,
            "No requirements extracted",
            "Paste a client request or try a sample to inspect requirements.",
          )}
        </section>
      )}

      {section === "evidence" && evidenceSub === "radar" && (
        <AmbiguityRadar onJumpToCard={jumpToCard} onNewRequest={onNewRequest} />
      )}

      {section === "decisions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Approve or reject here. Open any row for the full comment.
            </p>
            <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/50 p-1">
              <button
                type="button"
                onClick={() => toggleDensity("compact")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                  density === "compact"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Compact
              </button>
              <button
                type="button"
                onClick={() => toggleDensity("comfortable")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                  density === "comfortable"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Comfortable
              </button>
            </div>
          </div>

          {density === "comfortable" ? (
            renderRequirementCards(
              state.items.filter((i) => matchesDecisionFilter(i, decisionsSub, duplicateIds)),
              decisionsSub === "conflicts"
                ? "No conflicts detected"
                : decisionsSub === "duplicates"
                  ? "No duplicate items"
                  : "No items in this view",
              decisionsSub === "conflicts"
                ? "All statements in this brief are consistent with each other."
                : decisionsSub === "duplicates"
                  ? "No duplicate requirements were found across the extracted items."
                  : "Approve, reject, or clarify requirements in Evidence Lens to organize decisions here.",
            )
          ) : (
            <div className="space-y-2">
              {state.items
                .filter((i) => matchesDecisionFilter(i, decisionsSub, duplicateIds))
                .map((item, idx) => {
                  const isExpanded = expandedIds.has(item.id);
                  const isMissingUnfilled =
                    item.status === "Missing" &&
                    (item.value === "To be confirmed" || !String(item.value).trim());
                  const exp = explainItem(item, state.projectType);

                  return (
                    <GlassCard key={item.id} className="overflow-hidden">
                      <div className="min-h-[56px] px-3.5 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleExpand(item.id)}
                            aria-label={isExpanded ? `Collapse ${item.label}` : `Expand ${item.label}`}
                            className="p-1 rounded-lg hover:bg-muted cursor-pointer shrink-0"
                          >
                            {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          </button>
                          <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                            REQ-{String(idx + 1).padStart(3, "0")}
                          </span>
                          <StatusBadge status={item.status} />
                          <span className="font-medium text-xs text-foreground truncate">
                            {item.label}
                          </span>
                          {item.quote && (
                            <span className="hidden md:inline-block font-mono text-[11px] text-muted-foreground truncate max-w-[200px] bg-muted/60 px-2 py-0.5 rounded">
                              “{item.quote}”
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="status-badge">
                            {item.approvalState.replaceAll("_", " ")}
                          </span>
                          <Button
                            size="icon"
                            variant={item.approvalState === "approved" ? "default" : "ghost"}
                            className="h-7 w-7 rounded-lg"
                            aria-label={`Approve ${item.label}`}
                            onClick={() => {
                              if (isMissingUnfilled) {
                                setSupplyItem(item);
                                setSupplyValue("");
                                return;
                              }
                              approve(item.id);
                              toast.success(`Approved "${item.label}".`);
                            }}
                          >
                            <Check size={13} />
                          </Button>
                          <Button
                            size="icon"
                            variant={item.approvalState === "rejected" ? "destructive" : "ghost"}
                            className="h-7 w-7 rounded-lg"
                            aria-label={`Reject ${item.label}`}
                            onClick={() => {
                              reject(item.id);
                              toast.success(`Moved "${item.label}" to Explicit Exclusions.`);
                            }}
                          >
                            <X size={13} />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-lg"
                                aria-label={`More actions for ${item.label}`}
                              >
                                <MoreHorizontal size={13} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => startEdit(item)}>
                                <Pencil size={12} className="mr-2" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  clarify(item.id);
                                  toast.success(`Marked "${item.label}" for clarification.`);
                                }}
                              >
                                <MessageCircleQuestion size={12} className="mr-2" /> Clarify
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  pending(item.id);
                                  toast.success(`Marked "${item.label}" pending.`);
                                }}
                              >
                                <Clock size={12} className="mr-2" /> Pending
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-border/60 bg-muted/20 text-xs space-y-2">
                          {item.quote && <p className="italic text-foreground">“{item.quote}”</p>}
                          <p className="text-muted-foreground">{exp.why}</p>
                          <div className="provenance">
                            {item.source.type} · v{item.sourceVersion} · {item.ruleId}
                          </div>
                        </div>
                      )}
                    </GlassCard>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {section === "brief_checklist" && (
        <BriefAndChecklist
          onJumpToEvidence={jumpToCard}
          onSupplyMissing={(item) => {
            setSupplyItem(item);
            setSupplyValue("");
          }}
        />
      )}

      {section === "history" && historySub === "timeline" && (
        <Timeline onNewRequest={onNewRequest} />
      )}

      {section === "history" && historySub === "brief" && (
        <LivingBrief onJumpToEvidence={jumpToCard} />
      )}

      {/* Supply Value Dialog for Missing Items */}
      <Dialog
        open={Boolean(supplyItem)}
        onOpenChange={(open) => {
          if (!open) setSupplyItem(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Supply the value for “{supplyItem?.label}”</DialogTitle>
            <DialogDescription>
              Missing items need a value before approval. Your manual entry will be logged in the
              decision timeline (quote stays null).
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!supplyItem || !supplyValue.trim()) {
                toast.error("Please enter a concrete value.");
                return;
              }
              edit(
                supplyItem.id,
                supplyItem.label,
                supplyValue.trim(),
                "Supplied value before approval",
              );
              approve(supplyItem.id, "Approved after supplying value");
              toast.success(`Approved "${supplyItem.label}" with value "${supplyValue.trim()}".`);
              setSupplyItem(null);
            }}
            className="space-y-4"
          >
            <Input
              value={supplyValue}
              onChange={(e) => setSupplyValue(e.target.value)}
              placeholder="Enter concrete value (e.g. $5,000, 15 March, 5 pages)…"
              autoFocus
              required
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSupplyItem(null)}>
                Cancel
              </Button>
              <GradientButton type="submit" disabled={!supplyValue.trim()} size="md">
                Save &amp; Approve
              </GradientButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
