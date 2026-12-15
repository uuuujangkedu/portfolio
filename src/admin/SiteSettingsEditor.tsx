import type { Content } from "../lib/content";
import { FieldEditor } from "./FieldEditor";

type Props = {
  content: Content;
  onChange: (next: Content) => void;
};

const SiteSettingsEditor = ({ content, onChange }: Props) => {
  const sharedInitials = content.navbar.initials || content.loader.initials || "MRF";

  return (
    <div className="ad-settings-stack">
      <section className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Identitas &amp; SEO</h2>
            <p>Judul tab browser dan inisial yang tampil di navbar &amp; loading screen</p>
          </div>
        </div>

        <FieldEditor
          field={{ key: "title", label: "Judul tab browser", type: "text" }}
          value={content.seo.title}
          onChange={(next) =>
            onChange({
              ...content,
              seo: { ...content.seo, title: String(next ?? "") },
            })
          }
        />

        <FieldEditor
          field={{
            key: "initials",
            label: "Inisial logo (navbar & loading)",
            type: "text",
            maxLength: 5,
            note: "Otomatis disamakan antara pojok navbar dan layar loading.",
          }}
          value={sharedInitials}
          onChange={(next) => {
            const val = String(next ?? "");
            onChange({
              ...content,
              navbar: { ...content.navbar, initials: val },
              loader: { ...content.loader, initials: val },
            });
          }}
        />
      </section>

      <section className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Layar loading</h2>
            <p>Teks berjalan dan kecepatan transisi saat halaman dibuka</p>
          </div>
        </div>

        <FieldEditor
          field={{
            key: "speed",
            label: "Kecepatan loading",
            type: "select",
            options: ["Santai", "Normal", "Cepat", "Ngebut"],
          }}
          value={content.loader.speed}
          onChange={(next) =>
            onChange({
              ...content,
              loader: { ...content.loader, speed: String(next ?? "Cepat") },
            })
          }
        />

        <FieldEditor
          field={{
            key: "marqueeWords",
            label: "Kata berjalan di loading screen",
            type: "strings",
          }}
          value={content.loader.marqueeWords}
          onChange={(next) =>
            onChange({
              ...content,
              loader: {
                ...content.loader,
                marqueeWords: Array.isArray(next) ? (next as string[]) : [],
              },
            })
          }
        />
      </section>

      <section className="ad-card">
        <div className="ad-card-head">
          <div>
            <h2>Menu navigasi</h2>
            <p>Daftar tautan di bagian atas situs</p>
          </div>
        </div>

        <FieldEditor
          field={{
            key: "links",
            label: "Menu navbar",
            type: "list",
            fields: [
              { key: "label", label: "Label", type: "text" },
              { key: "href", label: "Tujuan (mis. #work)", type: "text" },
            ],
          }}
          value={content.navbar.links}
          onChange={(next) =>
            onChange({
              ...content,
              navbar: {
                ...content.navbar,
                links: Array.isArray(next)
                  ? (next as Content["navbar"]["links"])
                  : [],
              },
            })
          }
        />
      </section>
    </div>
  );
};

export default SiteSettingsEditor;
