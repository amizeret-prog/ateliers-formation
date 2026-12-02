// Exports du plan : aperçu HTML (et PDF), document Word, classeur Excel de pilotage. Aux couleurs de l'organisation.
import { esc, composeSentence } from "/js/fields.js";
import { DIAG, POSI, filled, num, euros, formulation, budget, prioritaires, periode, moisLabel, dateFr, ganttHtml, mendelowHtml, objLabel } from "./steps.js";

const lib = {};
function loadScript(name, src) {
  if (window[name]) return Promise.resolve(window[name]);
  if (!lib[name]) lib[name] = new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = () => ok(window[name]); s.onerror = ko; document.head.append(s); });
  return lib[name];
}
const colors = (st) => ({ c1: st.c1 || "#1F3A5F", c2: st.c2 || "#E0A100" });
const nonEmpty = (rows, key) => (rows || []).filter((r) => r && filled(r[key]));
const today = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const periodeTxt = (st) => (st.debut || st.fin ? `${moisLabel(st.debut) || "…"} à ${moisLabel(st.fin) || "…"}` : "");
const titre = (st) => st.titre || `Plan de communication${st.org ? " · " + st.org : ""}`;

export function synthese(st) {
  const b = budget(st);
  const O = (st.objectifs || []).map(formulation).filter(Boolean);
  const prio = prioritaires(st);
  const A = nonEmpty(st.actions, "action");
  const fams = [...new Set(A.map((a) => (a.famille || "").split(" · ")[1]).filter(Boolean))];
  const diag = composeSentence(DIAG, st.diag);
  const parts = [];
  parts.push(`${st.org || "Notre organisation"} engage${periodeTxt(st) ? `, de ${periodeTxt(st)},` : ""} un plan de communication${diag ? ` pour résoudre un problème clairement identifié : ${diag.charAt(0).toLowerCase() + diag.slice(1)}` : "."}`);
  if (O.length) parts.push(`Il poursuit ${O.length} objectif${O.length > 1 ? "s" : ""}${O.length > 1 ? ", dont celui-ci" : ""} : ${O[0].charAt(0).toLowerCase() + O[0].slice(1)}`);
  if (prio.length) parts.push(`Il s'adresse en priorité à : ${prio.join(", ")}.`);
  if (filled(st.toit)) parts.push(`Son message central : « ${st.toit} »`);
  if (A.length) parts.push(`Il repose sur ${A.length} actions${fams.length ? ` combinant les leviers ${fams.join(", ")}` : ""}, pour un budget total de ${euros(b.total)}, mesure et réserve comprises.`);
  const K = nonEmpty(st.kpis, "indicateur");
  if (K.length) parts.push(`Il sera piloté par ${K.length} indicateur${K.length > 1 ? "s" : ""}${st.revue ? `, avec une revue ${st.revue.toLowerCase()}` : ""}.`);
  return parts.map((p) => p.replace(/\.\.$/, ".").replace(/([^.»])$/, "$1.")).join(" ");
}

// ---------- Aperçu HTML (base du PDF) ----------
export function buildHtml(st) {
  const { c1, c2 } = colors(st);
  const b = budget(st);
  const table = (cols, rows) => rows.length ? `<table class="dt"><tr>${cols.map((c) => `<th style="background:${c1}">${esc(c[1])}</th>`).join("")}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${typeof c[0] === "function" ? c[0](r) : esc(r[c[0]])}</td>`).join("")}</tr>`).join("")}</table>` : "";
  // Une section : le titre reste toujours collé à son premier bloc (pas de titre orphelin en bas de page).
  const S = (n, t, ...blocks) => { const B = blocks.filter(Boolean); return `<section><div class="avoid-break">${H(n, t)}${B[0] || ""}</div>${B.slice(1).join("")}</section>`; };
  const H = (n, t) => `<h2 style="color:${c1};border-bottom:2px solid ${c2}"><span style="color:${c2}">${n}</span> ${esc(t)}</h2>`;
  const quote = (t) => (t ? `<p class="dq" style="border-left-color:${c2}">${esc(t)}</p>` : "");
  const sw = st.swot || {};
  const swq = (k, t) => `<div class="sq"><b style="color:${c1}">${t}</b><ul>${(sw[k] || []).filter(filled).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  const O = (st.objectifs || []).filter((o) => filled(o.indicateur) || filled(o.public));
  const A = nonEmpty(st.actions, "action");
  const fam = Object.entries(b.famille);
  return `<div class="doc">
  <section class="cover" style="border-top:10px solid ${c1}">
    ${st.logo ? `<img src="${st.logo}" alt="" class="logo">` : ""}
    <div class="kicker" style="color:${c2}">Plan de communication</div>
    <h1 style="color:${c1}">${esc(titre(st))}</h1>
    ${periodeTxt(st) ? `<p class="per">Période : ${esc(periodeTxt(st))}</p>` : ""}
    <p class="by">${esc([st.auteur, st.fonction].filter(filled).join(", "))}${st.org ? `<br>${esc(st.org)}` : ""}<br>${today()}</p>
  </section>
  <div class="html2pdf__page-break"></div>
  ${S("", "Synthèse", `<p class="lead">${esc(synthese(st))}</p>`,
    `<div class="kpis">${[["Objectifs", O.length], ["Publics prioritaires", prioritaires(st).length], ["Actions", A.length], ["Budget total", euros(b.total)]].map(([k, v]) => `<div class="kp" style="background:${c1}"><b style="color:${c2}">${v}</b>${k}</div>`).join("")}</div>`)}
  ${S(1, "Diagnostic", filled(st.contexte) ? `<p>${esc(st.contexte).replace(/\n/g, "<br>")}</p>` : "",
    ["s", "w", "o", "t"].some((k) => (sw[k] || []).some(filled)) ? `<div class="swot">${swq("s", "Forces")}${swq("w", "Faiblesses")}${swq("o", "Opportunités")}${swq("t", "Menaces")}</div>` : "",
    quote(composeSentence(DIAG, st.diag)))}
  ${S(2, "Objectifs", O.length ? `<ol>${O.map((o) => `<li>${esc(formulation(o) || o.indicateur)}${o.niveau ? ` <span class="tag">${esc(o.niveau.split(" · ")[0])}</span>` : ""}</li>`).join("")}</ol>` : "")}
  ${S(3, "Publics", table([["public", "Public"], ["type", "Type"], ["pouvoir", "Pouvoir"], ["interet", "Intérêt"], [(r) => (r.priorite === "1" ? "<b>Prioritaire</b>" : r.priorite === "2" ? "Secondaire" : esc(r.priorite)), "Priorité"], ["attente", "Attentes, craintes"]], nonEmpty(st.publics, "public")),
    `<div class="mend">${mendelowHtml(st.publics, c1)}</div>`)}
  ${S(4, "Positionnement et messages", quote(composeSentence(POSI, st.posi)),
    filled(st.toit) ? `<p><b>Message central :</b> ${esc(st.toit)}</p>` : "",
    table([["pilier", "Pilier"], ["preuve", "Preuve"]], nonEmpty(st.piliers, "pilier")),
    nonEmpty(st.msgs, "message").length ? `<div class="avoid-break"><h3 style="color:${c1}">Par public prioritaire</h3>` + table([["public", "Public"], ["message", "Ce qu'il doit retenir"], ["preuve", "Preuve"]], nonEmpty(st.msgs, "message")) + "</div>" : "")}
  ${S(5, "Mix et plan d'actions", table([["action", "Action"], ["public", "Public"], [(r) => esc((r.objectif || "").replace(/ · .*/, "")), "Objectif"], [(r) => esc((r.famille || "").split(" · ")[0]), "Famille"], ["responsable", "Responsable"], [(r) => esc([moisLabel(r.debut), r.fin && r.fin !== r.debut ? moisLabel(r.fin) : ""].filter(Boolean).join(" à ")), "Période"], [(r) => (num(r.cout) ? euros(num(r.cout)) : ""), "Coût"]], A))}
  ${S(6, "Budget", st.methode ? `<p>Méthode : ${esc(st.methode)}.</p>` : "",
    `<table class="dt"><tr><th style="background:${c1}">Poste</th><th style="background:${c1};text-align:right">Montant</th></tr><tr><td>Actions</td><td class="r">${euros(b.actions)}</td></tr><tr><td>Mesure et évaluation</td><td class="r">${euros(b.mesure)}</td></tr><tr><td>Réserve pour aléas (${num(st.reserve)} %)</td><td class="r">${euros(b.reserve)}</td></tr><tr class="tot"><td>Total</td><td class="r">${euros(b.total)}</td></tr></table>`,
    fam.length ? `<div class="avoid-break"><h3 style="color:${c1}">Répartition par famille</h3>` + table([[(r) => esc(r[0]), "Famille"], [(r) => euros(r[1]), "Montant"], [(r) => (b.actions ? Math.round((r[1] / b.actions) * 100) : 0) + " %", "Part"]], fam) + "</div>" : "")}
  ${S(7, "Calendrier", ganttHtml(st, c1),
    nonEmpty(st.jalons, "jalon").length ? `<div class="avoid-break"><h3 style="color:${c1}">Jalons</h3>` + table([[(r) => dateFr(r.date), "Date"], ["jalon", "Jalon"], ["responsable", "Responsable"]], nonEmpty(st.jalons, "jalon").sort((a, b) => (a.date || "").localeCompare(b.date || ""))) + "</div>" : "")}
  ${S(8, "Pilotage", table([["indicateur", "Indicateur"], ["source", "Source"], ["frequence", "Fréquence"], ["responsable", "Responsable"], ["depart", "Départ"], ["cible", "Cible"], ["alerte", "Alerte"]], nonEmpty(st.kpis, "indicateur")),
    nonEmpty(st.risques, "risque").length ? `<div class="avoid-break"><h3 style="color:${c1}">Risques et parades</h3>` + table([["risque", "Risque"], ["probabilite", "Probabilité"], ["impact", "Impact"], [(r) => esc(r.parade).replace(/\n/g, "<br>"), "Parade"], ["decideur", "Décide"]], nonEmpty(st.risques, "risque")) + "</div>" : "",
    st.revue ? `<p>Revue du plan : <b>${esc(st.revue.toLowerCase())}</b>.</p>` : "")}
  </div>`;
}

export async function exportPdf(st, el) {
  const { downloadPdf, fileSlug } = await import("/js/pdf.js");
  await downloadPdf(el, `plan-de-communication-${fileSlug(st.org || "mon-organisation")}.pdf`);
}

// ---------- Word ----------
function dataUrlBytes(url) {
  const b64 = url.split(",")[1]; const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function imgSize(url) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.onerror = () => ok([200, 80]); i.src = url; }); }

export async function exportDocx(st) {
  const D = await loadScript("docx", "/vendor/docx.iife.js");
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, ImageRun, Header, Footer, PageNumber, BorderStyle, PageBreak } = D;
  const { c1, c2 } = colors(st);
  const C1 = c1.replace("#", "").toUpperCase(), C2 = c2.replace("#", "").toUpperCase();
  const b = budget(st);
  const P = (text, o = {}) => new Paragraph({ spacing: { after: 120 }, ...o, children: [new TextRun({ text: String(text ?? ""), ...(o.run || {}) })] });
  const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 160 }, border: { bottom: { color: C2, size: 12, style: BorderStyle.SINGLE, space: 4 } }, children: [new TextRun({ text: t, color: C1, bold: true, size: 32 })] });
  const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 100 }, children: [new TextRun({ text: t, color: C1, bold: true, size: 26 })] });
  const quote = (t) => (t ? [new Paragraph({ spacing: { before: 120, after: 200 }, indent: { left: 240 }, border: { left: { color: C2, size: 24, style: BorderStyle.SINGLE, space: 8 } }, shading: { type: ShadingType.CLEAR, color: "auto", fill: "F6F4EE" }, children: [new TextRun({ text: t, bold: true, size: 23 })] })] : []);
  const bullets = (arr) => arr.filter(filled).map((x) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [new TextRun(String(x))] }));
  const cell = (text, head = false, fill) => new TableCell({
    shading: head ? { type: ShadingType.CLEAR, color: "auto", fill: C1 } : fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    children: String(text ?? "").split("\n").map((line) => new Paragraph({ children: [new TextRun({ text: line, bold: head, color: head ? "FFFFFF" : "222222", size: 19 })] })),
  });
  const table = (headers, rows) => rows.length ? [new Table({ width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ tableHeader: true, children: headers.map((hd) => cell(hd, true)) }), ...rows.map((r, i) => new TableRow({ children: r.map((c) => cell(c, false, i % 2 ? "F5F6F8" : undefined)) }))] }), new Paragraph({ spacing: { after: 120 } })] : [];

  const cover = [];
  if (st.logo) {
    const [w, h] = await imgSize(st.logo); const W = 170, H = Math.round((h / w) * W) || 60;
    cover.push(new Paragraph({ spacing: { after: 1600 }, children: [new ImageRun({ type: "png", data: dataUrlBytes(st.logo), transformation: { width: W, height: Math.min(H, 110) } })] }));
  } else cover.push(new Paragraph({ spacing: { after: 2200 } }));
  cover.push(P("PLAN DE COMMUNICATION", { run: { color: C2, bold: true, size: 22, characterSpacing: 40 } }),
    new Paragraph({ spacing: { after: 300 }, children: [new TextRun({ text: titre(st), bold: true, size: 56, color: C1 })] }));
  if (periodeTxt(st)) cover.push(P(`Période : ${periodeTxt(st)}`, { run: { size: 24 } }));
  cover.push(new Paragraph({ spacing: { before: 1800 }, children: [new TextRun({ text: [st.auteur, st.fonction].filter(filled).join(", "), size: 22 })] }),
    P(st.org || "", { run: { size: 22, bold: true } }), P(today(), { run: { size: 20, color: "666666" } }), new Paragraph({ children: [new PageBreak()] }));

  const sw = st.swot || {};
  const O = (st.objectifs || []).filter((o) => filled(o.indicateur) || filled(o.public));
  const A = nonEmpty(st.actions, "action");
  const body = [
    H1("Synthèse"), P(synthese(st), { run: { size: 23 } }),
    ...table(["Objectifs", "Publics prioritaires", "Actions", "Budget total"], [[String(O.length), String(prioritaires(st).length), String(A.length), euros(b.total)]]),
    H1("1. Diagnostic"),
    ...(filled(st.contexte) ? st.contexte.split(/\n+/).map((t) => P(t)) : []),
    ...(["s", "w", "o", "t"].some((k) => (sw[k] || []).some(filled)) ? [H2("Analyse SWOT"),
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [
        new TableRow({ children: [cell("Forces", true), cell("Faiblesses", true)] }),
        new TableRow({ children: [cell((sw.s || []).filter(filled).map((x) => "• " + x).join("\n")), cell((sw.w || []).filter(filled).map((x) => "• " + x).join("\n"))] }),
        new TableRow({ children: [cell("Opportunités", true), cell("Menaces", true)] }),
        new TableRow({ children: [cell((sw.o || []).filter(filled).map((x) => "• " + x).join("\n")), cell((sw.t || []).filter(filled).map((x) => "• " + x).join("\n"))] })] }), new Paragraph({})] : []),
    H2("Le problème de communication"), ...quote(composeSentence(DIAG, st.diag)),
    H1("2. Objectifs"),
    ...O.map((o, i) => new Paragraph({ numbering: undefined, spacing: { after: 80 }, children: [new TextRun({ text: `${i + 1}. `, bold: true, color: C1 }), new TextRun(formulation(o) || o.indicateur || ""), new TextRun({ text: o.niveau ? `  (${o.niveau.split(" · ")[0].toLowerCase()})` : "", color: "777777" })] })),
    ...table(["Public", "Indicateur", "Départ", "Cible", "Échéance"], O.map((o) => [o.public, o.indicateur, o.depart, o.cible, dateFr(o.echeance)])),
    H1("3. Publics"),
    ...table(["Public", "Type", "Pouvoir", "Intérêt", "Priorité", "Attentes, craintes"], nonEmpty(st.publics, "public").map((p) => [p.public, p.type, p.pouvoir, p.interet, p.priorite === "1" ? "Prioritaire" : p.priorite === "2" ? "Secondaire" : p.priorite, p.attente])),
    H1("4. Positionnement et messages"),
    ...quote(composeSentence(POSI, st.posi)),
    ...(filled(st.toit) ? [new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: "Message central : ", bold: true, color: C1 }), new TextRun(st.toit)] })] : []),
    ...table(["Pilier", "Preuve"], nonEmpty(st.piliers, "pilier").map((p) => [p.pilier, p.preuve])),
    ...(nonEmpty(st.msgs, "message").length ? [H2("Messages par public prioritaire"), ...table(["Public", "Ce qu'il doit retenir", "Preuve"], nonEmpty(st.msgs, "message").map((m) => [m.public, m.message, m.preuve]))] : []),
    H1("5. Mix et plan d'actions"),
    ...table(["Action", "Public", "Objectif", "Famille", "Responsable", "Période", "Coût"], A.map((a) => [a.action, a.public, (a.objectif || "").replace(/ · .*/, ""), (a.famille || "").split(" · ")[0], a.responsable, [moisLabel(a.debut), a.fin && a.fin !== a.debut ? moisLabel(a.fin) : ""].filter(Boolean).join(" à "), num(a.cout) ? euros(num(a.cout)) : ""])),
    H1("6. Budget"),
    ...(st.methode ? [P(`Méthode de fixation : ${st.methode}.`)] : []),
    ...table(["Poste", "Montant"], [["Actions", euros(b.actions)], ["Mesure et évaluation", euros(b.mesure)], [`Réserve pour aléas (${num(st.reserve)} %)`, euros(b.reserve)], ["Total", euros(b.total)]]),
    ...(b.enveloppe ? [P(`Enveloppe disponible : ${euros(b.enveloppe)}. ${b.total <= b.enveloppe ? "Le plan tient dans l'enveloppe." : "Le plan dépasse l'enveloppe de " + euros(b.total - b.enveloppe) + "."}`)] : []),
    ...(Object.keys(b.famille).length ? [H2("Répartition par famille"), ...table(["Famille", "Montant", "Part"], Object.entries(b.famille).map(([k, v]) => [k, euros(v), (b.actions ? Math.round((v / b.actions) * 100) : 0) + " %"]))] : []),
    H1("7. Calendrier"),
    P("Le diagramme détaillé, mois par mois, figure dans le classeur Excel de pilotage.", { run: { color: "777777", italics: true } }),
    ...table(["Action", "Début", "Fin", "Responsable"], A.map((a) => [a.action, moisLabel(a.debut), moisLabel(a.fin || a.debut), a.responsable])),
    ...(nonEmpty(st.jalons, "jalon").length ? [H2("Jalons"), ...table(["Date", "Jalon", "Responsable"], nonEmpty(st.jalons, "jalon").sort((x, y) => (x.date || "").localeCompare(y.date || "")).map((j) => [dateFr(j.date), j.jalon, j.responsable]))] : []),
    H1("8. Pilotage"),
    H2("Tableau de bord"),
    ...table(["Indicateur", "Source", "Fréquence", "Responsable", "Départ", "Cible", "Alerte"], nonEmpty(st.kpis, "indicateur").map((k) => [k.indicateur, k.source, k.frequence, k.responsable, k.depart, k.cible, k.alerte])),
    ...(nonEmpty(st.risques, "risque").length ? [H2("Risques et parades"), ...table(["Risque", "Probabilité", "Impact", "Parade", "Décide"], nonEmpty(st.risques, "risque").map((r) => [r.risque, r.probabilite, r.impact, r.parade, r.decideur]))] : []),
    ...(st.revue ? [P(`Revue du plan : ${st.revue.toLowerCase()}.`)] : []),
  ];

  const doc = new Document({
    creator: st.auteur || "", title: titre(st),
    styles: { default: { document: { run: { font: "Calibri", size: 21, color: "222222" } } } },
    sections: [{
      properties: { titlePage: true, page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${st.org ? st.org + " · " : ""}Plan de communication`, size: 16, color: "888888" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], size: 16, color: C1 })] })] }) },
      children: [...cover, ...body],
    }],
  });
  const blob = await Packer.toBlob(doc);
  save(blob, `plan-de-communication-${slugName(st)}.docx`);
}

// ---------- Excel de pilotage ----------
const pctOrNum = (v) => {
  const s = String(v ?? "").trim(); if (!s) return null;
  const m = s.replace(/\s/g, "").replace(",", ".").match(/-?\d+(\.\d+)?/); if (!m) return null;
  const n = Number(m[0]); return s.includes("%") ? { v: n / 100, pct: true } : { v: n, pct: false };
};

export async function exportXlsx(st) {
  const ExcelJS = await loadScript("ExcelJS", "/vendor/exceljs.min.js");
  const { c1, c2 } = colors(st);
  const A1 = "FF" + c1.replace("#", "").toUpperCase(), A2 = "FF" + c2.replace("#", "").toUpperCase();
  const wb = new ExcelJS.Workbook(); wb.creator = st.auteur || ""; wb.created = new Date();
  const head = (ws, row, cols) => { const r = ws.getRow(row); cols.forEach((c, i) => { const cell = r.getCell(i + 1); cell.value = c; cell.font = { bold: true, color: { argb: "FFFFFFFF" } }; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: A1 } }; cell.alignment = { vertical: "middle", wrapText: true }; }); r.height = 30; };
  const title = (ws, text, sub) => { ws.getCell("A1").value = text; ws.getCell("A1").font = { bold: true, size: 16, color: { argb: A1 } }; if (sub) { ws.getCell("A2").value = sub; ws.getCell("A2").font = { color: { argb: "FF777777" } }; } };
  const border = { bottom: { style: "thin", color: { argb: "FFE3E4E8" } } };
  const eur = '#,##0 "€"';
  const A = nonEmpty(st.actions, "action");
  const months = periode(st);
  const sub = `${st.org || ""}${periodeTxt(st) ? " · " + periodeTxt(st) : ""}`;

  const ws = wb.addWorksheet("Synthèse", { properties: { tabColor: { argb: A1 } } });

  // Actions et budget
  const wa = wb.addWorksheet("Actions et budget", { views: [{ state: "frozen", ySplit: 4 }], properties: { tabColor: { argb: A1 } } });
  title(wa, "Plan d'actions et suivi budgétaire", sub);
  head(wa, 4, ["Action", "Public", "Objectif", "Famille", "Responsable", "Début", "Fin", "Prévu (€)", "Engagé (€)", "Payé (€)", "Écart (€)", "Statut"]);
  A.forEach((a, i) => {
    const r = 5 + i;
    wa.getRow(r).values = [a.action, a.public || "", (a.objectif || "").replace(/ · .*/, ""), (a.famille || "").split(" · ")[0], a.responsable || "", moisLabel(a.debut), moisLabel(a.fin || a.debut), num(a.cout) || 0, null, null, { formula: `H${r}-I${r}` }, "À lancer"];
    wa.getCell(`L${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"À lancer,En cours,Fait,Reporté,Annulé"'] };
    wa.getRow(r).eachCell((c) => { c.border = border; c.alignment = { vertical: "top", wrapText: true }; });
  });
  const last = 4 + Math.max(A.length, 1), t = last + 2;
  wa.getRow(t).values = ["Total des actions", "", "", "", "", "", "", { formula: `SUM(H5:H${last})` }, { formula: `SUM(I5:I${last})` }, { formula: `SUM(J5:J${last})` }, { formula: `SUM(K5:K${last})` }];
  wa.getRow(t + 1).values = ["Mesure et évaluation", "", "", "", "", "", "", num(st.mesure)];
  wa.getRow(t + 2).values = ["Réserve pour aléas (taux)", "", "", "", "", "", "", (num(st.reserve) || 0) / 100];
  wa.getRow(t + 3).values = ["Réserve pour aléas (€)", "", "", "", "", "", "", { formula: `(H${t}+H${t + 1})*H${t + 2}` }];
  wa.getRow(t + 4).values = ["Budget total", "", "", "", "", "", "", { formula: `H${t}+H${t + 1}+H${t + 3}` }];
  if (num(st.enveloppe)) { wa.getRow(t + 5).values = ["Enveloppe disponible", "", "", "", "", "", "", num(st.enveloppe)]; wa.getRow(t + 6).values = ["Marge restante", "", "", "", "", "", "", { formula: `H${t + 5}-H${t + 4}` }]; }
  for (let r = t; r <= t + 6; r++) { wa.getRow(r).font = { bold: r === t || r === t + 4 }; }
  wa.getCell(`H${t + 2}`).numFmt = "0%";
  wa.getCell(`A${t + 4}`).font = { bold: true, color: { argb: A1 } }; wa.getCell(`H${t + 4}`).font = { bold: true, color: { argb: A1 } };
  ["H", "I", "J", "K"].forEach((c) => (wa.getColumn(c).numFmt = eur)); wa.getCell(`H${t + 2}`).numFmt = "0%";
  [34, 20, 18, 12, 18, 11, 11, 13, 13, 13, 13, 12].forEach((w, i) => (wa.getColumn(i + 1).width = w));
  if (A.length) wa.addConditionalFormatting({ ref: `K5:K${last}`, rules: [{ type: "cellIs", operator: "lessThan", formulae: ["0"], style: { font: { color: { argb: "FFB3261E" }, bold: true } } }] });

  // Calendrier
  const wc = wb.addWorksheet("Calendrier", { views: [{ state: "frozen", xSplit: 1, ySplit: 4 }], properties: { tabColor: { argb: A2 } } });
  title(wc, "Calendrier des actions", sub);
  head(wc, 4, ["Action", ...months.map(moisLabel)]);
  A.forEach((a, i) => {
    const r = wc.getRow(5 + i); r.getCell(1).value = a.action; r.getCell(1).alignment = { wrapText: true };
    const d = a.debut || months[0], f = a.fin || d;
    months.forEach((m, j) => { const c = r.getCell(j + 2); c.border = { left: { style: "hair", color: { argb: "FFE3E4E8" } } }; if (m >= d && m <= f) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: A1 } }; });
  });
  const J = nonEmpty(st.jalons, "jalon").sort((x, y) => (x.date || "").localeCompare(y.date || ""));
  if (J.length) {
    const j0 = 7 + A.length; wc.getCell(`A${j0}`).value = "Jalons"; wc.getCell(`A${j0}`).font = { bold: true, color: { argb: A1 } };
    J.forEach((j, i) => { const r = wc.getRow(j0 + 1 + i); r.getCell(1).value = `${dateFr(j.date)} · ${j.jalon}${j.responsable ? " (" + j.responsable + ")" : ""}`;
      const k = months.indexOf((j.date || "").slice(0, 7)); if (k >= 0) { const c = r.getCell(k + 2); c.value = "◆"; c.font = { color: { argb: A2 }, bold: true }; c.alignment = { horizontal: "center" }; } });
  }
  wc.getColumn(1).width = 38; months.forEach((_, j) => (wc.getColumn(j + 2).width = 9));

  // Tableau de bord
  const wk = wb.addWorksheet("Tableau de bord", { views: [{ state: "frozen", xSplit: 1, ySplit: 4 }], properties: { tabColor: { argb: A1 } } });
  title(wk, "Tableau de bord des indicateurs", "Saisissez chaque mois la valeur mesurée : la dernière valeur et l'avancement se calculent seuls.");
  const K = nonEmpty(st.kpis, "indicateur");
  const fixed = ["Indicateur", "Source", "Fréquence", "Responsable", "Départ", "Cible", "Seuil d'alerte"];
  head(wk, 4, [...fixed, ...months.map(moisLabel), "Dernière valeur", "Avancement"]);
  const firstM = fixed.length + 1, lastM = fixed.length + months.length;
  const col = (n) => { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  K.forEach((k, i) => {
    const r = 5 + i, row = wk.getRow(r);
    const dep = pctOrNum(k.depart), cib = pctOrNum(k.cible), al = pctOrNum(k.alerte);
    row.values = [k.indicateur, k.source || "", k.frequence || "", k.responsable || "", dep ? dep.v : k.depart || "", cib ? cib.v : k.cible || "", al ? al.v : k.alerte || ""];
    const fmt = dep?.pct || cib?.pct ? "0%" : "General";
    ["E", "F", "G"].forEach((c) => (wk.getCell(`${c}${r}`).numFmt = fmt));
    for (let c = firstM; c <= lastM; c++) wk.getCell(`${col(c)}${r}`).numFmt = fmt;
    const rng = `${col(firstM)}${r}:${col(lastM)}${r}`;
    const lv = `${col(lastM + 1)}${r}`;
    wk.getCell(lv).value = { formula: `IFERROR(LOOKUP(2,1/(${rng}<>""),${rng}),"")` }; wk.getCell(lv).numFmt = fmt;
    const av = `${col(lastM + 2)}${r}`;
    wk.getCell(av).value = { formula: `IFERROR(IF(${lv}="","",(${lv}-E${r})/(F${r}-E${r})),"")` }; wk.getCell(av).numFmt = "0%";
    row.eachCell((c) => { c.border = border; c.alignment = { vertical: "top", wrapText: true }; });
  });
  if (K.length) {
    const ref = `${col(lastM + 2)}5:${col(lastM + 2)}${4 + K.length}`;
    wk.addConditionalFormatting({ ref, rules: [{ type: "dataBar", minLength: 0, maxLength: 100, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: A2 } }] });
  }
  wk.getColumn(1).width = 36; [16, 13, 16, 10, 10, 12].forEach((w, i) => (wk.getColumn(i + 2).width = w));
  for (let c = firstM; c <= lastM; c++) wk.getColumn(c).width = 9; wk.getColumn(lastM + 1).width = 13; wk.getColumn(lastM + 2).width = 13;

  // Risques
  const wr = wb.addWorksheet("Risques", { properties: { tabColor: { argb: A2 } } });
  title(wr, "Risques et parades", "Criticité = probabilité × impact (1 à 9).");
  head(wr, 4, ["Risque", "Probabilité", "Impact", "Criticité", "Parade prévue", "Qui décide ?", "Statut"]);
  nonEmpty(st.risques, "risque").forEach((x, i) => {
    const r = 5 + i;
    wr.getRow(r).values = [x.risque, x.probabilite || "", x.impact || "", { formula: `IFERROR(MATCH(B${r},{"Faible","Moyen","Fort"},0)*MATCH(C${r},{"Faible","Moyen","Fort"},0),"")` }, x.parade || "", x.decideur || "", "Surveillé"];
    ["B", "C"].forEach((c) => (wr.getCell(`${c}${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"Faible,Moyen,Fort"'] }));
    wr.getCell(`G${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"Surveillé,Survenu,Traité,Clos"'] };
    wr.getRow(r).eachCell((c) => { c.border = border; c.alignment = { vertical: "top", wrapText: true }; });
  });
  wr.addConditionalFormatting({ ref: "D5:D30", rules: [{ type: "cellIs", operator: "greaterThanOrEqual", formulae: ["6"], style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFF8D7D3" } }, font: { bold: true } } }] });
  [40, 12, 12, 11, 48, 18, 12].forEach((w, i) => (wr.getColumn(i + 1).width = w));

  // Synthèse en premier onglet
  let r0 = 1;
  if (st.logo) {
    const id = wb.addImage({ base64: st.logo, extension: "png" });
    const [w, h] = await imgSize(st.logo);
    ws.addImage(id, { tl: { col: 0, row: 0 }, ext: { width: 160, height: Math.min(80, Math.round((h / w) * 160) || 60) } });
    r0 = 6;
  }
  ws.getCell(`A${r0}`).value = titre(st); ws.getCell(`A${r0}`).font = { bold: true, size: 18, color: { argb: A1 } };
  ws.getCell(`A${r0 + 1}`).value = sub; ws.getCell(`A${r0 + 1}`).font = { color: { argb: "FF777777" } };
  ws.getCell(`A${r0 + 3}`).value = synthese(st); ws.getCell(`A${r0 + 3}`).alignment = { wrapText: true, vertical: "top" };
  ws.mergeCells(`A${r0 + 3}:D${r0 + 3}`); ws.getRow(r0 + 3).height = 120;
  const tb = r0 + 5;
  head(ws, tb, ["Budget", "Montant"]);
  const ref = (cell) => `'Actions et budget'!${cell}`;
  [["Actions (prévu)", ref(`H${t}`)], ["Engagé", ref(`I${t}`)], ["Payé", ref(`J${t}`)], ["Mesure", ref(`H${t + 1}`)], ["Réserve", ref(`H${t + 3}`)], ["Budget total", ref(`H${t + 4}`)]].forEach(([k, f], i) => {
    const r = ws.getRow(tb + 1 + i); r.getCell(1).value = k; r.getCell(2).value = { formula: f }; r.getCell(2).numFmt = eur; r.eachCell((c) => (c.border = border));
  });
  ws.getRow(tb + 6).font = { bold: true, color: { argb: A1 } };
  ws.getCell(`A${tb + 8}`).value = "Onglets : Actions et budget · Calendrier · Tableau de bord · Risques"; ws.getCell(`A${tb + 8}`).font = { italic: true, color: { argb: "FF777777" } };
  ws.getColumn(1).width = 34; ws.getColumn(2).width = 18; ws.getColumn(3).width = 24; ws.getColumn(4).width = 24;

  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `pilotage-plan-de-communication-${slugName(st)}.xlsx`);
}

const slugName = (st) => String(st.org || "mon-organisation").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
function save(blob, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
