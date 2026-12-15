import { useEffect, useRef, useState } from "react";
import type { Content } from "../lib/content";
import {
  askAdminAi,
  getAiHealth,
  type AiChatMessage,
  type AiHealth,
} from "../lib/adminAi";

type Props = {
  content: Content;
  onApplyAbout: (nextParagraph: string) => void;
};

type ScopeKey = "all" | "about" | "career" | "work" | "whatIDo" | "skills";

type StoredChat = {
  scope: ScopeKey;
  messages: AiChatMessage[];
  draft: string;
};

const STORAGE_KEY = "portfolio:admin-ai-chat";

const SCOPES: Array<{ key: ScopeKey; label: string }> = [
  { key: "all", label: "Seluruh portfolio" },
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
      "Berikan 4 saran singkat dan konkret dalam Bahasa Indonesia untuk meningkatkan daya tarik portfolio ini bagi recruiter.",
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

function loadStoredChat(): StoredChat {
  if (typeof sessionStorage === "undefined") {
    return { scope: "all", messages: [], draft: "" };
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { scope: "all", messages: [], draft: "" };
    const parsed = JSON.parse(raw) as Partial<StoredChat>;
    const validScope = SCOPES.some((s) => s.key === parsed.scope)
      ? (parsed.scope as ScopeKey)
      : "all";
    const validMessages = Array.isArray(parsed.messages)
      ? parsed.messages.filter(
          (m): m is AiChatMessage =>
            Boolean(m) &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
      : [];
    return {
      scope: validScope,
      messages: validMessages,
      draft: typeof parsed.draft === "string" ? parsed.draft : "",
    };
  } catch {
    return { scope: "all", messages: [], draft: "" };
  }
}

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
      .map(
        (w) =>
          `- ${w.title} (${w.subtitle}): ${w.description} | Tags: ${w.tags.join(", ")}`
      )
      .join("\n");
  }
  if (scope === "skills") {
    return content.skills.items
      .map((s) => `- ${s.name} (${s.level}): ${s.description}`)
      .join("\n");
  }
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
  const initial = loadStoredChat();
  const [health, setHealth] = useState<AiHealth | null>(null);
  const [scope, setScope] = useState<ScopeKey>(initial.scope);
  const [messages, setMessages] = useState<AiChatMessage[]>(initial.messages);
  const [draft, setDraft] = useState(initial.draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    getAiHealth().then(setHealth);
  }, []);

  // Persist chat across tab switches and page refreshes within this browser tab session.
  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ scope, messages, draft })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [scope, messages, draft]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  const send = async (customText?: string, customScope?: ScopeKey) => {
    const text = (customText ?? draft).trim();
    const activeScope = customScope ?? scope;
    if (!text || busy) return;

    const nextMessages: AiChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextMessages);
    setDraft("");
    setBusy(true);
    setError("");

    try {
      const res = await askAdminAi({
        section:
          SCOPES.find((s) => s.key === activeScope)?.label || "Portfolio",
        context: buildContext(content, activeScope),
        messages: nextMessages,
      });
      setMessages([
        ...nextMessages,
        { role: "assistant", content: res.text },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      // Restore message into draft if request failed so user doesn't lose what they typed
      setMessages(messages);
      setDraft(text);
    } finally {
      setBusy(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const resetChat = () => {
    setMessages([]);
    setDraft("");
    setError("");
    setCopiedIndex(null);
    inputRef.current?.focus();
  };

  const copyMessage = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => {
        setCopiedIndex((curr) => (curr === index ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="ad-page ad-page-narrow">
      <header className="ad-page-head ad-page-head-row">
        <div>
          <h1>Asisten AI</h1>
          <p>
            Obrolan tersimpan selama tab ini terbuka — aman pindah ke menu lain
            untuk menyalin hasil.
          </p>
        </div>
        {health ? (
          <span
            className={health.configured ? "ad-chip" : "ad-chip ad-chip-warn"}
          >
            {health.configured
              ? `${health.provider} · ${health.model}`
              : "API key belum diisi"}
          </span>
        ) : null}
      </header>

      {health && !health.configured && (
        <div className="ad-note">
          Server proxy AI sudah aktif, tinggal isi <code>AI_API_KEY</code> di{" "}
          <code>/var/www/portfolio/.env.server</code> lalu jalankan{" "}
          <code>pm2 restart portfolio-ai</code>.
        </div>
      )}

      <section className="ad-card ad-chat-shell">
        <div className="ad-chat-bar">
          <label className="ad-chat-scope">
            <span>Konteks</span>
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
          {messages.length > 0 && (
            <button
              type="button"
              className="ad-ghost"
              onClick={resetChat}
              disabled={busy}
            >
              Obrolan baru
            </button>
          )}
        </div>

        <div className="ad-chat-feed">
          {messages.length === 0 ? (
            <div className="ad-chat-empty">
              <p>Pilih aksi cepat atau langsung ketik pertanyaanmu di bawah:</p>
              <div className="ad-ai-presets">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="ad-ghost"
                    disabled={busy}
                    onClick={() => {
                      setScope(preset.scope);
                      send(preset.prompt, preset.scope);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`ad-chat-msg ad-chat-msg-${msg.role}`}
              >
                <div className="ad-chat-msg-head">
                  <span>{msg.role === "user" ? "Kamu" : "Asisten AI"}</span>
                  {msg.role === "assistant" && (
                    <div className="ad-chat-msg-actions">
                      {scope === "about" && (
                        <button
                          type="button"
                          className="ad-link"
                          onClick={() => onApplyAbout(msg.content)}
                        >
                          Terapkan ke About
                        </button>
                      )}
                      <button
                        type="button"
                        className="ad-link"
                        onClick={() => copyMessage(msg.content, idx)}
                      >
                        {copiedIndex === idx ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                  )}
                </div>
                <div className="ad-chat-bubble">{msg.content}</div>
              </div>
            ))
          )}

          {busy && (
            <div className="ad-chat-msg ad-chat-msg-assistant">
              <div className="ad-chat-msg-head">
                <span>Asisten AI</span>
              </div>
              <div className="ad-chat-bubble ad-chat-typing">
                Sedang mengetik…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error ? <p className="ad-error ad-ai-error">{error}</p> : null}

        <div className="ad-chat-composer">
          <textarea
            ref={inputRef}
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ketik pesan atau jawabanmu… (Enter untuk kirim, Shift+Enter baris baru)"
            disabled={busy}
          />
          <button
            type="button"
            className="ad-primary"
            disabled={busy || !draft.trim()}
            onClick={() => send()}
          >
            {busy ? "…" : "Kirim"}
          </button>
        </div>
      </section>
    </div>
  );
};

export default AiAssistant;
