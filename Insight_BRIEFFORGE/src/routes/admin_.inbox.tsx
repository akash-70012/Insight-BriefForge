import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LogOut, Search, Trash2, FolderOpen, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { FULL_NAME } from "@/config/brand";
import { supabase } from "@/lib/supabase";
import {
  deletePortalRequest,
  isPortalAdminSignedIn,
  listPortalRequests,
  signOutPortalAdmin,
} from "@/lib/portal-store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  BrandLogo,
  Chip,
  GlassCard,
  GradientButton,
  OutlineButton,
} from "@/components/design-system";
import { ThemeToggle } from "@/lib/theme";
import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/admin_/inbox")({
  head: () => ({
    meta: [{ title: `${FULL_NAME} — Admin Inbox` }],
  }),
  component: AdminInboxPage,
});

interface RequestRow {
  id: string;
  ref: string;
  client_name: string;
  client_email: string;
  client_phone: string | null;
  request_text: string;
  project_type: string;
  status: "new" | "analyzing" | "reviewed" | "closed";
  created_at: string;
}

const STATUS_FILTERS = ["all", "new", "analyzing", "reviewed", "closed"] as const;

function AdminInboxPage() {
  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(false);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!supabase) {
      setCheckingAuth(false);
      return;
    }
    const client = supabase;
    let mounted = true;

    const loadRows = async (silent = false) => {
      if (!silent) setLoading(true);
      const { data, error } = await client
        .from("requests")
        .select(
          "id, ref, client_name, client_email, client_phone, request_text, project_type, status, created_at",
        )
        .order("created_at", { ascending: false });
      if (mounted) {
        if (error) {
          setDbConnected(false);
          if (!silent) toast.error(error.message);
        } else {
          setDbConnected(true);
          setRows((data ?? []) as RequestRow[]);
        }
        setLoading(false);
      }
    };

    void client.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (!data.session?.user) {
        void navigate({ to: "/admin" });
        return;
      }
      setCheckingAuth(false);
      await loadRows();
    });

    const channel = client
      .channel("admin-inbox-requests")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "requests" },
        (payload) => {
          const newRow = payload.new as RequestRow;
          setRows((prev) => [newRow, ...prev.filter((r) => r.id !== newRow.id)]);
          toast.success(`New request from ${newRow.client_name}`);
        },
      )
      .subscribe();

    const interval = setInterval(() => {
      void loadRows(true);
    }, 5000);

    const onSync = () => {
      void loadRows(true);
    };
    window.addEventListener("storage", onSync);
    window.addEventListener("focus", onSync);

    return () => {
      mounted = false;
      clearInterval(interval);
      window.removeEventListener("storage", onSync);
      window.removeEventListener("focus", onSync);
      void client.removeChannel(channel);
    };
  }, [navigate]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.client_name.toLowerCase().includes(q) ||
        r.client_email.toLowerCase().includes(q) ||
        r.ref.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  const handleDelete = async (id: string) => {
    try {
      await deletePortalRequest(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      toast.success("Request deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete request.");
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
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                dbConnected
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  dbConnected ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              <span className="hidden sm:inline">
                {dbConnected ? "Connected to database" : "Not connected"}
              </span>
              <span className="sm:hidden">{dbConnected ? "Connected" : "Offline"}</span>
            </span>
            <OutlineButton asChild size="sm">
              <Link to="/" aria-label="Back to home">
                <ArrowLeft size={13} />
                <span className="hidden sm:inline">Back to home</span>
              </Link>
            </OutlineButton>
            <OutlineButton
              size="sm"
              onClick={() => {
                setLoading(true);
                void listPortalRequests()
                  .then((data) => setRows(data as RequestRow[]))
                  .finally(() => setLoading(false));
              }}
              aria-label="Refresh requests"
            >
              <RefreshCw size={13} />
              <span className="hidden sm:inline">Refresh</span>
            </OutlineButton>
            <ThemeToggle className="h-8 w-8" />
            <OutlineButton
              size="sm"
              aria-label="Sign out"
              onClick={() => {
                void signOutPortalAdmin().then(() => navigate({ to: "/admin" }));
              }}
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">Sign out</span>
            </OutlineButton>
          </div>
        </div>
      </header>

      <main className="workspace flex-1 w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow mb-1">Admin Portal</div>
            <h1 className="page-title">Client Requests Inbox</h1>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, or ref…"
              className="pl-9 h-9 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => {
            const count = s === "all" ? rows.length : rows.filter((r) => r.status === s).length;
            return (
              <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>
                <span className="capitalize">{s}</span> ({count})
              </Chip>
            );
          })}
        </div>

        {checkingAuth || loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 size={16} className="animate-spin" /> Loading requests…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No client requests yet"
            description="Share the client portal link to receive incoming project requests."
            action={
              <GradientButton asChild size="sm">
                <Link to="/client">Open /client portal</Link>
              </GradientButton>
            }
          />
        ) : (
          <div className="grid gap-4">
            {filtered.map((row) => (
              <GlassCard
                key={row.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {row.ref}
                    </span>
                    <h2 className="font-display font-bold text-base text-foreground">
                      {row.client_name}
                    </h2>
                    <span className="status-badge">{row.project_type}</span>
                    <span className="status-badge capitalize">{row.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{row.client_email}</p>
                  <p className="text-xs text-foreground/85 line-clamp-2">{row.request_text}</p>
                </div>

                <div className="flex items-center gap-2">
                  <GradientButton asChild size="sm">
                    <Link to="/admin/request/$id" params={{ id: row.id }}>
                      <FolderOpen size={13} /> Open
                    </Link>
                  </GradientButton>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 text-xs text-destructive">
                        <Trash2 size={13} />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete request {row.ref}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently deletes the client request.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void handleDelete(row.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
