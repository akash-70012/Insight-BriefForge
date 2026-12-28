import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Globe,
  ShoppingBag,
  Smartphone,
  Palette,
  Send,
  Loader2,
  LockKeyhole,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { FULL_NAME } from "@/config/brand";
import { submitPortalRequest } from "@/lib/portal-store";
import { GOLDEN_SAMPLE } from "@/engine/debug-cases";
import { projectTypes, type ProjectType } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  BrandLogo,
  Chip,
  GlassCard,
  GradientButton,
  OutlineButton,
} from "@/components/design-system";
import { ThemeToggle } from "@/lib/theme";
import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/client")({
  head: () => ({
    meta: [
      { title: `${FULL_NAME} — Client Request Portal` },
      { name: "description", content: "Submit your project request with zero account required." },
    ],
  }),
  component: ClientPortalPage,
});

const TYPE_ICONS: Record<ProjectType, typeof Globe> = {
  Website: Globe,
  "E-commerce": ShoppingBag,
  "Mobile App": Smartphone,
  "UI/UX": Palette,
};

const CLIENT_SAMPLES: {
  id: string;
  label: string;
  name: string;
  email: string;
  projectType: ProjectType;
  text: string;
}[] = [
  {
    id: "golden",
    label: "Golden Brief",
    name: "Aarav Sharma",
    email: "aarav@studio.example",
    projectType: "Website",
    text: GOLDEN_SAMPLE,
  },
  {
    id: "ecommerce",
    label: "E-commerce Store",
    name: "Priya Nair",
    email: "priya@craftstore.example",
    projectType: "E-commerce",
    text: "We need an online store for 40 products, by 15 March, budget ₹50,000. I'll send the photos.",
  },
  {
    id: "mobile",
    label: "Mobile App MVP",
    name: "Rohan Verma",
    email: "rohan@fitapp.example",
    projectType: "Mobile App",
    text: "We need an iOS and Android booking app with push notifications and user login. No social feed. Budget around $12,000, launch in 8 weeks.",
  },
  {
    id: "uiux",
    label: "UI/UX Redesign",
    name: "Maya Patel",
    email: "maya@saas.example",
    projectType: "UI/UX",
    text: "Looking for a modern Figma redesign of our SaaS dashboard, maybe 10 screens, dark mode if possible. Brand guidelines will be shared.",
  },
];

function ClientPortalPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("Website");
  const [requestText, setRequestText] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (honeypot.trim()) {
      setRefCode("REQ-DEMO");
      return;
    }

    if (!name.trim() || !email.trim() || !requestText.trim()) {
      setError("Please fill in your name, email, and project request.");
      return;
    }

    setSubmitting(true);
    try {
      const ref = await submitPortalRequest({
        name,
        email,
        phone,
        text: requestText,
        projectType,
      });
      setRefCode(ref);
      toast.success("Request sent to the admin team. You will be contacted soon.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-header sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="rounded-xl">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <OutlineButton asChild size="sm">
              <Link to="/">
                <ArrowLeft size={14} />
                Back to home
              </Link>
            </OutlineButton>
            <OutlineButton asChild size="sm" className="border-indigo-500/40 font-semibold">
              <Link to="/admin">
                <ShieldCheck size={14} className="text-indigo-500" />
                Admin Portal
              </Link>
            </OutlineButton>
            <OutlineButton asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/try">Offline sandbox</Link>
            </OutlineButton>
            <ThemeToggle className="h-8 w-8" />
          </div>
        </div>
      </header>

      <main className="workspace flex-1 w-full">
        {refCode ? (
          <GlassCard className="max-w-xl mx-auto p-8 text-center space-y-5">
            <CheckCircle2 size={40} className="mx-auto text-emerald-500" />
            <h1 className="page-title">Request sent to admin</h1>
            <p className="text-sm text-muted-foreground">
              Your project request has been delivered to the admin team. You will be contacted soon.
              Save your reference code below—no account or password is required.
            </p>
            <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl border border-border bg-muted/60 font-mono text-base font-bold">
              <span>{refCode}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(refCode);
                  toast.success("Reference code copied");
                }}
              >
                <Copy size={14} />
              </Button>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <OutlineButton
                onClick={() => {
                  setRefCode(null);
                  setRequestText("");
                  setError(null);
                }}
              >
                Submit another request
              </OutlineButton>
              <GradientButton asChild>
                <Link to="/admin">
                  <ShieldCheck size={15} />
                  Open Admin Portal
                </Link>
              </GradientButton>
            </div>
          </GlassCard>
        ) : (
          <div className="grid lg:grid-cols-[1fr_300px] gap-8 items-start max-w-5xl mx-auto">
            <GlassCard className="p-6 sm:p-8 space-y-6">
              <div>
                <div className="eyebrow mb-1.5">Client Portal</div>
                <h1 className="page-title">Tell us what you want to build</h1>
                <p className="text-xs text-muted-foreground mt-2">
                  Demo only: please don&apos;t enter sensitive details.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1 mr-1">
                    <Sparkles size={12} className="text-indigo-500" /> Try a sample:
                  </span>
                  {CLIENT_SAMPLES.map((s) => (
                    <Chip
                      key={s.id}
                      onClick={() => {
                        setName(s.name);
                        setEmail(s.email);
                        setProjectType(s.projectType);
                        setRequestText(s.text);
                        setError(null);
                      }}
                    >
                      {s.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Honeypot */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="client-name" className="text-xs font-semibold">
                      Full name *
                    </label>
                    <Input
                      id="client-name"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="client-email" className="text-xs font-semibold">
                      Email *
                    </label>
                    <Input
                      id="client-email"
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="client-phone" className="text-xs font-semibold">
                    Phone (optional)
                  </label>
                  <Input
                    id="client-phone"
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold block">Project type</span>
                  <div className="flex flex-wrap gap-2">
                    {projectTypes.map((type) => {
                      const Icon = TYPE_ICONS[type];
                      return (
                        <Chip
                          key={type}
                          active={projectType === type}
                          onClick={() => setProjectType(type)}
                        >
                          <Icon size={13} />
                          {type}
                        </Chip>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="client-body" className="text-xs font-semibold">
                      What would you like to build? *
                    </label>
                    <span className="text-[11px] text-muted-foreground">
                      {requestText.length.toLocaleString()} / 8,000
                    </span>
                  </div>
                  <textarea
                    id="client-body"
                    required
                    maxLength={8000}
                    rows={6}
                    value={requestText}
                    onChange={(e) => setRequestText(e.target.value)}
                    placeholder="Describe your project goals, pages, features, timeline, and budget…"
                    className="w-full rounded-xl border border-border bg-card/80 p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-destructive font-medium">
                    {error}
                  </p>
                )}

                <GradientButton type="submit" size="lg" disabled={submitting}>
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  Submit request
                </GradientButton>
              </form>
            </GlassCard>

            <GlassCard className="p-6 space-y-4">
              <h2 className="font-display font-bold text-sm">What happens next</h2>
              <ol className="space-y-3 text-xs text-muted-foreground">
                <li>
                  <span className="font-semibold text-foreground">1. Reference code:</span> You get
                  an instant tracking code with no account needed.
                </li>
                <li>
                  <span className="font-semibold text-foreground">2. Evidence check:</span> Our team
                  isolates your exact words and flags missing details.
                </li>
                <li>
                  <span className="font-semibold text-foreground">3. Clear questions:</span> You
                  receive focused questions before any quote is finalized.
                </li>
              </ol>
              <div className="pt-3 border-t border-border text-[11px] text-muted-foreground flex items-start gap-2">
                <LockKeyhole size={13} className="text-indigo-500 shrink-0 mt-0.5" />
                <span>Portal mode sends a request to the database only when you press Submit.</span>
              </div>
            </GlassCard>
          </div>
        )}
      </main>
    </div>
  );
}
