(() => {
  "use strict";
  const dialog = document.getElementById("photo-viewer");
  const full = document.getElementById("viewer-image");
  const caption = document.getElementById("viewer-caption");
  if (!dialog || !full || !caption) return;
  let opener = null;
  document.addEventListener("click", e => {
    const button = e.target.closest("button[data-enlarge]");
    if (!button) return;
    const image = button.querySelector("img");
    if (!image) return;
    const source = image.currentSrc || image.src;
    if (!source) return;
    opener = button;
    full.src = source;
    full.alt = image.alt || "Fotografia ampliada";
    caption.textContent = button.closest("figure")?.querySelector("figcaption")?.textContent.trim() || full.alt;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else window.open(source, "_blank", "noopener");
  });
  dialog.querySelector(".viewer-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { full.removeAttribute("src"); caption.textContent = ""; opener?.focus(); });
})();