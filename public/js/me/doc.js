// Exports de la stratégie de marque employeur : aperçu HTML (et PDF), Word, Excel de pilotage. Aux couleurs de l'organisation.
import { esc } from "/js/fields.js";
import { filled, num, euros, periode, moisLabel, dateFr, ganttHtml, fenetreHtml, matriceCibles, promesseText, prioritaires, budget, FAMILLES, ZONES } from "./steps.js";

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
const titre = (st) => st.titre || `Stratégie de marque employeur${st.org ? " · " + st.org : ""}`;
const SC = { "Révéler": "révéler (l'expérience est bonne, l'image est faible ou floue)", "Réaligner": "réaligner (corriger d'abord les pratiques, ensuite communiquer)", "Repositionner": "repositionner (redéfinir la promesse et les populations prioritaires)" };
const evpRows = (st) => FAMILLES.map((f) => [f, st.evp?.[f]?.Position || ""]).filter(([, v]) => v);

export function synthese(st) {
  const prio = prioritaires(st);
  const P = nonEmpty(st.piliers, "pilier");
  const A = nonEmpty(st.actions, "action");
  const K = nonEmpty(st.kpis, "indicateur");
  const parts = [];
  parts.push(`${st.org || "Notre organisation"} engage${periodeTxt(st) ? `, de ${periodeTxt(st)},` : ""} une démarche de marque employeur${st.scenario ? ` dont le scénario est de ${SC[st.scenario] || st.scenario.toLowerCase()}` : ""}.`);
  if (filled(st.atout)) parts.push(`Son principal atout caché : ${st.atout.replace(/\.$/, "")}.`);
  if (filled(st.angle)) parts.push(`Son angle mort à traiter : ${st.angle.replace(/\.$/, "")}.`);
  if (prio.length) parts.push(`Elle s'adresse en priorité à : ${prio.join(", ")}.`);
  const pr = promesseText(st.promesse);
  if (pr) parts.push(`Sa promesse : « ${pr} »`);
  if (P.length) parts.push(`Elle repose sur ${P.length} piliers${P.some((p) => p.statut === "Chantier à mener") ? `, dont ${P.filter((p) => p.statut === "Chantier à mener").length} à rendre vrais avant d'être communiqués` : ""}.`);
  if (A.length) parts.push(`Le plan compte ${A.length} action${A.length > 1 ? "s" : ""}${budget(st) ? ` pour un budget de ${euros(budget(st))}` : ""}.`);
  if (K.length) parts.push(`Il sera piloté par ${K.length} indicateur${K.length > 1 ? "s" : ""}${st.revue ? `, avec une revue ${st.revue.toLowerCase()}` : ""}.`);
  return parts.map((p) => p.replace(/\.\.$/, ".").replace(/([^.»])$/, "$1.")).join(" ");
}

// ---------- Aperçu HTML (base du PDF) ----------
export function buildHtml(st) {
  const { c1, c2 } = colors(st);
  const table = (cols, rows) => rows.length ? `<table class="dt"><tr>${cols.map((c) => `<th style="background:${c1}">${esc(c[1])}</th>`).join("")}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${typeof c[0] === "function" ? c[0](r) : esc(r[c[0]])}</td>`).join("")}</tr>`).join("")}</table>` : "";
  const S = (n, t, ...blocks) => { const B = blocks.filter(Boolean); return `<section><div class="avoid-break">${H(n, t)}${B[0] || ""}</div>${B.slice(1).join("")}</section>`; };
  const H = (n, t) => `<h2 style="color:${c1};border-bottom:2px solid ${c2}"><span style="color:${c2}">${n}</span> ${esc(t)}</h2>`;
  const quote = (t) => (t ? `<p class="dq" style="border-left-color:${c2}">${esc(t)}</p>` : "");
  const A = nonEmpty(st.actions, "action");
  const K = nonEmpty(st.kpis, "indicateur");
  const P = nonEmpty(st.piliers, "pilier");
  return `<div class="doc">
  <section class="cover" style="border-top:10px solid ${c1}">
    ${st.logo ? `<img src="${st.logo}" alt="" class="logo">` : ""}
    <div class="kicker" style="color:${c2}">Marque employeur</div>
    <h1 style="color:${c1}">${esc(titre(st))}</h1>
    ${periodeTxt(st) ? `<p class="per">Période : ${esc(periodeTxt(st))}</p>` : ""}
    <p class="by">${esc([st.auteur, st.fonction].filter(filled).join(", "))}${st.org ? `<br>${esc(st.org)}` : ""}<br>${today()}</p>
  </section>
  <div class="html2pdf__page-break"></div>
  ${S("", "Synthèse", `<p class="lead">${esc(synthese(st))}</p>`,
    `<div class="kpis">${[["Cibles prioritaires", prioritaires(st).length], ["Piliers", P.length], ["Actions", A.length], ["Indicateurs", K.length]].map(([k, v]) => `<div class="kp" style="background:${c1}"><b style="color:${c2}">${v}</b>${k}</div>`).join("")}</div>`)}
  ${S(1, "Diagnostic", filled(st.contexte) ? `<p>${esc(st.contexte).replace(/\n/g, "<br>")}</p>` : "",
    ["vitrine", "atout", "angle", "inexplore"].some((k) => filled(st[k])) ? `<h3 style="color:${c1}">La fenêtre de l'employeur</h3>${fenetreHtml(st)}` : "",
    nonEmpty(st.sources, "source").length ? `<div class="avoid-break"><h3 style="color:${c1}">Sources d'écoute</h3>` + table([["source", "Source"], [(r) => esc(moisLabel(r.quand)), "Quand"], ["responsable", "Responsable"]], nonEmpty(st.sources, "source")) + "</div>" : "",
    st.scenario ? `<p><b>Scénario retenu :</b> ${esc(SC[st.scenario] || st.scenario)}${filled(st.pourquoi) ? `. ${esc(st.pourquoi)}` : ""}</p>` : "")}
  ${S(2, "Cibles", table([["cible", "Population"], ["type", "Type"], ["criticite", "Criticité"], ["rarete", "Marché"], [(r) => (r.priorite === "Prioritaire" ? "<b>Prioritaire</b>" : esc(r.priorite)), "Priorité"], ["attentes", "Ce qui la décide"]], nonEmpty(st.cibles, "cible")),
    nonEmpty(st.cibles, "cible").length ? `<div class="mend">${matriceCibles(st.cibles, prioritaires(st))}</div>` : "")}
  ${S(3, "Plateforme de marque", filled(st.raison) ? `<p><b>Raison d'être :</b> ${esc(st.raison)}</p>` : "",
    quote(promesseText(st.promesse)),
    table([["pilier", "Pilier"], ["preuve", "Preuve"], ["statut", "Statut"]], P),
    evpRows(st).length ? `<div class="avoid-break"><h3 style="color:${c1}">Position face aux concurrents</h3>` + table([[(r) => esc(r[0]), "Famille"], [(r) => esc(r[1]), "Position"]], evpRows(st)) + "</div>" : "",
    [st.ton, st.interdits, st.signature].some(filled) ? `<p>${filled(st.ton) ? `<b>Ton :</b> ${esc(st.ton)}<br>` : ""}${filled(st.interdits) ? `<b>Ce que l'on ne dit jamais :</b> ${esc(st.interdits)}<br>` : ""}${filled(st.signature) ? `<b>Signature :</b> « ${esc(st.signature)} »` : ""}</p>` : "",
    (st.crash || []).length ? `<p><b>Crash-test :</b> ${(st.crash || []).length}/5 (${esc((st.crash || []).join(", "))})</p>` : "")}
  ${S(4, "Plan d'actions", table([["action", "Action"], ["cible", "Cible"], ["levier", "Levier"], ["responsable", "Responsable"], [(r) => esc([moisLabel(r.debut), r.fin && r.fin !== r.debut ? moisLabel(r.fin) : ""].filter(Boolean).join(" à ")), "Période"], [(r) => (num(r.cout) ? euros(num(r.cout)) : ""), "Coût"]], A),
    budget(st) ? `<p><b>Budget des actions :</b> ${euros(budget(st))}</p>` : "",
    ganttHtml(st, c1),
    nonEmpty(st.jalons, "jalon").length ? `<div class="avoid-break"><h3 style="color:${c1}">Jalons</h3>` + table([[(r) => dateFr(r.date), "Date"], ["jalon", "Jalon"], ["responsable", "Responsable"]], nonEmpty(st.jalons, "jalon").sort((a, b) => (a.date || "").localeCompare(b.date || ""))) + "</div>" : "")}
  ${S(5, "Pilotage", table([["zone", "Zone"], ["indicateur", "Indicateur"], ["miroir", "Miroir"], ["outil", "Outil"], ["frequence", "Fréquence"], ["depart", "Départ"], ["cible", "Cible"], ["decision", "Si ça bouge"]], K.sort((a, b) => ZONES.indexOf(a.zone) - ZONES.indexOf(b.zone))),
    (st.parties || []).length ? `<p><b>Partagé avec :</b> ${esc(st.parties.join(", "))}</p>` : "",
    st.revue ? `<p>Revue : <b>${esc(st.revue.toLowerCase())}</b>.</p>` : "")}
  </div>`;
}

export async function exportPdf(st, el) {
  const { downloadPdf, fileSlug } = await import("/js/pdf.js");
  await downloadPdf(el, `marque-employeur-${fileSlug(st.org || "mon-organisation")}.pdf`);
}

// ---------- Word ----------
function dataUrlBytes(url) { const b64 = url.split(",")[1]; const bin = atob(b64); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
function imgSize(url) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.onerror = () => ok([200, 80]); i.src = url; }); }

export async function exportDocx(st) {
  const D = await loadScript("docx", "/vendor/docx.iife.js");
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, ImageRun, Header, Footer, PageNumber, BorderStyle, PageBreak } = D;
  const { c1, c2 } = colors(st);
  const C1 = c1.replace("#", "").toUpperCase(), C2 = c2.replace("#", "").toUpperCase();
  const P = (text, o = {}) => new Paragraph({ spacing: { after: 120 }, ...o, children: [new TextRun({ text: String(text ?? ""), ...(o.run || {}) })] });
  const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 160 }, border: { bottom: { color: C2, size: 12, style: BorderStyle.SINGLE, space: 4 } }, children: [new TextRun({ text: t, color: C1, bold: true, size: 32 })] });
  const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 100 }, children: [new TextRun({ text: t, color: C1, bold: true, size: 26 })] });
  const quote = (t) => (t ? [new Paragraph({ spacing: { before: 120, after: 200 }, indent: { left: 240 }, border: { left: { color: C2, size: 24, style: BorderStyle.SINGLE, space: 8 } }, shading: { type: ShadingType.CLEAR, color: "auto", fill: "F6F4EE" }, children: [new TextRun({ text: t, bold: true, size: 23 })] })] : []);
  const kv = (k, v) => (filled(v) ? [new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: k + " : ", bold: true, color: C1 }), new TextRun(String(v))] })] : []);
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
  cover.push(P("MARQUE EMPLOYEUR", { run: { color: C2, bold: true, size: 22, characterSpacing: 40 } }),
    new Paragraph({ spacing: { after: 300 }, children: [new TextRun({ text: titre(st), bold: true, size: 56, color: C1 })] }));
  if (periodeTxt(st)) cover.push(P(`Période : ${periodeTxt(st)}`, { run: { size: 24 } }));
  cover.push(new Paragraph({ spacing: { before: 1800 }, children: [new TextRun({ text: [st.auteur, st.fonction].filter(filled).join(", "), size: 22 })] }),
    P(st.org || "", { run: { size: 22, bold: true } }), P(today(), { run: { size: 20, color: "666666" } }), new Paragraph({ children: [new PageBreak()] }));

  const A = nonEmpty(st.actions, "action");
  const K = nonEmpty(st.kpis, "indicateur").sort((a, b) => ZONES.indexOf(a.zone) - ZONES.indexOf(b.zone));
  const Pl = nonEmpty(st.piliers, "pilier");
  const fen = [["La vitrine (connu de nous et des candidats)", st.vitrine], ["L'atout caché (connu de nous, ignoré à l'extérieur)", st.atout], ["L'angle mort (connu à l'extérieur, ignoré en interne)", st.angle], ["La zone inexplorée", st.inexplore]].filter(([, v]) => filled(v));
  const body = [
    H1("Synthèse"), P(synthese(st), { run: { size: 23 } }),
    ...table(["Cibles prioritaires", "Piliers", "Actions", "Indicateurs"], [[String(prioritaires(st).length), String(Pl.length), String(A.length), String(K.length)]]),
    H1("1. Diagnostic"),
    ...(filled(st.contexte) ? st.contexte.split(/\n+/).map((t) => P(t)) : []),
    ...(fen.length ? [H2("La fenêtre de l'employeur"), ...table(["Zone", "Constat"], fen)] : []),
    ...(nonEmpty(st.sources, "source").length ? [H2("Sources d'écoute"), ...table(["Source", "Quand", "Responsable"], nonEmpty(st.sources, "source").map((s) => [s.source, moisLabel(s.quand), s.responsable]))] : []),
    ...kv("Scénario retenu", st.scenario ? SC[st.scenario] || st.scenario : ""), ...kv("Pourquoi", st.pourquoi),
    H1("2. Cibles"),
    ...table(["Population", "Type", "Criticité", "Marché", "Priorité", "Ce qui la décide"], nonEmpty(st.cibles, "cible").map((c) => [c.cible, c.type, c.criticite, c.rarete, c.priorite, c.attentes])),
    H1("3. Plateforme de marque"),
    ...kv("Raison d'être", st.raison),
    ...quote(promesseText(st.promesse)),
    ...table(["Pilier", "Preuve", "Statut"], Pl.map((p) => [p.pilier, p.preuve, p.statut])),
    ...(evpRows(st).length ? [H2("Position face aux concurrents"), ...table(["Famille de bénéfices", "Position"], evpRows(st))] : []),
    ...kv("Ton", st.ton), ...kv("Ce que l'on ne dit jamais", st.interdits), ...kv("Signature", filled(st.signature) ? `« ${st.signature} »` : ""),
    ...kv("Crash-test", (st.crash || []).length ? `${st.crash.length}/5 (${st.crash.join(", ")})` : ""),
    H1("4. Plan d'actions"),
    ...table(["Action", "Cible", "Levier", "Responsable", "Période", "Coût"], A.map((a) => [a.action, a.cible, a.levier, a.responsable, [moisLabel(a.debut), a.fin && a.fin !== a.debut ? moisLabel(a.fin) : ""].filter(Boolean).join(" à "), num(a.cout) ? euros(num(a.cout)) : ""])),
    ...(budget(st) ? [P(`Budget des actions : ${euros(budget(st))}.`, { run: { bold: true } })] : []),
    P("Le calendrier mois par mois figure dans le classeur Excel de pilotage.", { run: { color: "777777", italics: true } }),
    ...(nonEmpty(st.jalons, "jalon").length ? [H2("Jalons"), ...table(["Date", "Jalon", "Responsable"], nonEmpty(st.jalons, "jalon").sort((x, y) => (x.date || "").localeCompare(y.date || "")).map((j) => [dateFr(j.date), j.jalon, j.responsable]))] : []),
    H1("5. Pilotage"),
    ...table(["Zone", "Indicateur", "Miroir", "Outil", "Départ", "Cible", "Si ça bouge"], K.map((k) => [k.zone, k.indicateur, k.miroir, k.outil, k.depart, k.cible, k.decision])),
    ...kv("Partagé avec", (st.parties || []).join(", ")), ...kv("Revue", st.revue ? st.revue.toLowerCase() : ""),
  ];
  const doc = new Document({
    creator: st.auteur || "", title: titre(st),
    styles: { default: { document: { run: { font: "Calibri", size: 21, color: "222222" } } } },
    sections: [{
      properties: { titlePage: true, page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${st.org ? st.org + " · " : ""}Marque employeur`, size: 16, color: "888888" })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], size: 16, color: C1 })] })] }) },
      children: [...cover, ...body],
    }],
  });
  save(await Packer.toBlob(doc), `marque-employeur-${slugName(st)}.docx`);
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
  const A = nonEmpty(st.actions, "action");
  const months = periode(st);
  const sub = `${st.org || ""}${periodeTxt(st) ? " · " + periodeTxt(st) : ""}`;
  const col = (n) => { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

  const ws = wb.addWorksheet("Plateforme", { properties: { tabColor: { argb: A1 } } });

  const wk = wb.addWorksheet("Tableau de bord", { views: [{ state: "frozen", xSplit: 2, ySplit: 4 }], properties: { tabColor: { argb: A2 } } });
  title(wk, "Tableau de bord de la marque employeur", "Saisissez chaque mois la valeur mesurée : la dernière valeur et l'avancement se calculent seuls.");
  const K = nonEmpty(st.kpis, "indicateur").sort((a, b) => ZONES.indexOf(a.zone) - ZONES.indexOf(b.zone));
  const fixed = ["Zone", "Indicateur", "Miroir", "Outil", "Fréquence", "Responsable", "Départ", "Cible", "Seuil d'alerte"];
  head(wk, 4, [...fixed, ...months.map(moisLabel), "Dernière valeur", "Avancement", "Si ça bouge, nous…"]);
  const firstM = fixed.length + 1, lastM = fixed.length + months.length;
  K.forEach((k, i) => {
    const r = 5 + i, row = wk.getRow(r);
    const dep = pctOrNum(k.depart), cib = pctOrNum(k.cible), al = pctOrNum(k.alerte);
    row.values = [k.zone || "", k.indicateur, k.miroir || "", k.outil || "", k.frequence || "", k.responsable || "", dep ? dep.v : k.depart || "", cib ? cib.v : k.cible || "", al ? al.v : k.alerte || ""];
    const fmt = dep?.pct || cib?.pct ? "0%" : "General";
    ["G", "H", "I"].forEach((c) => (wk.getCell(`${c}${r}`).numFmt = fmt));
    for (let c = firstM; c <= lastM; c++) wk.getCell(`${col(c)}${r}`).numFmt = fmt;
    const rng = `${col(firstM)}${r}:${col(lastM)}${r}`, lv = `${col(lastM + 1)}${r}`, av = `${col(lastM + 2)}${r}`;
    wk.getCell(lv).value = { formula: `IFERROR(LOOKUP(2,1/(${rng}<>""),${rng}),"")` }; wk.getCell(lv).numFmt = fmt;
    wk.getCell(av).value = { formula: `IFERROR(IF(${lv}="","",(${lv}-G${r})/(H${r}-G${r})),"")` }; wk.getCell(av).numFmt = "0%";
    wk.getCell(`${col(lastM + 3)}${r}`).value = k.decision || "";
    row.eachCell((c) => { c.border = border; c.alignment = { vertical: "top", wrapText: true }; });
  });
  if (K.length) wk.addConditionalFormatting({ ref: `${col(lastM + 2)}5:${col(lastM + 2)}${4 + K.length}`, rules: [{ type: "dataBar", minLength: 0, maxLength: 100, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: A2 } }] });
  [11, 34, 22, 20, 12, 16, 10, 10, 11].forEach((w, i) => (wk.getColumn(i + 1).width = w));
  for (let c = firstM; c <= lastM; c++) wk.getColumn(c).width = 9; wk.getColumn(lastM + 1).width = 13; wk.getColumn(lastM + 2).width = 13; wk.getColumn(lastM + 3).width = 36;

  const wa = wb.addWorksheet("Plan d'actions", { views: [{ state: "frozen", ySplit: 4 }], properties: { tabColor: { argb: A1 } } });
  title(wa, "Plan d'actions", sub);
  head(wa, 4, ["Action", "Cible", "Levier", "Responsable", "Début", "Fin", "Coût prévu (€)", "Engagé (€)", "Statut", "Commentaire"]);
  A.forEach((a, i) => {
    const r = 5 + i;
    wa.getRow(r).values = [a.action, a.cible || "", a.levier || "", a.responsable || "", moisLabel(a.debut), moisLabel(a.fin || a.debut), num(a.cout) || 0, null, "À lancer", ""];
    wa.getCell(`I${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"À lancer,En cours,Fait,Reporté,Annulé"'] };
    wa.getRow(r).eachCell((c) => { c.border = border; c.alignment = { vertical: "top", wrapText: true }; });
  });
  const last = 4 + Math.max(A.length, 1), t = last + 2;
  wa.getRow(t).values = ["Total", "", "", "", "", "", { formula: `SUM(G5:G${last})` }, { formula: `SUM(H5:H${last})` }];
  wa.getRow(t).font = { bold: true, color: { argb: A1 } };
  ["G", "H"].forEach((c) => (wa.getColumn(c).numFmt = '#,##0 "€"'));
  [40, 22, 24, 18, 11, 11, 14, 13, 12, 30].forEach((w, i) => (wa.getColumn(i + 1).width = w));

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
  wc.getColumn(1).width = 40; months.forEach((_, j) => (wc.getColumn(j + 2).width = 9));

  // Plateforme en premier onglet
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
  ws.mergeCells(`A${r0 + 3}:C${r0 + 3}`); ws.getRow(r0 + 3).height = 130;
  let r = r0 + 5;
  head(ws, r, ["Élément", "Contenu", "Statut"]); r++;
  const line = (k, v, s = "") => { if (!filled(v)) return; const row = ws.getRow(r++); row.values = [k, v, s]; row.eachCell((c) => { c.border = border; c.alignment = { vertical: "top", wrapText: true }; }); row.getCell(1).font = { bold: true, color: { argb: A1 } }; };
  line("Raison d'être", st.raison); line("Promesse", promesseText(st.promesse), (st.crash || []).length === 5 ? "Crash-test réussi" : `Crash-test ${(st.crash || []).length}/5`);
  nonEmpty(st.piliers, "pilier").forEach((p, i) => line(`Pilier ${i + 1}`, `${p.pilier}${filled(p.preuve) ? "\nPreuve : " + p.preuve : ""}`, p.statut || ""));
  line("Ton", st.ton); line("Ce que l'on ne dit jamais", st.interdits); line("Signature", st.signature);
  line("Cibles prioritaires", prioritaires(st).join(", "));
  ws.getColumn(1).width = 26; ws.getColumn(2).width = 70; ws.getColumn(3).width = 20;
  ws.getCell(`A${r + 1}`).value = "Onglets : Plateforme · Tableau de bord · Plan d'actions · Calendrier"; ws.getCell(`A${r + 1}`).font = { italic: true, color: { argb: "FF777777" } };

  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `pilotage-marque-employeur-${slugName(st)}.xlsx`);
}

const slugName = (st) => String(st.org || "mon-organisation").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
function save(blob, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
