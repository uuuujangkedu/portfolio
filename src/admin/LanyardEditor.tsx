import { useState } from "react";
import type { Content } from "../lib/content";
import { FieldEditor } from "./FieldEditor";

type Landing = Content["landing"];

type Props = {
  landing: Landing;
  onChange: (next: Landing) => void;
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
    if ("photo" in patch) setFrontBroken(false);
    if ("backPhoto" in patch) setBackBroken(false);
    onChange({ ...landing, ...patch });
  };

  return (
    <div className="ad-lanyard-layout">
      <div className="ad-lanyard-stage">
        <div className="ad-lanyard-stage-head">
          <span>Pratinjau kartu ({flipped ? "Belakang" : "Depan"})</span>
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
          Rasio kartu potret 3:4. Klik kartu atau tombol di atas untuk cek sisi
          depan &amp; belakang.
        </p>
      </div>

      <div className="ad-lanyard-fields">
        <FieldEditor
          field={{
            key: "photo",
            label: "Foto lanyard depan",
            type: "image",
            note: "Upload & crop langsung, atau tempel URL gambar. Kosongkan untuk foto acak.",
          }}
          value={landing.photo}
          onChange={(next) => update({ photo: String(next ?? "") })}
        />

        <FieldEditor
          field={{
            key: "backPhoto",
            label: "Foto lanyard belakang",
            type: "image",
            note: "Tampil saat pengunjung mengklik kartu lanyard untuk membaliknya.",
          }}
          value={landing.backPhoto}
          onChange={(next) => update({ backPhoto: String(next ?? "") })}
        />

        <FieldEditor
          field={{
            key: "cardFrontTag",
            label: "Label singkat di kartu depan",
            type: "text",
            note: "Tampil di pojok bawah kartu depan (khusus tampilan desktop).",
          }}
          value={landing.cardFrontTag}
          onChange={(next) => update({ cardFrontTag: String(next ?? "") })}
        />
      </div>
    </div>
  );
};

export default LanyardEditor;
