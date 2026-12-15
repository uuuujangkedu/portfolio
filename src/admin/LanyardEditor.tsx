import { useState } from "react";
import { MdCloudUpload, MdDeleteOutline } from "react-icons/md";
import type { Content } from "../lib/content";
import { FieldEditor } from "./FieldEditor";
import ImageCropper from "./ImageCropper";

type Landing = Content["landing"];

type Props = {
  landing: Landing;
  onChange: (next: Landing) => void;
};

type PhotoSlotProps = {
  title: string;
  subtitle: string;
  value: string;
  onChange: (url: string) => void;
};

const LanyardPhotoSlot = ({
  title,
  subtitle,
  value,
  onChange,
}: PhotoSlotProps) => {
  const [draft, setDraft] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const pickFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    setDraft(file);
  };

  if (draft) {
    return (
      <div className="ad-lanyard-slot">
        <div className="ad-lanyard-slot-head">
          <strong>{title}</strong>
        </div>
        <ImageCropper
          file={draft}
          onCancel={() => setDraft(null)}
          onDone={(url) => {
            setDraft(null);
            onChange(url);
          }}
        />
      </div>
    );
  }

  return (
    <div className="ad-lanyard-slot">
      <div className="ad-lanyard-slot-head">
        <div>
          <strong>{title}</strong>
          <small>{subtitle}</small>
        </div>
        {value ? (
          <button
            type="button"
            className="ad-danger-quiet"
            onClick={() => onChange("")}
            title="Hapus foto dan gunakan foto acak"
          >
            <MdDeleteOutline />
            <span>Hapus</span>
          </button>
        ) : null}
      </div>

      <label
        className={`ad-dropzone${dragging ? " is-dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pickFile(e.dataTransfer.files?.[0]);
        }}
      >
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            pickFile(file);
          }}
        />
        <MdCloudUpload className="ad-dropzone-icon" />
        <div className="ad-dropzone-copy">
          <strong>
            {value ? "Klik untuk ganti foto" : "Klik untuk pilih foto"}
          </strong>
          <span>atau tarik file gambar ke sini (JPG, PNG, WebP)</span>
        </div>
      </label>

      <details className="ad-url-fallback">
        <summary>Atau tempel URL gambar</summary>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://… atau /images/foto.webp"
        />
      </details>
    </div>
  );
};

const LanyardEditor = ({ landing, onChange }: Props) => {
  const [flipped, setFlipped] = useState(false);
  const [frontBroken, setFrontBroken] = useState(false);
  const [backBroken, setBackBroken] = useState(false);

  const frontSrc = landing.photo?.trim() || "";
  const backSrc = landing.backPhoto?.trim() || "";
  const initials = `${landing.firstName?.trim().charAt(0) || ""}${
    landing.lastName?.trim().charAt(0) || ""
  }`;

  const update = (patch: Partial<Landing>) => {
    if ("photo" in patch) {
      setFrontBroken(false);
      setFlipped(false);
    }
    if ("backPhoto" in patch) {
      setBackBroken(false);
      setFlipped(true);
    }
    onChange({ ...landing, ...patch });
  };

  return (
    <div className="ad-lanyard-layout">
      <div className="ad-lanyard-stage">
        <div className="ad-lanyard-stage-head">
          <span>Pratinjau ({flipped ? "Belakang" : "Depan"})</span>
          <button
            type="button"
            className="ad-ghost"
            onClick={() => setFlipped((v) => !v)}
          >
            Balik kartu
          </button>
        </div>

        <button
          type="button"
          className="ad-lanyard-card-btn"
          onClick={() => setFlipped((v) => !v)}
          title="Klik untuk membalik kartu"
        >
          <div className={`ad-lanyard-card${flipped ? " is-flipped" : ""}`}>
            <div className="ad-lanyard-face">
              {frontSrc && !frontBroken ? (
                <img
                  src={frontSrc}
                  alt="Foto lanyard depan"
                  onError={() => setFrontBroken(true)}
                />
              ) : (
                <span className="ad-lanyard-fallback">{initials || "?"}</span>
              )}
              <div className="ad-lanyard-caption">
                <strong>{landing.firstName}</strong>
                <span>{landing.lastName}</span>
                <em>{landing.cardFrontTag || landing.rolePrimary}</em>
              </div>
            </div>

            <div className="ad-lanyard-face ad-lanyard-back">
              {backSrc && !backBroken ? (
                <img
                  src={backSrc}
                  alt="Foto lanyard belakang"
                  onError={() => setBackBroken(true)}
                />
              ) : (
                <span className="ad-lanyard-fallback">{initials || "?"}</span>
              )}
            </div>
          </div>
        </button>

        <p className="ad-lanyard-hint">
          Rasio potret 3:4. Klik kartu untuk melihat sisi depan &amp; belakang.
        </p>
      </div>

      <div className="ad-lanyard-fields">
        <LanyardPhotoSlot
          title="Foto sisi depan"
          subtitle="Tampil pertama di hero halaman depan"
          value={landing.photo ?? ""}
          onChange={(url) => update({ photo: url })}
        />

        <LanyardPhotoSlot
          title="Foto sisi belakang"
          subtitle="Tampil saat pengunjung mengklik kartu untuk membaliknya"
          value={landing.backPhoto ?? ""}
          onChange={(url) => update({ backPhoto: url })}
        />

        <FieldEditor
          field={{
            key: "cardFrontTag",
            label: "Label singkat di kartu depan",
            type: "text",
            note: "Tampil di pojok bawah kartu depan (khusus desktop).",
          }}
          value={landing.cardFrontTag}
          onChange={(next) => update({ cardFrontTag: String(next ?? "") })}
        />
      </div>
    </div>
  );
};

export default LanyardEditor;
