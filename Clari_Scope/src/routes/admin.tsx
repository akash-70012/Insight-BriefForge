import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { FULL_NAME } from "@/config/brand";
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  signInPortalAdmin,
} from "@/lib/portal-store";
import { Input } from "@/components/ui/input";
import { BrandLogo, GlassCard, GradientButton, OutlineButton } from "@/components/design-system";
import { ThemeToggle } from "@/lib/theme";
import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `${FULL_NAME} — Admin Login` },
      { name: "description", content: "Sign in to the Insight · BriefForge admin portal." },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInPortalAdmin(email, password);
      toast.success("Signed in as admin.");
      void navigate({ to: "/admin/inbox" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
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
              <Link to="/try">
                <ArrowLeft size={14} />
                Offline sandbox
              </Link>
            </OutlineButton>
            <ThemeToggle className="h-8 w-8" />
          </div>
        </div>
      </header>

      <main className="workspace flex-1 w-full flex items-center justify-center">
        <GlassCard className="w-full max-w-md p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <div className="eyebrow">Admin Portal</div>
            <h1 className="page-title">Admin sign in</h1>
          </div>

          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3.5 text-xs space-y-2">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-indigo-500" />
              Demo credentials
            </div>
            <div className="font-mono text-[11px] text-muted-foreground space-y-0.5">
              <div>Email: {DEMO_ADMIN_EMAIL}</div>
              <div>Password: {DEMO_ADMIN_PASSWORD}</div>
            </div>
            <OutlineButton
              type="button"
              size="sm"
              onClick={() => {
                setEmail(DEMO_ADMIN_EMAIL);
                setPassword(DEMO_ADMIN_PASSWORD);
              }}
            >
              Use demo credentials
            </OutlineButton>
          </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="text-xs font-semibold">
                  Email
                </label>
                <Input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="text-xs font-semibold">
                  Password
                </label>
                <Input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-destructive font-medium">
                  {error}
                </p>
              )}

              <GradientButton type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <LockKeyhole size={15} />
                )}
                Sign in
              </GradientButton>
            </form>
          </GlassCard>
      </main>
    </div>
  );
}
