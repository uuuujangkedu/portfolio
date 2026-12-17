import { useCallback, useEffect, useState } from "react";
import type { ComponentType } from "react";
import {
  MdAutoAwesome,
  MdBadge,
  MdBuild,
  MdContacts,
  MdHomeWork,
  MdLayers,
  MdMoreHoriz,
  MdPerson,
  MdSettings,
  MdShare,
  MdTimeline,
  MdVerified,
  MdVisibility,
  MdVisibilityOff,
  MdWorkspacePremium,
  MdWork,
} from "react-icons/md";
import AiAssistant from "./AiAssistant";
import { FieldEditor } from "./FieldEditor";
import LanyardEditor from "./LanyardEditor";
import Overview from "./Overview";
import Preview from "./Preview";
import SiteSettingsEditor from "./SiteSettingsEditor";
import { Field, sections, type Section } from "../data/schema";
import {
  currentEmail,
  demoCredentials,
  demoMode,
  hasSession,
  signIn,
  signOut,
} from "../lib/adminAuth";
import {
  loadContent,
  resetContent,
  saveContent,
  type Content,
} from "../lib/content";
import "./admin.css";

const icons: Record<string, ComponentType> = {
  landing: MdHomeWork,
  about: MdPerson,
  whatIDo: MdBuild,
  career: MdTimeline,
  work: MdWork,
  certificates: MdVerified,
  skills: MdWorkspacePremium,
  techStack: MdLayers,
  contact: MdContacts,
  social: MdShare,
};

const PRIMARY_ORDER = [
  "work",
  "certificates",
  "career",
  "skills",
  "landing",
  "about",
  "whatIDo",
  "contact",
  "social",
];

const ADVANCED_KEYS = new Set(["settings", "techStack"]);

const initialsOf = (name: string) =>
  name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

type Brand = { mark: string; image: string };

const BrandMark = ({ brand }: { brand: Brand }) =>
  brand.image ? (
    <span className="ad-brand-mark">
      <img src={brand.image} alt={brand.mark} />
    </span>
  ) : (
    <span className="ad-brand-mark">{brand.mark}</span>
  );

const Login = ({
  onDone,
  brand,
  notice,
}: {
  onDone: () => void;
  brand: Brand;
  notice?: string;
}) => {
  const [email, setEmail] = useState(demoMode ? demoCredentials.email : "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(email, password);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ad-login">
      <form onSubmit={submit}>
        <span className="ad-login-mark">
          {brand.image ? <img src={brand.image} alt={brand.mark} /> : brand.mark}
        </span>
        <h1>Masuk Dashboard</h1>
        <p className="ad-login-sub">
          {notice ||
            (demoMode
              ? "Mode demo: tanpa server, data hanya tersimpan di browser ini."
              : "Masuk dengan akun admin Supabase kamu. Sesi otomatis berakhir saat tab ditutup.")}
        </p>
        <label className="ad-field">
          <span>Email / ID</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>
        <label className="ad-field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error ? <p className="ad-error">{error}</p> : null}
        <button type="submit" className="ad-primary ad-full" disabled={busy}>
          {busy ? "Masuk…" : "Masuk"}
        </button>

        {demoMode ? (
          <div className="ad-login-note">
            <strong>Akun demo</strong>
            <dl>
              <dt>Email</dt>
              <dd>{demoCredentials.email}</dd>
              <dt>Password</dt>
              <dd>{demoCredentials.password}</dd>
            </dl>
            <span>
              Untuk login sungguhan, isi <code>VITE_SUPABASE_URL</code> dan{" "}
              <code>VITE_SUPABASE_ANON_KEY</code>.
            </span>
          </div>
        ) : null}
      </form>
    </div>
  );
};

const AdminApp = () => {
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [page, setPage] = useState<string>("overview");
  const [content, setContent] = useState<Content | null>(null);
  const [saved, setSaved] = useState<Content | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loginNotice, setLoginNotice] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [siteBrand, setSiteBrand] = useState<Brand>({ mark: "MRF", image: "" });

  useEffect(() => {
    loadContent()
      .then((loaded) => {
        const admin = loaded.admin;
        setSiteBrand({
          mark: admin?.brandMark?.trim() || loaded.loader.initials || "MRF",
          image: admin?.brandImage?.trim() || "",
        });
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    hasSession()
      .then(async (ok) => {
        setSignedIn(ok);
        if (ok) setEmail(await currentEmail());
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    currentEmail().then(setEmail).catch(() => undefined);
    loadContent().then((loaded) => {
      const withAdmin = {
        ...loaded,
        admin: (loaded as Partial<Content>).admin ?? {
          displayName: loaded.landing.firstName,
          avatarInitials: initialsOf(
            `${loaded.landing.firstName} ${loaded.landing.lastName}`
          ),
          brandMark: loaded.loader.initials,
          brandImage: "",
        },
      };
      setContent(withAdmin);
      setSaved(withAdmin);
    });
  }, [signedIn]);

  const dirty = content !== null && saved !== null && content !== saved;

  const save = useCallback(async () => {
    if (!content) return;
    setStatus("Menyimpan…");
    setError("");
    try {
      await saveContent(content);
      setSaved(content);
      setStatus("Tersimpan");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(
        /row-level security|violates|permission denied|42501/i.test(message)
          ? `${message} — Supabase menolak penulisan. Pastikan policy "owner write" di tabel site_content memakai UID akun yang sedang login (cek: select id, email from auth.users;), lalu keluar dan masuk lagi.`
          : /jwt|expired|not authenticated|401/i.test(message)
            ? `${message} — sesi login kedaluwarsa. Klik Keluar lalu masuk lagi.`
            : /failed to fetch|network/i.test(message)
              ? `${message} — koneksi ke Supabase gagal. Cek internet lalu coba lagi.`
              : message
      );
      setStatus("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [content]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty) save();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dirty, save]);

  const discard = () => {
    if (!saved) return;
    setContent(saved);
    setStatus("Perubahan dibatalkan");
    setError("");
  };

  const reset = async () => {
    const sure = window.confirm(
      "Hapus semua perubahan dan kembalikan ke konten bawaan?"
    );
    if (!sure) return;
    setStatus("Mengembalikan…");
    const fresh = await resetContent();
    setContent(fresh);
    setSaved(fresh);
    setStatus("Kembali ke bawaan");
  };

  // Auto sign-out after 30 minutes of inactivity to protect forgotten open tabs.
  useEffect(() => {
    if (!signedIn) return;
    const IDLE_MS = 30 * 60 * 1000;
    let timer = window.setTimeout(() => {
      signOut().finally(() => {
        setSignedIn(false);
        setContent(null);
        setSaved(null);
        setLoginNotice("Sesi berakhir otomatis karena tidak ada aktivitas selama 30 menit.");
      });
    }, IDLE_MS);

    let lastReset = Date.now();
    const bump = () => {
      const now = Date.now();
      if (now - lastReset < 15_000) return;
      lastReset = now;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        signOut().finally(() => {
          setSignedIn(false);
          setContent(null);
          setSaved(null);
          setLoginNotice("Sesi berakhir otomatis karena tidak ada aktivitas selama 30 menit.");
        });
      }, IDLE_MS);
    };

    const events = ["pointerdown", "keydown", "scroll", "mousemove"] as const;
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, bump));
    };
  }, [signedIn]);

  if (checking) return <div className="ad-login">Memeriksa sesi…</div>;
  if (!signedIn)
    return (
      <Login
        onDone={() => {
          setLoginNotice("");
          setSignedIn(true);
        }}
        brand={siteBrand}
        notice={loginNotice}
      />
    );
  if (!content) return <div className="ad-login">Memuat konten…</div>;

  const activeSection = sections.find((section) => section.key === page);
  const sectionValue = activeSection
    ? (content as Record<string, unknown>)[activeSection.key]
    : undefined;

  const primarySections: Section[] = PRIMARY_ORDER.map((key) =>
    sections.find((s) => s.key === key)
  ).filter((s): s is Section => Boolean(s));

  const advancedSections: Section[] = sections.filter(
    (s) => s.key === "techStack"
  );

  const admin = (content as Partial<Content>).admin;
  const brandMark = admin?.brandMark?.trim() || content.loader.initials;
  const brand: Brand = {
    mark: brandMark,
    image: admin?.brandImage?.trim() || "",
  };
  const displayName = admin?.displayName?.trim() || content.landing.firstName;
  const avatarInitials =
    admin?.avatarInitials?.trim() ||
    initialsOf(`${content.landing.firstName} ${content.landing.lastName}`);

  const renderNavButton = (section: Section) => {
    const Icon = icons[section.key] ?? MdBuild;
    const raw = (content as Record<string, unknown>)[section.key];
    const count = Array.isArray(raw)
      ? raw.length
      : section.key === "skills" && Array.isArray(content.skills.items)
        ? content.skills.items.length
        : undefined;

    return (
      <button
        type="button"
        key={section.key}
        className={page === section.key ? "active" : ""}
        onClick={() => setPage(section.key)}
      >
        <Icon />
        <span>{section.label}</span>
        {count !== undefined ? (
          <span className="ad-nav-count">{count}</span>
        ) : null}
      </button>
    );
  };

  return (
    <div className="ad-shell">
      <aside className="ad-side">
        <div className="ad-brand">
          <BrandMark brand={brand} />
          <div className="ad-brand-meta">
            <span className="ad-brand-name">Portfolio Admin</span>
            <span className="ad-user-mail">{email || displayName}</span>
          </div>
          <span className="ad-avatar" aria-hidden>
            {avatarInitials}
          </span>
        </div>

        <nav aria-label="Menu konten">
          <button
            type="button"
            className={page === "overview" ? "active" : ""}
            onClick={() => setPage("overview")}
          >
            <MdHomeWork />
            <span>Beranda</span>
          </button>
          <button
            type="button"
            className={page === "ai" ? "active" : ""}
            onClick={() => setPage("ai")}
          >
            <MdAutoAwesome />
            <span>Asisten AI</span>
          </button>

          <div className="ad-nav-group-label">Konten utama</div>
          <button
            type="button"
            className={page === "lanyard" ? "active" : ""}
            onClick={() => setPage("lanyard")}
          >
            <MdBadge />
            <span>Foto Lanyard</span>
          </button>
          {primarySections.map(renderNavButton)}

          <details
            className="ad-nav-details"
            open={ADVANCED_KEYS.has(page) || undefined}
          >
            <summary>Pengaturan lanjutan</summary>
            <div className="ad-nav-sub">
              <button
                type="button"
                className={page === "settings" ? "active" : ""}
                onClick={() => setPage("settings")}
              >
                <MdSettings />
                <span>Pengaturan situs</span>
              </button>
              {advancedSections.map(renderNavButton)}
            </div>
          </details>
        </nav>

        <div className="ad-side-foot">
          <a href="/" target="_blank" rel="noreferrer">
            Buka situs ↗
          </a>
          <button
            type="button"
            onClick={() => signOut().then(() => setSignedIn(false))}
          >
            Keluar
          </button>
        </div>
      </aside>

      <main className="ad-main">
        <div className="ad-topbar">
          <div className="ad-topbar-left">
            {dirty ? (
              <span className="ad-dirty-dot">Belum disimpan</span>
            ) : status ? (
              <span className="ad-status">{status}</span>
            ) : (
              <span className="ad-status-muted">
                {page === "lanyard"
                  ? "Foto Lanyard"
                  : page === "ai"
                    ? "Asisten AI"
                    : page === "settings"
                      ? "Pengaturan situs"
                      : activeSection
                        ? activeSection.label
                        : "Beranda"}
              </span>
            )}
          </div>

          <div className="ad-topbar-actions">
            {page !== "overview" && page !== "ai" && page !== "settings" && (
              <button
                type="button"
                className={`ad-ghost${showPreview ? " is-active" : ""}`}
                onClick={() => setShowPreview((v) => !v)}
              >
                {showPreview ? <MdVisibilityOff /> : <MdVisibility />}
                <span>{showPreview ? "Tutup pratinjau" : "Pratinjau"}</span>
              </button>
            )}
            {dirty && (
              <button type="button" className="ad-ghost" onClick={discard}>
                Batal
              </button>
            )}
            <button
              type="button"
              className="ad-primary"
              onClick={save}
              disabled={!dirty}
            >
              Simpan
            </button>
            <details className="ad-more-menu">
              <summary aria-label="Opsi lainnya" title="Opsi lainnya">
                <MdMoreHoriz />
              </summary>
              <div className="ad-more-panel">
                <button type="button" className="ad-danger-item" onClick={reset}>
                  Reset ke konten bawaan
                </button>
              </div>
            </details>
          </div>
        </div>

        {demoMode ? (
          <p className="ad-note">
            Mode demo tanpa server: perubahan hanya tersimpan di browser ini.
          </p>
        ) : null}
        {error ? <p className="ad-error">{error}</p> : null}

        {page === "overview" ? (
          <Overview content={content} onOpen={setPage} />
        ) : page === "ai" ? (
          <AiAssistant
            content={content}
            onApplyAbout={(nextParagraph) => {
              setContent({
                ...content,
                about: { ...content.about, paragraph: nextParagraph },
              });
              setStatus("Diterapkan ke About Me — klik Simpan untuk mempublikasikan");
              setPage("about");
            }}
          />
        ) : page === "settings" ? (
          <div className="ad-page ad-page-narrow">
            <header className="ad-page-head">
              <h1>Pengaturan situs</h1>
              <p>
                Atur judul tab, inisial logo, layar loading, dan tautan navbar
                lalu tekan Simpan (Ctrl+S).
              </p>
            </header>
            <SiteSettingsEditor content={content} onChange={setContent} />
          </div>
        ) : page === "lanyard" ? (
          <div
            className={
              showPreview
                ? "ad-page ad-editor-split"
                : "ad-page ad-page-narrow"
            }
          >
            <div>
              <header className="ad-page-head">
                <h1>Foto Lanyard</h1>
                <p>
                  Ganti foto depan, foto belakang, dan label kartu lanyard lalu
                  tekan Simpan (Ctrl+S).
                </p>
              </header>
              <section className="ad-card">
                <LanyardEditor
                  landing={content.landing}
                  onChange={(nextLanding) =>
                    setContent({ ...content, landing: nextLanding })
                  }
                />
              </section>
            </div>

            {showPreview && (
              <Preview
                key={previewKey}
                page="lanyard"
                content={content}
                onRefresh={() => setPreviewKey((value) => value + 1)}
              />
            )}
          </div>
        ) : (
          <div
            className={
              showPreview
                ? "ad-page ad-editor-split"
                : "ad-page ad-page-narrow"
            }
          >
            <div>
              <header className="ad-page-head">
                <h1>{activeSection?.label}</h1>
                <p>
                  {activeSection?.type === "list"
                    ? "Klik salah satu baris untuk mengedit, atau tekan + Tambah."
                    : "Ubah kolom yang diperlukan lalu tekan Simpan (Ctrl+S)."}
                </p>
              </header>

              <section className="ad-card">
                {activeSection?.type === "group"
                  ? activeSection.fields.map((field) => {
                      const groupVal = (sectionValue ?? {}) as Record<
                        string,
                        unknown
                      >;
                      return (
                        <FieldEditor
                          key={`${activeSection.key}.${field.key}`}
                          field={field}
                          value={groupVal[field.key]}
                          onChange={(next) =>
                            setContent({
                              ...content,
                              [activeSection.key]: {
                                ...groupVal,
                                [field.key]: next,
                              },
                            } as Content)
                          }
                          onSiblingPatch={(patch) =>
                            setContent({
                              ...content,
                              [activeSection.key]: {
                                ...groupVal,
                                ...patch,
                              },
                            } as Content)
                          }
                        />
                      );
                    })
                  : activeSection && (
                      <FieldEditor
                        key={activeSection.key}
                        field={{ ...activeSection, type: "list" } as Field}
                        value={sectionValue}
                        onChange={(next) =>
                          setContent({
                            ...content,
                            [activeSection.key]: next,
                          } as Content)
                        }
                      />
                    )}
              </section>
            </div>

            {showPreview && (
              <Preview
                key={previewKey}
                page={page}
                content={content}
                onRefresh={() => setPreviewKey((value) => value + 1)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminApp;
