import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Play,
  ShieldCheck,
  LockKeyhole,
  Monitor,
  CheckCircle2,
  TriangleAlert,
  Sparkles,
  ClipboardPaste,
  ScanSearch,
  Eye,
  MessageCircleQuestion,
  GitMerge,
  FileDown,
  Layers,
  UserCheck,
  History,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BrandLogo,
  FloatingBadge,
  GlassCard,
  GradientButton,
  GradientText,
  OutlineButton,
} from "@/components/design-system";
import { ThemeToggle } from "@/lib/theme";
import { Logo } from "@/components/logo";

export function Landing() {
  const [showOpening, setShowOpening] = useState(() => {
    if (typeof window === "undefined") return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      return !window.sessionStorage.getItem("insight.opening.seen");
    } catch {
      return false;
    }
  });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [infoModal, setInfoModal] = useState<"how" | "features" | null>(null);

  useEffect(() => {
    if (!showOpening) return;
    const dismiss = () => {
      try {
        window.sessionStorage.setItem("insight.opening.seen", "1");
      } catch {
        // ignore
      }
      setShowOpening(false);
    };
    const timer = setTimeout(dismiss, 1200);
    window.addEventListener("keydown", dismiss, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", dismiss);
    };
  }, [showOpening]);

  const handlePreviewMove = (e: MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 6).toFixed(2)), ry: Number((x * 6).toFixed(2)) });
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Opening Curtain Effect (once per session, skippable) */}
      <AnimatePresence>
        {showOpening && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center cursor-pointer"
            onClick={() => {
              try {
                window.sessionStorage.setItem("insight.opening.seen", "1");
              } catch {
                // ignore
              }
              setShowOpening(false);
            }}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            aria-hidden="true"
          >
            <motion.div
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#0B1030] via-[#1B1F6B] to-[#8B5CF6]"
              initial={{ x: 0 }}
              animate={{ x: "-100%" }}
              transition={{ delay: 0.55, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.div
              className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#0B1030] via-[#1B1F6B] to-[#22D3EE]"
              initial={{ x: 0 }}
              animate={{ x: "100%" }}
              transition={{ delay: 0.55, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.div
              className="relative z-10 rounded-2xl bg-white/95 px-6 py-4 shadow-2xl"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.05, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Logo size="lg" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Glass Navbar */}
      <header className="glass-header sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3">
          <Link
            to="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl shrink-0"
          >
            <BrandLogo size="sm" />
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground"
            aria-label="Landing navigation"
          >
            <button
              type="button"
              onClick={() => setInfoModal("how")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => setInfoModal("features")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Features
            </button>
            <Link to="/about" className="hover:text-foreground transition-colors">
              About
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <OutlineButton
              asChild
              size="sm"
              className="sm:h-9 sm:px-3.5 border-indigo-500/40 font-semibold"
            >
              <Link to="/admin">
                <ShieldCheck size={14} className="text-indigo-500 shrink-0" />
                <span className="hidden sm:inline">Admin Portal</span>
                <span className="sm:hidden">Admin</span>
              </Link>
            </OutlineButton>
            <ThemeToggle className="h-8 w-8 sm:h-9 sm:w-9" />
            <GradientButton asChild size="sm" className="sm:h-9 sm:px-4">
              <Link to="/client">
                Get started
                <ArrowRight size={14} />
              </Link>
            </GradientButton>
          </div>
        </div>
      </header>

      {/* Single-Screen Hero + 3D Preview */}
      <main className="flex-1 flex items-center relative overflow-hidden py-6 sm:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[380px] w-[760px] rounded-full opacity-30 blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 30% 40%, rgba(27,31,107,0.45), transparent 60%), radial-gradient(circle at 75% 50%, rgba(34,211,238,0.35), transparent 60%)",
          }}
        />

        <div className="relative max-w-[1200px] w-full mx-auto px-4 sm:px-6 grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-10 items-center">
          {/* Left: Headline + CTAs + Trust */}
          <div className="text-center lg:text-left space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              <Sparkles size={12} />
              Evidence-first requirement intake
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1]">
              {["Every", "requirement", "has"].map((word, idx) => (
                <motion.span
                  key={word}
                  className="inline-block mr-[0.25em]"
                  initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ delay: idx * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
              ))}
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.18, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <GradientText>evidence.</GradientText>
              </motion.span>
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Paste a client message. Insight separates what was stated from what was guessed, asks
              the right questions, and keeps every change on record.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <GradientButton asChild size="lg">
                <Link to="/client">
                  Get started
                  <ArrowRight size={16} />
                </Link>
              </GradientButton>
              <OutlineButton asChild size="lg">
                <Link to="/try" search={{ demo: true }}>
                  <Play size={15} className="text-indigo-600 dark:text-indigo-400" />
                  Watch 2-min demo
                </Link>
              </OutlineButton>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs">
              <Link
                to="/try"
                search={{ sample: "golden" }}
                className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline underline-offset-4"
              >
                Try a sample request <ArrowRight size={12} />
              </Link>
              <Link
                to="/about"
                className="md:hidden inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground"
              >
                How it works &amp; Features <ArrowRight size={12} />
              </Link>
            </div>

            {/* Trust Row */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Monitor size={13} className="text-indigo-500" />
                Runs in your browser
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-cyan-500" />
                No AI guessing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole size={13} className="text-violet-500" />
                Data stays on device
              </span>
            </div>
          </div>

          {/* Right: 3D Perspective Product Preview */}
          <div
            className="relative"
            style={{ perspective: "1200px" }}
            onMouseMove={handlePreviewMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            <div className="hidden sm:block absolute -top-4 -left-3 z-10">
              <FloatingBadge>
                <CheckCircle2 size={13} className="text-emerald-500" />
                <span>Quote verified: 4/4 match</span>
              </FloatingBadge>
            </div>
            <div
              className="hidden sm:block absolute -bottom-4 right-4 z-10"
              style={{ animationDelay: "1.4s" }}
            >
              <FloatingBadge>
                <ShieldCheck size={13} className="text-indigo-500" />
                <span>Human approval required</span>
              </FloatingBadge>
            </div>

            <GlassCard
              className="overflow-hidden text-left border border-indigo-500/20 transition-transform duration-200 ease-out"
              style={{
                boxShadow: "var(--shadow-lg)",
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transformStyle: "preserve-3d",
              }}
            >
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/60">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <div className="px-3.5 py-0.5 rounded-full bg-background/80 border border-border text-[10px] font-mono text-muted-foreground">
                  insight-briefforge
                </div>
                <div className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <ShieldCheck size={11} />
                  Evidence Lens
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10">
                  <div className="flex items-center gap-2">
                    <TriangleAlert
                      size={15}
                      className="text-amber-600 dark:text-amber-400 shrink-0"
                    />
                    <span className="font-display font-bold text-xs sm:text-sm text-foreground">
                      Not ready (5 blockers)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span className="status-badge status-Confirmed">4 Confirmed</span>
                    <span className="status-badge status-Unclear">3 Unclear</span>
                    <span className="status-badge">7 Missing</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="p-3 rounded-xl border border-border border-l-[3px] border-l-emerald-500 bg-card/90 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-foreground">online payment</span>
                      <span className="status-badge status-Confirmed">Confirmed</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground italic">
                      “online payment” · Quote verified ✓
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-border border-l-[3px] border-l-amber-500 bg-card/90 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-foreground">
                        timeline / quickly
                      </span>
                      <span className="status-badge status-Unclear">Unclear</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground italic">
                      “quickly” · Ambiguity Radar: needs target date
                    </p>
                  </div>

                  <div className="p-3 rounded-xl border border-border border-l-[3px] border-l-slate-400 bg-card/90 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-foreground">budget</span>
                      <span className="status-badge">Missing</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      To be confirmed · Blocks quote
                    </p>
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </main>

      {/* Animated How It Works / Features Modal */}
      <Dialog open={infoModal !== null} onOpenChange={(open) => !open && setInfoModal(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {infoModal === "how" ? "How Insight · BriefForge works" : "Key Features"}
            </DialogTitle>
            <DialogDescription>
              {infoModal === "how"
                ? "Six deterministic steps from raw client message to a quote-ready brief."
                : "Built for evidence-first requirement intake—zero AI guessing."}
            </DialogDescription>
          </DialogHeader>
          {infoModal === "how" ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="grid sm:grid-cols-2 gap-3 pt-2"
            >
              {[
                { n: "01", t: "Paste", d: "Drop in a client email or request.", icon: ClipboardPaste },
                { n: "02", t: "Check", d: "Deterministic rules isolate facts & gaps.", icon: ScanSearch },
                { n: "03", t: "Review", d: "Inspect verbatim quotes & approve scope.", icon: Eye },
                { n: "04", t: "Ask", d: "Send impact-ranked client questions.", icon: MessageCircleQuestion },
                { n: "05", t: "Merge", d: "Reconcile replies & resolve conflicts.", icon: GitMerge },
                { n: "06", t: "Export", d: "Download quote-verified brief & JSON.", icon: FileDown },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.n}
                    className="p-3.5 rounded-xl border border-border bg-muted/40 flex items-start gap-3"
                  >
                    <span className="btn-gradient w-8 h-8 rounded-lg grid place-items-center text-white shrink-0">
                      <Icon size={15} />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-foreground">
                        {s.n}. {s.t}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{s.d}</p>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="grid sm:grid-cols-2 gap-3 pt-2"
            >
              {[
                {
                  t: "Evidence Lens",
                  d: "Every requirement links to its verbatim client quote and exact character offsets.",
                  icon: ScanSearch,
                },
                {
                  t: "6-State Model",
                  d: "Separates Confirmed facts from Unclear, Missing, Conditional, Rejected, and Conflicts.",
                  icon: Layers,
                },
                {
                  t: "Human Approval Gate",
                  d: "Nothing enters active scope automatically—you approve or reject every item.",
                  icon: UserCheck,
                },
                {
                  t: "Living Timeline",
                  d: "Every edit, resolution, and approval is recorded chronologically.",
                  icon: History,
                },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.t}
                    className="p-3.5 rounded-xl border border-border bg-muted/40 flex items-start gap-3"
                  >
                    <span className="btn-gradient w-8 h-8 rounded-lg grid place-items-center text-white shrink-0">
                      <Icon size={15} />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-foreground">{f.t}</div>
                      <p className="text-xs text-muted-foreground mt-0.5">{f.d}</p>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
