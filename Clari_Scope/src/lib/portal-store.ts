import { supabase } from "./supabase";
import { GOLDEN_SAMPLE } from "@/engine/debug-cases";
import type { ProjectType } from "@/types";

export interface PortalRequest {
  id: string;
  ref: string;
  client_name: string;
  client_email: string;
  client_phone: string | null;
  request_text: string;
  project_type: ProjectType;
  status: "new" | "analyzing" | "reviewed" | "closed";
  created_at: string;
}

const PORTAL_STORAGE_KEY = "insight.portal.requests";
const PORTAL_ADMIN_KEY = "insight.portal.admin";

const env = import.meta.env as Record<string, string | undefined>;
export const DEMO_ADMIN_EMAIL = env["VITE_DEMO_ADMIN_EMAIL"] || "admin@insight.demo";
export const DEMO_ADMIN_PASSWORD = env["VITE_DEMO_ADMIN_PASSWORD"] || "Demo-Insight2026";

function loadLocalRequests(): PortalRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PORTAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalRequest[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  const seed: PortalRequest[] = [
    {
      id: "demo-req-1",
      ref: "INS8421A",
      client_name: "Aarav Sharma",
      client_email: "aarav@studio.example",
      client_phone: "+91 98765 43210",
      request_text: GOLDEN_SAMPLE,
      project_type: "Website",
      status: "new",
      created_at: new Date().toISOString(),
    },
  ];
  saveLocalRequests(seed);
  return seed;
}

function saveLocalRequests(rows: PortalRequest[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // ignore
  }
}

export async function submitPortalRequest(input: {
  name: string;
  email: string;
  phone?: string;
  text: string;
  projectType: ProjectType;
}): Promise<string> {
  if (supabase) {
    const { data, error } = await supabase.rpc("submit_request", {
      p_name: input.name.trim(),
      p_email: input.email.trim(),
      p_phone: input.phone?.trim() || null,
      p_text: input.text.trim(),
      p_type: input.projectType,
    });
    if (error) throw new Error(error.message);
    return String(data ?? "SUBMITTED");
  }

  const ref = `INS${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const rows = loadLocalRequests();
  const next: PortalRequest = {
    id: `req-${Date.now()}`,
    ref,
    client_name: input.name.trim(),
    client_email: input.email.trim(),
    client_phone: input.phone?.trim() || null,
    request_text: input.text.trim(),
    project_type: input.projectType,
    status: "new",
    created_at: new Date().toISOString(),
  };
  saveLocalRequests([next, ...rows]);
  return ref;
}

export async function signInPortalAdmin(email: string, password: string): Promise<void> {
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) throw new Error(error?.message ?? "Invalid credentials.");
    const { data: adminRow } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (!adminRow) {
      await supabase.auth.signOut();
      throw new Error("This account is not an admin");
    }
    return;
  }

  if (
    email.trim().toLowerCase() !== DEMO_ADMIN_EMAIL.toLowerCase() ||
    password !== DEMO_ADMIN_PASSWORD
  ) {
    throw new Error("Invalid demo credentials. Click 'Use demo credentials' below.");
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(PORTAL_ADMIN_KEY, email.trim());
  }
}

export async function isPortalAdminSignedIn(): Promise<boolean> {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session?.user);
  }
  if (typeof window === "undefined") return false;
  return Boolean(window.localStorage.getItem(PORTAL_ADMIN_KEY));
}

export async function signOutPortalAdmin(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(PORTAL_ADMIN_KEY);
  }
}

export function getLocalPortalRequestsSync(): PortalRequest[] {
  if (supabase) return [];
  return loadLocalRequests();
}

export async function listPortalRequests(): Promise<PortalRequest[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("requests")
      .select(
        "id, ref, client_name, client_email, client_phone, request_text, project_type, status, created_at",
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as PortalRequest[];
  }
  return loadLocalRequests();
}

export async function getPortalRequest(id: string): Promise<PortalRequest | null> {
  if (supabase) {
    const { data, error } = await supabase.from("requests").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as PortalRequest | null) ?? null;
  }
  return loadLocalRequests().find((r) => r.id === id) ?? null;
}

export async function updatePortalRequestStatus(
  id: string,
  status: PortalRequest["status"],
): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("requests").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const rows = loadLocalRequests().map((r) => (r.id === id ? { ...r, status } : r));
  saveLocalRequests(rows);
}

export async function deletePortalRequest(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("requests").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const rows = loadLocalRequests().filter((r) => r.id !== id);
  saveLocalRequests(rows);
}
