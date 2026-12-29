import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Printer,
  CircleHelp,
  Search,
  X,
  Clock,
  Pencil,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { useProject } from "@/store";
import type { Item } from "@/types";
import { readiness } from "@/engine/readiness";
import { computeBriefCoverage, getBriefSections, isItemApprovedScope } from "./briefSections";
import {
  buildBriefAndChecklistMarkdown,
  buildBriefSummarySentence,
  groupChecklistItems,
} from "./briefBuilder";
import { StatusBadge } from "./status";
import { Chip, GlassCard, GradientButton, OutlineButton } from "@/components/design-system";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type ChecklistFilter = "all" | "approved" | "rejected" | "open";

export function BriefAndChecklist({
  onJumpToEvidence,
  onSupplyMissing,
}: {
  onJumpToEvidence: (itemId: string) => void;
  onSupplyMissing: (item: Item) => void;
}) {
  const { state, approve, reject, pending, edit } = useProject();
  const [docTitle, setDocTitle] = useState(`${state.projectType} Project Brief`);
  const [objectives, setObjectives] = useState("");
  const [filter, setFilter] = useState<ChecklistFilter>("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");

  const coverage = useMemo(
    () => computeBriefCoverage(state.items, state.projectType),
    [state.items, state.projectType],
  );
  const report = useMemo(
    () => readiness(state.items, state.projectType),
    [state.items, state.projectType],
  );
  const sections = useMemo(() => getBriefSections(state.projectType), [state.projectType]);
  const summarySentence = useMemo(
    () => buildBriefSummarySentence(state.items, state.projectType),
    [state.items, state.projectType],
  );
  const grouped = useMemo(() => groupChecklistItems(state.items), [state.items]);

  const totalDecisions = grouped.approved.length + grouped.rejected.length + grouped.open.length;
  const approvedPct = totalDecisions ? (grouped.approved.length / totalDecisions) * 100 : 0;
  const rejectedPct = totalDecisions ? (grouped.rejected.length / totalDecisions) * 100 : 0;
  const openPct = totalDecisions ? (grouped.open.length / totalDecisions) * 100 : 0;

  const filterList = (list: Item[]) => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        String(i.value).toLowerCase().includes(q) ||
        (i.quote ?? "").toLowerCase().includes(q),
    );
  };

  const md = buildBriefAndChecklistMarkdown({
    title: docTitle,
    objectives,
    projectType: state.projectType,
    items: state.items,
  });

  const handleCopyMd = async () => {
    try {
      await navigator.clipboard.writeText(md);
      toast.success("Brief & Checklist Markdown copied.");
    } catch {
      toast.error("Clipboard unavailable.");
    }
  };

  const handleDownloadMd = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `insight-brief-${dateStr}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="text-xs text-muted-foreground">
          Only <span className="font-semibold text-foreground">approved</span> items enter active
          scope.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GradientButton size="sm" onClick={handleCopyMd}>
            <Copy size={13} /> Copy Markdown
          </GradientButton>
          <OutlineButton size="sm" onClick={handleDownloadMd}>
            <Download size={13} /> Download .md
          </OutlineButton>
          <OutlineButton
            size="sm"
            onClick={() => window.print()}
            title="Uses your browser's print dialog to save an A4 PDF"
          >
            <Printer size={13} /> Export as PDF
          </OutlineButton>
        </div>
      </div>

      {/* Top Summary Row: 3 compact stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Brief coverage */}
        <GlassCard className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Brief coverage</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 rounded-full no-print"
                  aria-label="About brief coverage"
                >
                  <CircleHelp size={13} />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="text-xs leading-relaxed">
                A progress meter for the brief. It is not the readiness verdict, which counts
                blockers.
              </PopoverContent>
            </Popover>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-foreground">
              {coverage.percent}%
            </span>
            <span className="text-xs text-muted-foreground">
              {coverage.filled} of {coverage.total} brief sections have approved details
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full btn-gradient transition-all duration-300"
              style={{ width: `${coverage.percent}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {coverage.awaitingApproval} stated by the client, awaiting approval
          </p>
        </GlassCard>

        {/* 2. Decisions */}
        <GlassCard className="p-4 space-y-2.5">
          <span className="eyebrow block">Decisions</span>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="text-emerald-600 dark:text-emerald-400">
              {grouped.approved.length} Approved
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              {grouped.rejected.length} Rejected
            </span>
            <span className="text-amber-600 dark:text-amber-400">{grouped.open.length} Open</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden flex">
            <div className="bg-emerald-500 h-full" style={{ width: `${approvedPct}%` }} />
            <div className="bg-rose-500 h-full" style={{ width: `${rejectedPct}%` }} />
            <div className="bg-amber-400 h-full" style={{ width: `${openPct}%` }} />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {totalDecisions} total tracked requirements
          </p>
        </GlassCard>

        {/* 3. Readiness (never uses a percentage) */}
        <GlassCard className="p-4 space-y-2">
          <span className="eyebrow block">Readiness</span>
          <div className="font-display text-lg font-bold text-foreground">{report.verdict}</div>
          <p className="text-xs text-muted-foreground">{report.designMessage}</p>
          <button
            type="button"
            onClick={() => onJumpToEvidence(state.items[0]?.id ?? "")}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 no-print cursor-pointer"
          >
            View in Evidence <ArrowUpRight size={12} />
          </button>
        </GlassCard>
      </div>

      {/* Two columns: LEFT "What to build" (brief) | RIGHT "Checklist" */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT: What to build */}
        <section className="space-y-4" aria-label="What to build">
          <h2 className="font-display text-base font-bold text-foreground">What to build</h2>

          <GlassCard className="p-4 space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="brief-doc-title" className="text-[11px] font-semibold text-muted-foreground">
                Document title
              </label>
              <Input
                id="brief-doc-title"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="h-8 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="brief-objectives" className="text-[11px] font-semibold text-muted-foreground">
                Project objectives (optional)
              </label>
              <Input
                id="brief-objectives"
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                placeholder="Add high-level business goal or context…"
                className="h-8 text-xs"
              />
            </div>
            <p className="text-xs text-foreground/90 bg-muted/50 p-3 rounded-xl border border-border leading-relaxed">
              {summarySentence}
            </p>
          </GlassCard>

          <div className="space-y-3">
            {sections.map((sec) => {
              const secItems = state.items.filter((i) => sec.categories.includes(i.category));
              const approvedItems = secItems.filter(isItemApprovedScope);
              const statedPending = secItems.filter(
                (i) => i.status === "Confirmed" && i.approvalState === "pending",
              );
              const missingItem = secItems.find((i) => i.status === "Missing");

              return (
                <GlassCard key={sec.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-semibold text-xs text-foreground">
                      {sec.title}
                    </h3>
                    {approvedItems.length > 0 ? (
                      <span className="status-badge status-Confirmed">Approved</span>
                    ) : statedPending.length > 0 ? (
                      <span className="status-badge status-Unclear">Awaiting approval</span>
                    ) : (
                      <span className="status-badge status-Unclear">To be confirmed</span>
                    )}
                  </div>

                  {approvedItems.length > 0 ? (
                    <div className="space-y-1.5">
                      {approvedItems.map((item) => (
                        <div key={item.id} className="text-xs flex items-center justify-between gap-2">
                          {editingId === item.id ? (
                            <div className="flex gap-1.5 flex-1">
                              <Input
                                value={editVal}
                                onChange={(e) => setEditVal(e.target.value)}
                                className="h-7 text-xs"
                              />
                              <Button
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => {
                                  if (!editVal.trim()) return;
                                  edit(item.id, item.label, editVal.trim(), "Edited in Brief");
                                  setEditingId(null);
                                  toast.success("Updated brief value.");
                                }}
                              >
                                Save
                              </Button>
                            </div>
                          ) : (
                            <>
                              <span className="text-foreground">
                                <span className="font-medium">{item.label}:</span>{" "}
                                {String(item.value)}
                                {item.quote && (
                                  <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                                    “{item.quote}”
                                  </span>
                                )}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 no-print shrink-0"
                                aria-label={`Edit ${item.label}`}
                                onClick={() => {
                                  setEditingId(item.id);
                                  setEditVal(String(item.value));
                                }}
                              >
                                <Pencil size={11} />
                              </Button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : statedPending.length > 0 ? (
                    <div className="space-y-1 text-xs text-muted-foreground">
                      {statedPending.map((item) => (
                        <div key={item.id}>
                          <span className="font-medium">{item.label}:</span> {String(item.value)}
                          {item.quote && (
                            <span className="ml-2 font-mono text-[10px]">“{item.quote}”</span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 px-3 py-2 rounded-lg">
                      <span>To be confirmed</span>
                      {missingItem && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 text-[11px] no-print"
                          onClick={() => onSupplyMissing(missingItem)}
                        >
                          Supply value
                        </Button>
                      )}
                    </div>
                  )}
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* RIGHT: Checklist */}
        <section className="space-y-4" aria-label="Checklist">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-foreground">Checklist</h2>
            <div className="relative w-48 no-print">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter checklist…"
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 no-print">
            {(["all", "approved", "rejected", "open"] as const).map((f) => (
              <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
                <span className="capitalize">{f}</span>
              </Chip>
            ))}
          </div>

          {(
            [
              { key: "approved", title: "Approved", items: filterList(grouped.approved), cls: "text-emerald-600 dark:text-emerald-400" },
              { key: "open", title: "Still open", items: filterList(grouped.open), cls: "text-amber-600 dark:text-amber-400" },
              { key: "rejected", title: "Rejected (exclusions)", items: filterList(grouped.rejected), cls: "text-rose-600 dark:text-rose-400" },
            ] as const
          )
            .filter((g) => filter === "all" || filter === g.key)
            .map((g) => (
              <div key={g.key} className="space-y-2">
                <div className="sticky top-0 bg-background/90 backdrop-blur-sm py-1.5 border-b border-border flex items-center justify-between">
                  <h3 className={`font-display font-bold text-xs ${g.cls}`}>
                    {g.title} ({g.items.length})
                  </h3>
                </div>
                {g.items.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No items in {g.title.toLowerCase()}.</p>
                ) : (
                  g.items.map((item) => (
                    <GlassCard
                      key={item.id}
                      className="p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onJumpToEvidence(item.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-foreground truncate">{item.label}</span>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {item.quote ? `“${item.quote}”` : "To be confirmed"}
                        </p>
                      </button>
                      <div className="flex items-center gap-1 no-print shrink-0">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          aria-label={`Approve ${item.label}`}
                          onClick={() => {
                            if (item.status === "Missing" && item.value === "To be confirmed") {
                              onSupplyMissing(item);
                              return;
                            }
                            approve(item.id);
                            toast.success(`Approved "${item.label}".`);
                          }}
                        >
                          <Check size={13} className="text-emerald-600" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          aria-label={`Reject ${item.label}`}
                          onClick={() => {
                            reject(item.id);
                            toast.success(`Rejected "${item.label}".`);
                          }}
                        >
                          <X size={13} className="text-rose-600" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          aria-label={`Mark ${item.label} pending`}
                          onClick={() => {
                            pending(item.id);
                            toast.success(`Marked "${item.label}" pending.`);
                          }}
                        >
                          <Clock size={13} />
                        </Button>
                      </div>
                    </GlassCard>
                  ))
                )}
              </div>
            ))}
        </section>
      </div>
    </div>
  );
}
