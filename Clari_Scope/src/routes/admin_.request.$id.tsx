import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FULL_NAME } from "@/config/brand";
import {
  getPortalRequest,
  isPortalAdminSignedIn,
  updatePortalRequestStatus,
  type PortalRequest,
} from "@/lib/portal-store";
import { ProjectProvider } from "@/store";
import { Workspace } from "@/ui/workspace";
import { BrandLogo, GlassCard, GradientButton, OutlineButton } from "@/components/design-system";
import { ThemeToggle } from "@/lib/theme";
import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/admin_/request/$id")({
  head: () => ({
    meta: [{ title: `${FULL_NAME} — Request Workspace` }],
  }),
  component: AdminRequestWorkspacePage,
});

function AdminRequestWorkspacePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [row, setRow] = useState<PortalRequest | null>(null);

  useEffect(() => {
    let mounted = true;
    void isPortalAdminSignedIn().then(async (signedIn) => {
      if (!mounted) return;
      if (!signedIn) {
        void navigate({ to: "/admin" });
        return;
      }
      try {
        const reqData = await getPortalRequest(id);
        if (!mounted) return;
        if (!reqData) {
          toast.error("Request not found.");
        }
        setRow(reqData);
      } catch (err) {
        if (mounted) toast.error(err instanceof Error ? err.message : "Failed to load request.");
      } finally {
        if (mounted) setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [id, navigate]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-header sticky top-0 z-40 no-print">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link to="/admin/inbox" className="rounded-xl">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <OutlineButton asChild size="sm">
              <Link to="/admin/inbox">
                <ArrowLeft size={14} />
                Back to inbox
              </Link>
            </OutlineButton>
            <ThemeToggle className="h-8 w-8" />
          </div>
        </div>
      </header>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" /> Loading client request…
        </div>
      ) : !row ? (
        <main className="workspace">
          <EmptyState
            title="Request not found"
            description="This request may have been deleted."
            action={
              <GradientButton asChild size="sm">
                <Link to="/admin/inbox">Back to inbox</Link>
              </GradientButton>
            }
          />
        </main>
      ) : (
        <>
          <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 pt-4 no-print">
            <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {row.ref}
                </span>
                <span className="font-semibold text-foreground">{row.client_name}</span>
                <span className="text-muted-foreground">{row.client_email}</span>
                {row.client_phone && <span className="text-muted-foreground">{row.client_phone}</span>}
              </div>
              <span className="status-badge capitalize">{row.status}</span>
            </GlassCard>
          </div>
          <ProjectProvider>
            <Workspace
              key={row.id}
              portalRequest={{
                text: row.request_text,
                projectType: row.project_type,
                clientName: row.client_name,
                clientEmail: row.client_email,
                onAnalyze: () => {
                  void updatePortalRequestStatus(row.id, "analyzing");
                  setRow((prev) => (prev ? { ...prev, status: "analyzing" } : prev));
                },
              }}
            />
          </ProjectProvider>
        </>
      )}
    </div>
  );
}
