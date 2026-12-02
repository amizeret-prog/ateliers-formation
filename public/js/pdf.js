// Génère un vrai fichier PDF à partir d'un élément de la page (bibliothèque chargée à la demande).
let loading = null;
function load() {
  if (window.html2pdf) return Promise.resolve();
  if (!loading) loading = new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "/vendor/html2pdf.bundle.min.js";
    s.onload = ok; s.onerror = ko;
    document.head.append(s);
  });
  return loading;
}

export async function downloadPdf(el, filename) {
  await load();
  document.body.classList.add("pdf-mode");
  window.__pdfBusy = true;
  try {
    await window.html2pdf().set({
      margin: [12, 12, 14, 12],
      filename,
      image: { type: "jpeg", quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: [".avoid-break", "tr", ".card", ".matrix", ".gantt", ".swot", ".kpis", ".dq", "h2", "h3", "li"] },
    }).from(el).save();
  } finally {
    window.__pdfBusy = false;
    document.body.classList.remove("pdf-mode");
  }
}

export const fileSlug = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
