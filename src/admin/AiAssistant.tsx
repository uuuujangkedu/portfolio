import { useEffect, useState } from "react";
import type { Content } from "../lib/content";
import { askAdminAi, getAiHealth, type AiHealth } from "../lib/adminAi";

type Props = {
  content: Content;
  onApplyAbout: (nextParagraph: string) => void;
};

type ScopeKey = "all" | "about" | "career" | "work" | "whatIDo" | "skills";

const SCOPES: Array<{ key: ScopeKey; label: string }> = [
  { key: "all", label: "Ringkasan seluruh portfolio" },
  { key: "about", label: "About Me" },
  { key: "career", label: "My Career" },
  { key: "work", label: "Daftar Project" },
  { key: "whatIDo", label: "What I Do" },
  { key: "skills", label: "Skills" },
];

const PRESETS: Array<{ label: string; scope: ScopeKey; prompt: string }> = [
  {
    label: "Review portfolio",
    scope: "all",
    prompt:
      "Berikan 4 saran singkat dan konkret dalam Bahasa Indonesia untuk meningkatkan daya tarik portfolio ini bagi recruiter (fokus ke kejelasan profil, proyek, dan posisi peran).",
  },
  {
    label: "Rapikan About Me (EN)",
    scope: "about",
    prompt:
      "Rewrite this About Me paragraph in crisp, natural English (max 4 sentences). Keep every real fact and stack mentioned, remove filler, and return only the final paragraph.",
  },
  {
    label: "Ringkasan LinkedIn",
    scope: "all",
    prompt:
      "Write a concise 3-sentence LinkedIn About summary in English grounded strictly in these real projects and roles.",
  },
  {
    label: "Poles deskripsi Career",
    scope: "career",
    prompt:
      "Polish these career descriptions in concise, impact-focused English (2 sentences per role) without inventing metrics.",
  },
];

function buildContext(content: Content, scope: ScopeKey): string {
  if (scope === "about") {
    return content.about.paragraph;
  }
  if (scope === "career") {
    return content.career
      .map((c) => `- ${c.role} (${c.company}, ${c.period}): ${c.description}`)
      .join("\n");
  }
  if (scope === "work") {
    return content.work
      .map((w) => `- ${w.title} [${w.category}] — ${w.tools} (${w.link})`)
      .join("\n");
  }
  if (scope === "whatIDo") {
    return content.whatIDo
      .map((w) => `- ${w.title} (${w.subtitle}): ${w.description} | Tags: ${w.tags.join(", ")}`)
      .join("\n");
  }
  if (scope === "skills") {
    return content.skills.items
      .map((s) => `- ${s.name} (${s.level}): ${s.description}`)
      .join("\n");
  }
  // Compact full summary to stay well within free-tier token budgets.
  return [
    `Name: ${content.landing.firstName} ${content.landing.lastName}`,
    `Headline: ${content.landing.roleIntro} — ${content.landing.rolePrimary} / ${content.landing.roleSecondary}`,
    `About: ${content.about.paragraph}`,
    `Career:\n${content.career
      .map((c) => `  - ${c.role} @ ${c.company} (${c.period}): ${c.description}`)
      .join("\n")}`,
    `Projects (${content.work.length}):\n${content.work
      .map((w) => `  - ${w.title} (${w.category}): ${w.tools}`)
      .join("\n")}`,
    `Skills: ${content.skills.items.map((s) => `${s.name} (${s.level})`).join(", ")}`,
  ].join("\n\n");
}

const AiAssistant = ({ content, onApplyAbout }: Props) => {
  const [health, setHealth] = useState<AiHealth | null>(null);
  const [scope, setScope] = useState<ScopeKey>("all");
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [meta, setMeta] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getAiHealth().then(setHealth);
  }, []);

  const run = async (customPrompt?: string, customScope?: ScopeKey) => {
    const promptToSend = (customPrompt ?? instruction).trim();
    const activeScope = customScope ?? scope;
    if (!promptToSend || busy) return;

    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const res = await askAdminAi({
        section: SCOPES.find((s) => s.key === activeScope)?.label || "Portfolio",
        context: buildContext(content, activeScope),
        instruction: promptToSend,
      });
      setResult(res.text);
      setMeta([res.provider, res.model].filter(Boolean).join(" · "));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const copyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="ad-page ad-page-narrow">
      <header className="ad-page-head ad-page-head-row">
        <div>
          <h1>Asisten AI</h1>
          <p>
            Bantu tulis, rapikan, atau review isi portfolio menggunakan konteks
            konten kamu sekarang.
          </p>
        </div>
        {health ? (
          <span className={health.configured ? "ad-chip" : "ad-chip ad-chip-warn"}>
            {health.configured
              ? `${health.provider} · ${health.model}`
              : "API key belum diisi"}
          </span>
        ) : null}
      </header>

      {health && !health.configured && (
        <div className="ad-note">
          Server proxy AI sudah aktif, tinggal isi <code>AI_API_KEY</code> (free
          tier Gemini / Groq) di <code>/var/www/portfolio/.env.server</code> lalu
          jalankan <code>pm2 restart portfolio-ai</code>.
        </div>
      )}

      <section className="ad-card ad-ai-card">
        <div className="ad-section-label">Aksi cepat (1 klik)</div>
        <div className="ad-ai-presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="ad-ghost"
              disabled={busy}
              onClick={() => {
                setScope(preset.scope);
                setInstruction(preset.prompt);
                run(preset.prompt, preset.scope);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <label className="ad-field">
          <span>Konteks yang dikirim ke AI</span>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as ScopeKey)}
            disabled={busy}
          >
            {SCOPES.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="ad-field">
          <span>Instruksi</span>
          <textarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                run();
              }
            }}
            placeholder="Contoh: Buatkan deskripsi singkat 2 kalimat untuk project BengkelCatat dalam bahasa Inggris…"
            disabled={busy}
          />
        </label>

        <div className="ad-ai-actions">
          <span className="ad-field-note">
            Hasil AI tidak otomatis disimpan — kamu tetap review sebelum klik Simpan.
          </span>
          <button
            type="button"
            className="ad-primary"
            disabled={busy || !instruction.trim()}
            onClick={() => run()}
          >
            {busy ? "Memproses…" : "Kirim"}
          </button>
        </div>

        {error ? <p className="ad-error ad-ai-error">{error}</p> : null}
      </section>

      {result ? (
        <section className="ad-card ad-ai-output">
          <div className="ad-card-head">
            <div>
              <h2>Hasil AI</h2>
              {meta ? <p>{meta}</p> : null}
            </div>
            <div className="ad-ai-out-btns">
              {scope === "about" && (
                <button
                  type="button"
                  className="ad-add-btn"
                  onClick={() => onApplyAbout(result)}
                >
                  Terapkan ke About Me
                </button>
              )}
              <button type="button" className="ad-ghost" onClick={copyResult}>
                {copied ? "Tersalin" : "Salin"}
              </button>
            </div>
          </div>
          <div className="ad-ai-text">{result}</div>
        </section>
      ) : null}
    </div>
  );
};

export default AiAssistant;
