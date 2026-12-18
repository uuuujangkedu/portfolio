import fallback from "../data/content.json";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, "");
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Lists start empty in content.json, which TypeScript would infer as never[].
export type Certificate = {
  title: string;
  issuer: string;
  year: string;
  image: string;
  url: string;
  uploadedAt?: string;
};

export type Skill = {
  name: string;
  level: string;
  description: string;
};

export type Content = Omit<typeof fallback, "certificates" | "skills"> & {
  certificates: Certificate[];
  skills: {
    title: string;
    items: Skill[];
  };
};

const OVERRIDE_KEY = "portfolio:content";
const ROW_ID = "main";
let remoteUpdatedAt: string | null = null;

export function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getCertificateUploadedLabel(cert: Certificate): string {
  const custom = cert.uploadedAt?.trim();
  if (custom) return formatDateLabel(custom);

  // Supabase Storage uploads are prefixed with Date.now() (13-digit ms).
  const match = cert.image?.match(/(?:^|\/)(\d{13})-/);
  if (match) {
    const ms = Number(match[1]);
    if (Number.isFinite(ms) && ms > 1_500_000_000_000 && ms < 4_102_444_800_000) {
      return formatDateLabel(new Date(ms).toISOString());
    }
  }
  return "";
}

export function getSiteUpdatedLabel(custom?: string): string {
  if (custom && custom.trim()) return custom.trim();
  const buildIso =
    typeof __SITE_UPDATED_AT__ !== "undefined" ? __SITE_UPDATED_AT__ : "";
  const buildTime = buildIso ? Date.parse(buildIso) : 0;
  const remoteTime = remoteUpdatedAt ? Date.parse(remoteUpdatedAt) : 0;
  const latestIso =
    remoteTime > buildTime && remoteUpdatedAt ? remoteUpdatedAt : buildIso;
  return latestIso ? formatDateLabel(latestIso) : "";
}

// Reads the Supabase row via lightweight REST fetch (avoiding bundling the full
// Supabase SDK on public pages), otherwise a browser-local override, otherwise
// the content.json bundled at build time.
export async function loadContent(): Promise<Content> {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/site_content?select=data,updated_at&id=eq.${encodeURIComponent(ROW_ID)}`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Accept: "application/json",
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ data?: Content; updated_at?: string }>;
        const row = rows?.[0];
        if (row?.data) {
          remoteUpdatedAt = typeof row.updated_at === "string" ? row.updated_at : null;
          return row.data;
        }
      }
    } catch (err) {
      console.error("Supabase read failed, using bundled content:", err);
    }
    remoteUpdatedAt = null;
    return fallback as Content;
  }

  const local = localStorage.getItem(OVERRIDE_KEY);
  return local ? (JSON.parse(local) as Content) : (fallback as Content);
}

export async function saveContent(next: Content): Promise<void> {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    const { supabase } = await import("./supabase");
    if (supabase) {
      const { error } = await supabase
        .from("site_content")
        .upsert({ id: ROW_ID, data: next, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      return;
    }
  }
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(next));
}

export async function resetContent(): Promise<Content> {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    const { supabase } = await import("./supabase");
    if (supabase) {
      const { error } = await supabase.from("site_content").delete().eq("id", ROW_ID);
      if (error) throw new Error(error.message);
    }
  } else {
    localStorage.removeItem(OVERRIDE_KEY);
  }
  return loadContent();
}
