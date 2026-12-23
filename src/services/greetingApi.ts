/**
 * Couche d'accès aux données pour les vœux personnalisés.
 *
 * Deux modes sont supportés :
 *  - mode "mock" (par défaut) : stockage dans localStorage, fonctionne immédiatement sans configuration.
 *  - mode "supabase" : stockage distant via Supabase, à activer avec les variables d'environnement.
 */

import type {
  Greeting,
  GreetingCreateRequest,
  GreetingCreateResponse,
} from "../types/greeting";

import { createClient } from "@supabase/supabase-js";

const STORAGE_KEY = "christmas-galaxy:greetings";
const PUBLIC_ID_LENGTH = 8;

const USE_SUPABASE =
  import.meta.env.VITE_USE_SUPABASE === "true" &&
  !!import.meta.env.VITE_SUPABASE_URL &&
  !!import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Génère un identifiant public difficile à deviner. */
function generatePublicId(): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let id = "";
  for (let i = 0; i < PUBLIC_ID_LENGTH; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

function baseUrl(): string {
  if (typeof window === "undefined") return "";
  return window.location.origin;
}

function greetingLink(publicId: string): string {
  return `${baseUrl()}/greeting/${publicId}`;
}

/** ---------- Mode mock (localStorage) ---------- */

function readMockGreetings(): Greeting[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is Greeting =>
        !!g &&
        typeof g.publicId === "string" &&
        typeof g.senderName === "string" &&
        typeof g.recipientName === "string" &&
        typeof g.message === "string" &&
        typeof g.createdAt === "number" &&
        typeof g.expiresAt === "number",
    );
  } catch {
    return [];
  }
}

function writeMockGreetings(list: Greeting[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // stockage indisponible, on ignore silencieusement
  }
}

/** ---------- Mode Supabase (optionnel) ---------- */

let supabaseClient: any = null;

function getSupabaseClient(): any {
  if (supabaseClient) return supabaseClient;
  try {
    supabaseClient = createClient(
      import.meta.env.VITE_SUPABASE_URL!,
      import.meta.env.VITE_SUPABASE_ANON_KEY!,
    );
    return supabaseClient;
  } catch {
    return null;
  }
}

/** ---------- API publique ---------- */

export async function createGreeting(
  data: GreetingCreateRequest,
): Promise<GreetingCreateResponse> {
  const now = Date.now();
  const expiresAt = now + 30 * 24 * 60 * 60 * 1000; // conservation 30 jours

  if (USE_SUPABASE) {
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Client Supabase non initialisé.");

    const publicId = generatePublicId();
    const { error } = await sb.from("greetings").insert([
      {
        public_id: publicId,
        sender_name: data.senderName.trim(),
        recipient_name: data.recipientName.trim(),
        message: data.message.trim() || undefined,
        created_at: new Date(now).toISOString(),
        expires_at: new Date(expiresAt).toISOString(),
        is_active: true,
      },
    ]);

    if (error) throw error;

    return { publicId, link: greetingLink(publicId) };
  }

  // Mode mock
  const greeting: Greeting = {
    publicId: generatePublicId(),
    senderName: data.senderName.trim(),
    recipientName: data.recipientName.trim(),
    message: data.message.trim() || "",
    createdAt: now,
    expiresAt,
  };

  const list = readMockGreetings();
  writeMockGreetings([greeting, ...list]);

  return { publicId: greeting.publicId, link: greetingLink(greeting.publicId) };
}

export async function getGreeting(
  publicId: string,
): Promise<Greeting | null> {
  if (USE_SUPABASE) {
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Client Supabase non initialisé.");

    const { data, error } = await sb
      .from("greetings")
      .select("public_id, sender_name, recipient_name, message, created_at, expires_at, is_active")
      .eq("public_id", publicId)
      .eq("is_active", true)
      .single();

    if (error || !data) return null;

    const now = Date.now();
    if (new Date(data.expires_at).getTime() < now) return null;

    return {
      publicId: data.public_id,
      senderName: data.sender_name,
      recipientName: data.recipient_name,
      message: data.message,
      createdAt: new Date(data.created_at).getTime(),
      expiresAt: new Date(data.expires_at).getTime(),
    };
  }

  // Mode mock
  const list = readMockGreetings();
  const g = list.find((x) => x.publicId === publicId);
  if (!g) return null;

  const now = Date.now();
  if (g.expiresAt < now) return null;

  return g;
}

export function isMockMode(): boolean {
  return !USE_SUPABASE;
}
