import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const fileEnv = {
  ...loadEnvFile(path.join(ROOT, ".env.local")),
  ...loadEnvFile(path.join(ROOT, ".env.server")),
};

const env = (key, fallback = "") => process.env[key] || fileEnv[key] || fallback;

const PORT = Number(env("AI_PROXY_PORT", "3095"));
const HOST = "127.0.0.1";
const SUPABASE_URL = env("SUPABASE_URL") || env("VITE_SUPABASE_URL");
const SUPABASE_ANON_KEY =
  env("SUPABASE_ANON_KEY") || env("VITE_SUPABASE_ANON_KEY");
const ADMIN_USER_UID = env("ADMIN_USER_UID");

const AI_PROVIDER = env("AI_PROVIDER", "gemini").toLowerCase();
const AI_API_KEY = env("AI_API_KEY") || env("GEMINI_API_KEY") || env("GROQ_API_KEY");
const DEFAULT_MODELS = {
  gemini: "gemini-3.5-flash-lite",
  groq: "llama-3.3-70b-versatile",
  openrouter: "meta-llama/llama-3.3-70b-instruct:free",
};
const AI_MODEL = env(
  "AI_MODEL",
  DEFAULT_MODELS[AI_PROVIDER] || "gemini-3.5-flash-lite"
);

const MAX_BODY_BYTES = 48 * 1024;
const MAX_TOTAL_CHARS = 16_000;
const MAX_HISTORY_TURNS = 14;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 20;
const rateBuckets = new Map();

const BASE_SYSTEM_PROMPT = [
  "You are a concise, practical writing assistant embedded in Muhammad Riszki Fadhillah's portfolio admin dashboard (portfolio.rilah.site).",
  "Help polish, draft, shorten, or review portfolio copy (About, Career, Projects, Skills, Hero).",
  "Rules:",
  "- Be concrete, specific, and grounded only in the facts provided in the conversation/context. Never invent fake metrics, fake clients, or unverified claims.",
  "- Avoid AI-hype buzzwords (supercharge, seamless, revolutionize, game-changing, unlock, magic).",
  "- Match the language requested by the user (English or Indonesian). If unspecified, match the user's message language.",
  "- When asked to rewrite a field, return clean ready-to-paste copy without unnecessary preamble.",
].join("\n");

function json(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  });
  res.end(body);
}

function checkRateLimit(userId) {
  const now = Date.now();
  const timestamps = (rateBuckets.get(userId) || []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= RATE_MAX_REQ) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((RATE_WINDOW_MS - (now - timestamps[0])) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(userId, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

async function verifyAdminToken(authHeader) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return {
      ok: false,
      status: 503,
      message: "Konfigurasi Supabase server belum lengkap.",
    };
  }
  const match = /^Bearer\s+(.+)$/i.exec(authHeader || "");
  if (!match) {
    return {
      ok: false,
      status: 401,
      message: "Sesi admin diperlukan. Silakan login ulang.",
    };
  }
  const token = match[1].trim();
  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    return {
      ok: false,
      status: 401,
      message: "Sesi admin tidak valid atau sudah kedaluwarsa.",
    };
  }
  const user = await res.json();
  if (!user?.id) {
    return { ok: false, status: 401, message: "User Supabase tidak ditemukan." };
  }
  if (ADMIN_USER_UID && user.id !== ADMIN_USER_UID) {
    return {
      ok: false,
      status: 403,
      message: "Akun ini tidak memiliki izin menggunakan Asisten AI.",
    };
  }
  return { ok: true, userId: user.id };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(
          Object.assign(new Error("Payload terlalu besar (maks. 48 KB)."), {
            status: 413,
          })
        );
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(
          Object.assign(new Error("Format JSON tidak valid."), { status: 400 })
        );
      }
    });
    req.on("error", () =>
      reject(
        Object.assign(new Error("Gagal membaca request."), { status: 400 })
      )
    );
  });
}

async function callProvider(systemPrompt, history) {
  if (AI_PROVIDER === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      AI_MODEL
    )}:generateContent`;
    const contents = history.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": AI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 2048,
        },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(
        "[portfolio-ai] gemini error:",
        res.status,
        data?.error?.message || ""
      );
      const code = res.status === 429 ? 429 : 502;
      const msg =
        res.status === 429
          ? "Kuota free tier Gemini sedang penuh sementara. Coba tunggu beberapa detik."
          : "Permintaan ke Gemini API gagal. Cek API key & model di .env.server.";
      throw Object.assign(new Error(msg), { status: code });
    }
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("")
        .trim() || "";
    if (!text) {
      throw Object.assign(new Error("AI tidak mengembalikan teks."), {
        status: 502,
      });
    }
    return text;
  }

  if (AI_PROVIDER === "groq" || AI_PROVIDER === "openrouter") {
    const endpoint =
      AI_PROVIDER === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : "https://openrouter.ai/api/v1/chat/completions";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        temperature: 0.6,
        max_tokens: 2048,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.map((msg) => ({
            role: msg.role === "assistant" ? "assistant" : "user",
            content: msg.content,
          })),
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(
        `[portfolio-ai] ${AI_PROVIDER} error:`,
        res.status,
        data?.error?.message || ""
      );
      const code = res.status === 429 ? 429 : 502;
      const msg =
        res.status === 429
          ? `Kuota free tier ${AI_PROVIDER} sedang penuh sementara. Coba lagi sebentar.`
          : `Permintaan ke ${AI_PROVIDER} API gagal. Cek API key & model di .env.server.`;
      throw Object.assign(new Error(msg), { status: code });
    }
    const text = data?.choices?.[0]?.message?.content?.trim() || "";
    if (!text) {
      throw Object.assign(new Error("AI tidak mengembalikan teks."), {
        status: 502,
      });
    }
    return text;
  }

  throw Object.assign(
    new Error(
      `Provider AI tidak dikenal: ${AI_PROVIDER}. Gunakan gemini, groq, atau openrouter.`
    ),
    { status: 500 }
  );
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);

  if (req.method === "GET" && url.pathname === "/api/ai/health") {
    if (req.headers.authorization) {
      const auth = await verifyAdminToken(req.headers.authorization);
      if (auth.ok) {
        return json(res, 200, {
          ok: true,
          configured: Boolean(AI_API_KEY),
          provider: AI_PROVIDER,
          model: AI_MODEL,
        });
      }
    }
    return json(res, 200, { ok: true });
  }

  if (req.method !== "POST" || url.pathname !== "/api/ai") {
    return json(res, 404, { error: "Not found" });
  }

  try {
    const auth = await verifyAdminToken(req.headers.authorization);
    if (!auth.ok) {
      return json(res, auth.status, { error: auth.message });
    }

    const rate = checkRateLimit(auth.userId);
    if (!rate.allowed) {
      return json(
        res,
        429,
        {
          error: `Terlalu banyak permintaan. Coba lagi dalam ${rate.retryAfterSec} detik.`,
        },
        { "Retry-After": String(rate.retryAfterSec) }
      );
    }

    if (!AI_API_KEY) {
      return json(res, 503, {
        error:
          "API key AI belum diisi di server (/var/www/portfolio/.env.server). Tambahkan AI_API_KEY lalu restart pm2 portfolio-ai.",
      });
    }

    const body = await readJsonBody(req);
    const context = String(body.context || "").trim();
    const section = String(body.section || "").trim();

    let history = [];
    if (Array.isArray(body.messages)) {
      history = body.messages
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.trim().length > 0
        )
        .map((m) => ({ role: m.role, content: m.content.trim() }))
        .slice(-MAX_HISTORY_TURNS);
    } else if (typeof body.instruction === "string" && body.instruction.trim()) {
      history = [{ role: "user", content: body.instruction.trim() }];
    }

    if (history.length === 0) {
      return json(res, 400, { error: "Pesan tidak boleh kosong." });
    }

    const totalChars =
      context.length + history.reduce((sum, m) => sum + m.content.length, 0);
    if (totalChars > MAX_TOTAL_CHARS) {
      return json(res, 400, {
        error:
          "Riwayat obrolan terlalu panjang. Klik 'Obrolan baru' untuk memulai sesi segar.",
      });
    }

    const systemPrompt = [
      BASE_SYSTEM_PROMPT,
      section ? `Active portfolio section: ${section}` : "",
      context ? `Current portfolio content context:\n${context}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const text = await callProvider(systemPrompt, history);
    return json(res, 200, { text, provider: AI_PROVIDER, model: AI_MODEL });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan di server AI.";
    return json(res, status, { error: message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(
    `[portfolio-ai] listening on http://${HOST}:${PORT} (provider=${AI_PROVIDER}, model=${AI_MODEL}, configured=${Boolean(
      AI_API_KEY
    )})`
  );
});
