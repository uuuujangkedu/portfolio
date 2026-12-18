const GEIST_HREF =
  "https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&display=swap";

if (typeof document !== "undefined") {
  const existing = document.querySelector(`link[rel="stylesheet"][href="${GEIST_HREF}"]`);
  if (!existing) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = GEIST_HREF;
    document.head.appendChild(link);
  }
}
