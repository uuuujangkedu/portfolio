import type { Content } from "../lib/content";
import { getSiteUpdatedLabel } from "../lib/content";
import { isRemote } from "../lib/supabase";

type Props = {
  content: Content;
  onOpen: (key: string) => void;
};

const Overview = ({ content, onOpen }: Props) => {
  const socials = [...content.social.icons, ...content.contact.socials];
  const displayName =
    (content as Partial<Content>).admin?.displayName?.trim() ||
    content.landing.firstName;
  const placeholderImages = content.work.filter((project) =>
    project.image.includes("placeholder")
  ).length;
  const siteUpdated = getSiteUpdatedLabel(content.contact.siteUpdated);
  const resumeUpdated = content.social.resumeUpdated?.trim() || "Belum diisi";

  const checks = [
    {
      label: "Nama & peran hero terisi",
      ok: Boolean(
        content.landing.firstName &&
          content.landing.rolePrimary &&
          content.landing.roleSecondary
      ),
      detail: `${content.landing.firstName.trim()} · ${content.landing.roleIntro}`,
      key: "landing",
    },
    {
      label: "Judul tab browser diset",
      ok: content.seo.title.trim().length > 0,
      detail: content.seo.title,
      key: "settings",
    },
    {
      label: "Semua project pakai gambar asli",
      ok: placeholderImages === 0,
      detail:
        placeholderImages === 0
          ? "Tidak ada placeholder"
          : `${placeholderImages} masih placeholder`,
      key: "work",
    },
    {
      label: "Semua project punya link",
      ok: content.work.every((project) => project.link.trim().length > 0),
      detail: `${content.work.filter((p) => p.link.trim()).length}/${content.work.length} terisi`,
      key: "work",
    },
    {
      label: "Tombol CV / Resume aktif",
      ok: content.social.showResume,
      detail: content.social.showResume
        ? `${content.social.resume} (${resumeUpdated})`
        : "Dimatikan",
      key: "social",
    },
    {
      label: "Tautan sosial valid",
      ok: socials.every((item) => /^https?:\/\//.test(item.url)),
      detail: `${socials.filter((s) => /^https?:\/\//.test(s.url)).length}/${socials.length} valid`,
      key: "contact",
    },
    {
      label: "Status ketersediaan terisi",
      ok: content.contact.status.trim().length > 0,
      detail: content.contact.status,
      key: "contact",
    },
  ];

  if (content.certificates.length) {
    const valid = content.certificates.filter((cert) =>
      /^https?:\/\//.test(cert.url)
    ).length;
    checks.push({
      label: "Link kredensial sertifikat valid",
      ok: valid === content.certificates.length,
      detail: `${valid}/${content.certificates.length} valid`,
      key: "certificates",
    });
  }

  const failing = checks.filter((check) => !check.ok);

  const quickActions = [
    {
      key: "work",
      title: "Project",
      meta: `${content.work.length} tampil`,
      desc: "Tambah, urutkan, atau ganti gambar project",
    },
    {
      key: "certificates",
      title: "Sertifikat",
      meta: `${content.certificates.length} item`,
      desc: "Kelola kartu sertifikat & link kredensial",
    },
    {
      key: "social",
      title: "CV & Tautan Sosial",
      meta: `CV · ${resumeUpdated}`,
      desc: "Atur link resume, tanggal update CV, dan ikon sosial",
    },
    {
      key: "lanyard",
      title: "Foto Lanyard",
      meta: content.landing.photo ? "Foto terpasang" : "Foto acak",
      desc: "Upload & atur foto depan, belakang, dan label kartu lanyard",
    },
  ];

  return (
    <div className="ad-page ad-page-narrow">
      <header className="ad-page-head ad-page-head-row">
        <div>
          <h1>Beranda</h1>
          <p>
            Halo, <strong>{displayName}</strong> ·{" "}
            {isRemote() ? "Tersinkron ke Supabase" : "Mode demo lokal"}
            {siteUpdated ? ` · Update terakhir ${siteUpdated}` : ""}
          </p>
        </div>
        <span className={failing.length ? "ad-chip ad-chip-warn" : "ad-chip"}>
          {failing.length === 0
            ? "Semua siap"
            : `${failing.length} perlu dilengkapi`}
        </span>
      </header>

      {failing.length > 0 && (
        <section className="ad-card ad-card-warn">
          <div className="ad-card-head">
            <div>
              <h2>Perlu perhatian</h2>
              <p>Klik baris untuk langsung melengkapi</p>
            </div>
          </div>
          <ul className="ad-checks">
            {failing.map((check) => (
              <li key={check.label}>
                <button type="button" onClick={() => onOpen(check.key)}>
                  <span className="ad-dot warn" />
                  <strong>{check.label}</strong>
                  <span className="ad-check-detail">{check.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="ad-section-block">
        <div className="ad-section-label">Aksi cepat</div>
        <div className="ad-quick-grid">
          {quickActions.map((action) => (
            <button
              type="button"
              className="ad-quick-card"
              key={action.key}
              onClick={() => onOpen(action.key)}
            >
              <div className="ad-quick-top">
                <strong>{action.title}</strong>
                <span>{action.meta}</span>
              </div>
              <p>{action.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Project tampil</h2>
            <p>Urutan slide di bagian My Works</p>
          </div>
          <button
            type="button"
            className="ad-link"
            onClick={() => onOpen("work")}
          >
            Kelola semua →
          </button>
        </div>
        <ul className="ad-list">
          {content.work.slice(0, 4).map((project, index) => (
            <li key={project.title + index}>
              <img src={project.image} alt="" />
              <div>
                <strong>{project.title}</strong>
                <span>{project.category}</span>
              </div>
              <span className="ad-index">
                {String(index + 1).padStart(2, "0")}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <details className="ad-drawer">
        <summary>
          <span>Pemeriksaan konten</span>
          <span className="ad-drawer-meta">
            {checks.length - failing.length}/{checks.length} lolos
          </span>
        </summary>
        <ul className="ad-checks">
          {checks.map((check) => (
            <li key={check.label}>
              <button type="button" onClick={() => onOpen(check.key)}>
                <span className={check.ok ? "ad-dot ok" : "ad-dot warn"} />
                <strong>{check.label}</strong>
                <span className="ad-check-detail">{check.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
};

export default Overview;
