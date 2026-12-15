import { supabase } from "./supabase";

export type AiHealth = {
  ok: boolean;
  configured: boolean;
  provider: string;
  model: string;
};

export type AiChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AiResult = {
  text: string;
  provider: string;
  model: string;
};

export async function getAiHealth(): Promise<AiHealth | null> {
  try {
    const headers: Record<string, string> = {};
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        headers.Authorization = `Bearer ${data.session.access_token}`;
      }
    }
    const res = await fetch("/api/ai/health", { cache: "no-store", headers });
    if (!res.ok) return null;
    return (await res.json()) as AiHealth;
  } catch {
    return null;
  }
}

export async function askAdminAi(params: {
  messages: AiChatMessage[];
  context?: string;
  section?: string;
}): Promise<AiResult> {
  if (!supabase) {
    throw new Error(
      "Asisten AI memerlukan login Supabase aktif agar API key tetap aman di server."
    );
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk ulang.");
  }

  const res = await fetch("/api/ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    text?: string;
    provider?: string;
    model?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new Error(
      payload.error || `Gagal menghubungi Asisten AI (HTTP ${res.status}).`
    );
  }

  return {
    text: payload.text || "",
    provider: payload.provider || "",
    model: payload.model || "",
  };
}
