import { supabase } from "./supabase";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export async function uploadPdf(file: File): Promise<string> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    throw new Error("File harus berformat PDF (.pdf).");
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error("Ukuran PDF terlalu besar (maksimal 10 MB).");
  }
  if (!supabase) {
    throw new Error(
      "Upload PDF membutuhkan Supabase. Di mode demo, masukkan path atau URL PDF secara manual."
    );
  }

  const base =
    file.name
      .replace(/\.pdf$/i, "")
      .replace(/[^a-zA-Z0-9.-]/g, "-")
      .replace(/-+/g, "-") || "CV";
  const path = `cv/${Date.now()}-${base}.pdf`;

  const { error } = await supabase.storage
    .from("images")
    .upload(path, file, { contentType: "application/pdf", upsert: false });

  if (error) throw new Error(error.message);
  return supabase.storage.from("images").getPublicUrl(path).data.publicUrl;
}
