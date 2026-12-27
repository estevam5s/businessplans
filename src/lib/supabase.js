import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL  = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON) {
  console.error("[Supabase] Missing env variables. Check your .env file.");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storageKey: "bizanalytics_electron_session",
  },
});

// ── Auth helpers ──────────────────────────────────────────────────────────────
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getUser() {
  const { data } = await supabase.auth.getUser();
  return data.user;
}

// ── Business Plans CRUD ───────────────────────────────────────────────────────
export async function fetchPlans(userId) {
  const { data, error } = await supabase
    .from("business_plans")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPlanById(id) {
  const { data, error } = await supabase
    .from("business_plans")
    .select("*, plan_products(*), financial_analyses(*), market_analyses(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createPlan(payload) {
  const { data, error } = await supabase
    .from("business_plans")
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePlan(id, payload) {
  const { data, error } = await supabase
    .from("business_plans")
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePlan(id) {
  const { error } = await supabase.from("business_plans").delete().eq("id", id);
  if (error) throw error;
}

// ── Profile ───────────────────────────────────────────────────────────────────
export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error && error.code !== "PGRST116") throw error;
  return data;
}

export async function updateProfile(userId, payload) {
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...payload, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw error;
  return data;
}
