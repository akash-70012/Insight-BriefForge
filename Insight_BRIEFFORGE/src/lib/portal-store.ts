import { supabase } from "./supabase";
import type { ProjectType } from "@/types";

const env = import.meta.env as Record<string, string | undefined>;
const cleanEnv = (v: string | undefined) => (v ?? "").replace(/^["']|["']$/g, "").trim();
export const DEMO_ADMIN_EMAIL = cleanEnv(env["VITE_DEMO_ADMIN_EMAIL"]);
export const DEMO_ADMIN_PASSWORD = cleanEnv(env["VITE_DEMO_ADMIN_PASSWORD"]);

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

export async function submitPortalRequest(input: {
  name: string;
  email: string;
  phone?: string;
  text: string;
  projectType: ProjectType;
}): Promise<string> {
  if (!supabase) {
    throw new Error("Database is not connected. Please use the offline sandbox (/try).");
  }
  const { data, error } = await supabase.rpc("submit_request", {
    p_name: input.name.trim(),
    p_email: input.email.trim(),
    p_phone: input.phone?.trim() || null,
    p_text: input.text.trim(),
    p_type: input.projectType,
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("No reference code returned from database.");
  return String(data);
}

export async function signInPortalAdmin(email: string, password: string): Promise<void> {
  if (!supabase) {
    throw new Error("Database is not connected.");
  }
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
}

export async function isPortalAdminSignedIn(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session?.user);
}

export async function signOutPortalAdmin(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function listPortalRequests(): Promise<PortalRequest[]> {
  if (!supabase) {
    throw new Error("Database is not connected.");
  }
  const { data, error } = await supabase
    .from("requests")
    .select(
      "id, ref, client_name, client_email, client_phone, request_text, project_type, status, created_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as PortalRequest[];
}

export async function getPortalRequest(id: string): Promise<PortalRequest | null> {
  if (!supabase) {
    throw new Error("Database is not connected.");
  }
  const { data, error } = await supabase.from("requests").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as PortalRequest | null) ?? null;
}

export async function updatePortalRequestStatus(
  id: string,
  status: PortalRequest["status"],
): Promise<void> {
  if (!supabase) {
    throw new Error("Database is not connected.");
  }
  const { error } = await supabase.from("requests").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deletePortalRequest(id: string): Promise<void> {
  if (!supabase) {
    throw new Error("Database is not connected.");
  }
  const { error } = await supabase.from("requests").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
