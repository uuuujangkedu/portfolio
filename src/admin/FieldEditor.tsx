import { useState } from "react";
import type { Field } from "../data/schema";
import { formatDateLabel } from "../lib/content";
import { safeHref } from "../lib/safeUrl";
import { uploadPdf } from "../lib/uploadFile";
import ImageCropper from "./ImageCropper";

type Props = {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  onSiblingPatch?: (patch: Record<string, unknown>) => void;
};

const emptyValue = (field: Field): unknown => {
  if (field.type === "boolean") return false;
  if (field.type === "select") return field.options?.[0] ?? "";
  if (field.type === "strings" || field.type === "imageList") return [];
  if (field.type === "group") return {};
  return "";
};

// A new row starts blank instead of borrowing the last row's text.
const blankItem = (field: Field): Record<string, unknown> =>
  Object.fromEntries(
    (field.fields ?? []).map((child) => [child.key, emptyValue(child)])
  );

const Note = ({ note }: { note?: string }) =>
  note ? <em className="ad-field-note">{note}</em> : null;

const ListField = ({ field, value, onChange }: Props) => {
  const items = (value ?? []) as Record<string, unknown>[];
  const [openIndex, setOpenIndex] = useState<number | null>(
    items.length <= 2 ? 0 : null
  );

  const titleKey = field.fields?.[0]?.key ?? "";
  const subKey = field.fields?.[1]?.key ?? "";
  const imageField = field.fields?.find((child) => child.type === "image");

  const update = (index: number, next: Record<string, unknown>) =>
    onChange(items.map((item, i) => (i === index ? next : item)));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
    if (openIndex === from) setOpenIndex(to);
    else if (openIndex === to) setOpenIndex(from);
  };

  const remove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
    if (openIndex === index) setOpenIndex(null);
    else if (openIndex !== null && openIndex > index) setOpenIndex(openIndex - 1);
  };

  const add = () => {
    onChange([...items, blankItem(field)]);
    setOpenIndex(items.length);
  };

  return (
    <div className="ad-list-editor">
      <div className="ad-list-toolbar">
        <span className="ad-list-summary">
          {field.label} · <strong>{items.length}</strong> item
        </span>
        <button type="button" className="ad-add-btn" onClick={add}>
          + Tambah
        </button>
      </div>

      {items.length === 0 ? (
        <p className="ad-empty">Belum ada item. Klik "+ Tambah" untuk mulai.</p>
      ) : null}

      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const title = String(item[titleKey] ?? "").trim() || `Item ${index + 1}`;
        const subtitle =
          subKey && subKey !== imageField?.key
            ? String(item[subKey] ?? "").trim()
            : "";
        const thumb = imageField ? String(item[imageField.key] ?? "").trim() : "";

        return (
          <div className={`ad-item${isOpen ? " is-open" : ""}`} key={index}>
            <div className="ad-item-bar">
              <button
                type="button"
                className="ad-item-toggle"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
              >
                <span className="ad-item-num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {thumb ? <img className="ad-item-thumb" src={thumb} alt="" /> : null}
                <span className="ad-item-titles">
                  <strong>{title}</strong>
                  {subtitle ? <small>{subtitle}</small> : null}
                </span>
                <span className="ad-item-caret">{isOpen ? "Tutup" : "Edit"}</span>
              </button>
              <div className="ad-item-actions">
                <button
                  type="button"
                  className="ad-icon-btn"
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  title="Pindah ke atas"
                  aria-label="Pindah ke atas"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="ad-icon-btn"
                  onClick={() => move(index, index + 1)}
                  disabled={index === items.length - 1}
                  title="Pindah ke bawah"
                  aria-label="Pindah ke bawah"
                >
                  ↓
                </button>
              </div>
            </div>

            {isOpen && (
              <div className="ad-item-body">
                {field.fields?.map((child) => (
                  <FieldEditor
                    key={child.key}
                    field={child}
                    value={item[child.key]}
                    onChange={(next) =>
                      update(index, { ...item, [child.key]: next })
                    }
                    onSiblingPatch={(patch) =>
                      update(index, { ...item, ...patch })
                    }
                  />
                ))}
                <div className="ad-item-footer">
                  <button
                    type="button"
                    className="ad-danger-quiet"
                    onClick={() => remove(index)}
                  >
                    Hapus item ini
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Every branch spreads the previous value, so keys missing from the schema
// survive a round trip instead of being dropped on save.
export const FieldEditor = ({ field, value, onChange, onSiblingPatch }: Props) => {
  if (field.type === "group") {
    const group = (value ?? {}) as Record<string, unknown>;
    return (
      <fieldset className="ad-fieldset">
        <legend>{field.label}</legend>
        {field.fields?.map((child) => (
          <FieldEditor
            key={child.key}
            field={child}
            value={group[child.key]}
            onChange={(next) => onChange({ ...group, [child.key]: next })}
            onSiblingPatch={(patch) => onChange({ ...group, ...patch })}
          />
        ))}
      </fieldset>
    );
  }

  if (field.type === "list") {
    return <ListField field={field} value={value} onChange={onChange} />;
  }

  if (field.type === "imageList") {
    const list = (value ?? []) as string[];
    const put = (index: number, next: string) =>
      onChange(list.map((v, i) => (i === index ? next : v)));
    const move = (from: number, to: number) => {
      if (to < 0 || to >= list.length) return;
      const next = [...list];
      [next[from], next[to]] = [next[to], next[from]];
      onChange(next);
    };
    return (
      <div className="ad-list-editor">
        <div className="ad-list-toolbar">
          <span className="ad-list-summary">
            {field.label} · <strong>{list.length}</strong> gambar
          </span>
          <button
            type="button"
            className="ad-add-btn"
            onClick={() => onChange([...list, ""])}
          >
            + Tambah
          </button>
        </div>
        {list.map((entry, index) => (
          <div className="ad-item is-open" key={index}>
            <div className="ad-item-bar">
              <div className="ad-item-toggle ad-item-static">
                <span className="ad-item-num">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="ad-item-titles">
                  <strong>Gambar {index + 1}</strong>
                </span>
              </div>
              <div className="ad-item-actions">
                <button
                  type="button"
                  className="ad-icon-btn"
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  aria-label="Pindah ke atas"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="ad-icon-btn"
                  onClick={() => move(index, index + 1)}
                  disabled={index === list.length - 1}
                  aria-label="Pindah ke bawah"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="ad-danger-quiet"
                  onClick={() => onChange(list.filter((_, i) => i !== index))}
                >
                  Hapus
                </button>
              </div>
            </div>
            <div className="ad-item-body">
              <ImageField
                field={{ key: "", label: "", type: "image" }}
                value={entry}
                onChange={(next) => put(index, String(next))}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (field.type === "strings") {
    const list = (value ?? []) as string[];
    return (
      <fieldset className="ad-fieldset">
        <legend>{field.label}</legend>
        {list.map((entry, index) => (
          <div className="ad-row" key={index}>
            <input
              value={entry}
              onChange={(e) =>
                onChange(list.map((v, i) => (i === index ? e.target.value : v)))
              }
            />
            <button
              type="button"
              className="ad-danger-quiet"
              onClick={() => onChange(list.filter((_, i) => i !== index))}
            >
              Hapus
            </button>
          </div>
        ))}
        <button
          type="button"
          className="ad-add-inline"
          onClick={() => onChange([...list, ""])}
        >
          + Tambah baris
        </button>
      </fieldset>
    );
  }

  if (field.type === "textarea") {
    return (
      <label className="ad-field">
        <span>{field.label}</span>
        <Note note={field.note} />
        <textarea
          rows={4}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    );
  }

  if (field.type === "boolean") {
    return (
      <label className="ad-field ad-check">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>
          {field.label}
          <Note note={field.note} />
        </span>
      </label>
    );
  }

  if (field.type === "select") {
    return (
      <label className="ad-field">
        <span>{field.label}</span>
        <Note note={field.note} />
        <select
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        >
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (field.type === "image") {
    return (
      <ImageField
        field={field}
        value={value}
        onChange={onChange}
        onSiblingPatch={onSiblingPatch}
      />
    );
  }

  if (field.type === "file") {
    return (
      <FileField
        field={field}
        value={value}
        onChange={onChange}
        onSiblingPatch={onSiblingPatch}
      />
    );
  }

  return (
    <label className="ad-field">
      <span>{field.label}</span>
      <Note note={field.note} />
      <input
        value={String(value ?? "")}
        maxLength={field.maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
};

const ImageField = ({ field, value, onChange, onSiblingPatch }: Props) => {
  const [draft, setDraft] = useState<File | null>(null);

  if (draft) {
    return (
      <ImageCropper
        file={draft}
        onCancel={() => setDraft(null)}
        onDone={(url) => {
          setDraft(null);
          if (field.autoDateKey && onSiblingPatch) {
            onSiblingPatch({
              [field.key]: url,
              [field.autoDateKey]: formatDateLabel(new Date().toISOString()),
            });
          } else {
            onChange(url);
          }
        }}
      />
    );
  }

  return (
    <div className="ad-field">
      {field.label ? <span>{field.label}</span> : null}
      <Note note={field.note} />
      <div className="ad-row">
        <input
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/namafile.webp atau https://…"
        />
        <label className="ad-upload">
          Upload
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) setDraft(file);
            }}
          />
        </label>
        {value ? (
          <button
            type="button"
            className="ad-danger-quiet"
            onClick={() => onChange("")}
          >
            Hapus
          </button>
        ) : null}
      </div>
      {value ? <img className="ad-preview" src={String(value)} alt="" /> : null}
    </div>
  );
};

const FileField = ({ field, value, onChange, onSiblingPatch }: Props) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadedInfo, setUploadedInfo] = useState("");

  const handleFile = async (file: File) => {
    setUploading(true);
    setError("");
    setUploadedInfo("");
    try {
      const url = await uploadPdf(file);
      const todayLabel = formatDateLabel(new Date().toISOString());
      if (field.autoDateKey && onSiblingPatch) {
        onSiblingPatch({
          [field.key]: url,
          [field.autoDateKey]: todayLabel,
        });
        setUploadedInfo(
          `Terunggah · tanggal update otomatis diatur ke ${todayLabel} (klik Simpan untuk mempublikasikan).`
        );
      } else {
        onChange(url);
        setUploadedInfo("PDF terunggah (klik Simpan untuk mempublikasikan).");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="ad-field">
      {field.label ? <span>{field.label}</span> : null}
      <Note note={field.note} />
      <div className="ad-row">
        <input
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/CV.pdf atau https://…"
        />
        <label className={`ad-upload${uploading ? " is-busy" : ""}`}>
          {uploading ? "Mengunggah…" : "Upload PDF"}
          <input
            type="file"
            accept={field.accept || "application/pdf,.pdf"}
            hidden
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) handleFile(file);
            }}
          />
        </label>
        {safeHref(String(value ?? "")) ? (
          <a
            className="ad-file-open"
            href={safeHref(String(value ?? ""))}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buka ↗
          </a>
        ) : null}
      </div>
      {uploadedInfo ? <span className="ad-field-ok">{uploadedInfo}</span> : null}
      {error ? <span className="ad-field-error">{error}</span> : null}
    </div>
  );
};
