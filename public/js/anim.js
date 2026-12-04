import { h, esc, summarize, tally } from "./fields.js";
import { api, slug } from "./api.js";
import { downloadPdf } from "./pdf.js";

const F = slug(location.pathname.split("/").filter(Boolean)[1] || "");
const root = document.getElementById("app");
let cfg;
try { cfg = (await import(`/formations/${F}.js`)).default; }
catch (e) { root.replaceChildren(h("main", {}, h("div", { class: "wrap" }, h("p", { class: "notice" }, "Formation introuvable.")))); throw e; }
document.title = "Formateur · " + cfg.title;

const style = h("style", {}, `
  body.proj { font-size: 18px; }
  .anim .wrap { max-width: 1400px; }
  .tools { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
  .tools select { width:auto; min-width:260px; }
  .wallgrid { columns: 340px; column-gap: 16px; }
  .wallgrid .card { break-inside: avoid; display:inline-block; width:100%; }
  .bars { display:grid; gap:6px; }
  .bars .b { display:grid; grid-template-columns: minmax(140px, 32%) 1fr 56px; gap:10px; align-items:center; font-size:15px; }
  .bars .b i { display:block; height:18px; background:var(--gold); border-radius:3px; }
  .bars .b em { font-style:normal; font-weight:700; color:var(--ink); text-align:right; }
  .overview td, .overview th { text-align:center; } .overview td:first-child, .overview th:first-child { text-align:left; }
  .qrlay { position:fixed; inset:0; background:#fff; z-index:100; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; text-align:center; padding:20px; }
  .qrlay svg { width:min(42vh, 60vw); height:auto; }
  .qrlay .code { font:800 min(9vw,72px)/1 var(--display); color:var(--ink); letter-spacing:.04em; }
  .clock { font:800 26px/1 var(--display); color:var(--gold); min-width:84px; }
  .clock.alarm { color:#E06C5A; }
  .blur .pname { filter: blur(6px); }
`);
document.head.append(style);

const KEY = `afanim:${F}`;
let conf = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const saveConf = () => localStorage.setItem(KEY, JSON.stringify(conf));
let participants = [], current = conf.act || "_overview", hideNames = false, timerEnd = null, last = null;

function setup(msg) {
  stopLoop();
  const s = h("input", { type: "text", placeholder: cfg.sessionExample || "Ex. ESC1203", value: conf.s || "" });
  const k = h("input", { type: "password", placeholder: "Clé formateur", value: conf.k || "" });
  const keyField = h("div", { class: "field" + (msg && /clé/i.test(msg) ? "" : " hidden") }, h("label", {}, "Clé formateur"), k);
  const form = h("form", { class: "card" },
    h("h2", {}, "Ouvrir une session"),
    h("p", {}, "Choisissez un code court et donnez-le dans le chat de la visio : les participants le saisissent une fois, puis toutes les activités s'y rattachent. Un nouveau code par session."),
    msg ? h("p", { class: "notice" }, msg) : null,
    h("div", { class: "field" }, h("label", {}, "Code de session"), s),
    keyField,
    h("button", { class: "btn" }, "Ouvrir le tableau de bord"));
  const list = h("div", { class: "field" });
  api.get("sessions", { f: F, k: conf.k || "" }).then((r) => {
    if (!r.sessions.length) { list.append(h("p", { class: "muted" }, "Aucune réponse reçue pour l'instant, sur aucune session.")); return; }
    list.append(h("div", { class: "label" }, "Sessions qui ont déjà reçu des réponses"),
      h("div", { class: "actions" }, ...r.sessions.map((x) => h("button", { type: "button", class: "btn ghost small", onclick: () => { conf.s = x.code; saveConf(); start(); } }, `${x.code.toUpperCase()} · ${x.n} participant${x.n > 1 ? "s" : ""}`))));
  }).catch(() => {});
  form.insertBefore(list, form.querySelector("button"));
  form.addEventListener("submit", (e) => { e.preventDefault(); conf.s = slug(s.value); conf.k = k.value; if (!conf.s) return; saveConf(); start(); });
  root.replaceChildren(top(), h("main", {}, h("div", { class: "wrap" }, form)));
}

function top(extra) {
  return h("header", { class: "top" }, h("div", { class: "wrap" },
    h("div", { class: "overline" }, `Vue formateur · ${cfg.org}`),
    h("h1", {}, cfg.title), extra || null));
}

const body = h("div");
const info = h("span", { class: "muted", style: "color:var(--on-ink-soft)" });
const clock = h("span", { class: "clock" });

function toolbar() {
  const sel = h("select", {}, h("option", { value: "_synthese" }, "Synthèse de session"), h("option", { value: "_overview" }, "Vue d'ensemble"), ...cfg.activities.map((a) => h("option", { value: a.id }, `${a.num} · ${a.title}`)));
  sel.value = current;
  sel.addEventListener("change", () => { current = sel.value; conf.act = current; saveConf(); paint(); });
  const timerBtn = (m) => h("button", { class: "btn small", onclick: () => { timerEnd = Date.now() + m * 60000; tick(); } }, `${m} min`);
  return h("div", { class: "tools" },
    h("span", { class: "chip gold", style: "font-size:16px" }, "Session " + conf.s.toUpperCase()), sel,
    h("button", { class: "btn small", onclick: copyLink }, "Copier pour le chat"),
    h("button", { class: "btn small", onclick: showQR }, "Partager l'écran du lien"),
    h("button", { class: "btn small ink", style: "border:1px solid var(--line-ink)", onclick: (e) => { hideNames = !hideNames; document.body.classList.toggle("blur", hideNames); e.target.textContent = hideNames ? "Afficher les noms" : "Masquer les noms"; } }, "Masquer les noms"),
    timerBtn(5), timerBtn(10), timerBtn(20), h("button", { class: "btn small ink", onclick: () => { timerEnd = null; tick(); } }, "Stop"), clock,
    h("button", { class: "link-btn", style: "color:var(--on-ink-soft)", onclick: () => { conf = {}; saveConf(); setup(); } }, "Changer de session"),
    info);
}

function tick() {
  if (!timerEnd) { clock.textContent = ""; return; }
  const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
  clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  clock.classList.toggle("alarm", left <= 60);
}
setInterval(tick, 1000);

function shareText() {
  const act = cfg.activities.find((a) => a.id === current);
  const url = `${location.origin}/${F}${act ? "/" + act.id : ""}`;
  return { act, url, text: `${act ? act.num + " · " + act.title : cfg.title} : ${url} (code de session : ${conf.s.toUpperCase()})` };
}
async function copyLink(e) {
  const { text } = shareText();
  try { await navigator.clipboard.writeText(text); e.target.textContent = "Copié ✓"; }
  catch { prompt("Copiez ce message :", text); }
  setTimeout(() => { e.target.textContent = "Copier pour le chat"; }, 2000);
}

function showQR() {
  const { act, url } = shareText();
  const qr = qrcode(0, "M"); qr.addData(url); qr.make();
  const lay = h("div", { class: "qrlay", onclick: () => lay.remove() },
    h("div", { class: "overline" }, act ? `${act.num} · ${act.title}` : cfg.title),
    h("div", { html: qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true }) }),
    h("div", {}, h("div", { class: "muted" }, "Code de session"), h("div", { class: "code" }, conf.s.toUpperCase())),
    h("div", { style: "font:700 min(4vw,30px)/1.2 var(--display);color:var(--ink)" }, url.replace(/^https?:\/\//, "")),
    h("div", { class: "muted" }, "Cliquez dans le chat sur le lien, ou scannez avec votre téléphone · clic pour fermer"));
  document.body.append(lay);
}

const name = (p) => h("span", { class: "pname" }, p.pseudo || p.id);
const quizLen = (act) => cfg.quizzes[act.quiz].length;
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
const fmt = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

function bars(entries, unit = "") {
  const max = Math.max(1, ...entries.map((e) => e[1]));
  return h("div", { class: "bars" }, ...entries.map(([label, n]) =>
    h("div", { class: "b" }, h("span", {}, label), h("span", {}, h("i", { style: `width:${(n / max) * 100}%` })), h("em", {}, `${n}${unit}`))));
}

function overview() {
  const t = h("table", { class: "gridtable overview" }, h("tr", {}, h("th", {}, "Participant"), ...cfg.activities.map((a) => h("th", { title: a.title }, a.num.replace(/^(Exercice|Étude de cas|Activité)\s*/, "").slice(0, 10)))));
  for (const p of participants) {
    t.append(h("tr", {}, h("td", {}, name(p), h("div", { class: "muted" }, p.cas ? "cas fourni" : p.org || "")),
      ...cfg.activities.map((a) => { const x = p.answers?.[a.id]; const ok = x && (a.type === "quiz" ? x.done : Object.keys(x).length > 1); return h("td", {}, ok ? "✓" : "·"); })));
  }
  const quizCards = cfg.activities.filter((a) => a.type === "quiz").map((a) => {
    const done = participants.filter((p) => p.answers?.[a.id]?.done);
    return h("div", { class: "s" }, h("b", {}, done.length ? fmt(mean(done.map((p) => p.answers[a.id].score))) + "/" + quizLen(a) : "·"), `${a.title} (${done.length})`);
  });
  if (!participants.length) return [h("div", { class: "card" }, h("h2", {}, `Aucune réponse pour la session ${conf.s.toUpperCase()}`),
    h("p", {}, "Vérifiez que c'est bien le code donné aux stagiaires. Les sessions qui ont reçu des réponses apparaissent sur l'écran d'accueil."),
    h("button", { class: "btn", onclick: () => setup() }, "Voir les sessions"))];
  return [h("div", { class: "card" }, h("h2", {}, `${participants.length} participant${participants.length > 1 ? "s" : ""}`), h("div", { class: "stat" }, ...quizCards)),
    h("div", { class: "card scroll-x" }, t)];
}

function quizWall(act) {
  const qs = cfg.quizzes[act.quiz];
  const done = participants.filter((p) => p.answers?.[act.id]?.done);
  const out = [];
  const stats = [h("div", { class: "s" }, h("b", {}, `${done.length}/${participants.length}`), "Réponses reçues"),
    h("div", { class: "s" }, h("b", {}, done.length ? fmt(mean(done.map((p) => p.answers[act.id].score))) + "/" + qs.length : "·"), "Score moyen")];
  if (act.compareWith) {
    const pairs = done.filter((p) => p.answers?.[act.compareWith]?.done);
    if (pairs.length) {
      const before = mean(pairs.map((p) => p.answers[act.compareWith].score)), after = mean(pairs.map((p) => p.answers[act.id].score));
      stats.push(h("div", { class: "s light" }, h("b", {}, fmt(before)), "Moyenne au début"), h("div", { class: "s light" }, h("b", {}, (after - before >= 0 ? "+" : "") + fmt(after - before)), "Progression moyenne"));
    }
  }
  out.push(h("div", { class: "card" }, h("h2", {}, act.title), h("div", { class: "stat" }, ...stats)));
  if (done.length) {
    out.push(h("div", { class: "card" }, h("h3", {}, "Taux de bonnes réponses par question"),
      bars(qs.map((q, i) => [`${i + 1}. ${q.q.length > 70 ? q.q.slice(0, 68) + "…" : q.q}`, Math.round((done.filter((p) => p.answers[act.id].answers[i] === q.answer).length / done.length) * 100)]), " %")));
  }
  return out;
}

function formWall(act) {
  const withData = participants.filter((p) => p.answers?.[act.id] && Object.keys(p.answers[act.id]).length > 1);
  const out = [h("div", { class: "card" }, h("h2", {}, act.title), h("p", { class: "muted" }, `${withData.length} contribution${withData.length > 1 ? "s" : ""} sur ${participants.length} participant${participants.length > 1 ? "s" : ""}`))];
  const agg = act.fields.filter((f) => ["multi", "choice", "checklist", "pick"].includes(f.type) && !f.noTally);
  for (const f of agg) {
    const t = tally(f, participants, act.id);
    if (t.length) out.push(h("div", { class: "card" }, h("h3", {}, f.wallTitle || f.label), bars(t.slice(0, 12))));
  }
  if (act.wallExtra) { const html = act.wallExtra(participants); if (html) out.push(h("div", { class: "card", html })); }
  const grid = h("div", { class: "wallgrid" });
  for (const p of withData) {
    grid.append(h("div", { class: "card" }, h("h3", {}, name(p)), h("div", { class: "muted" }, p.cas ? "Cas fourni" : p.org || ""),
      h("div", { class: "sum", html: summarize(act.fields, p.answers[act.id], p.answers) })));
  }
  out.push(grid);
  return out;
}

// ---------- Synthèse de session ----------
const plain = (html) => { const d = document.createElement("div"); d.innerHTML = html.replace(/<\/(div|p|li|tr|h\d)>/g, " · </$1>"); return d.textContent.replace(/\s+/g, " ").replace(/( · )+/g, " · ").replace(/^ · | · $/g, "").trim(); };
const recapLink = (p) => `${location.origin}/${F}/recap?s=${encodeURIComponent(conf.s)}&p=${encodeURIComponent(p.id)}`;
const isDone = (a, x) => x && (a.type === "quiz" ? x.done : Object.keys(x).some((k) => k !== "_ts"));

function exportCsv() {
  const acts = cfg.activities;
  const head = ["Pseudo", "Organisation", "Cas fourni", "Activités faites", ...acts.map((a) => (a.type === "quiz" ? `${a.title} (score)` : `${a.num} · ${a.title}`)), "Lien du récapitulatif"];
  const rows = participants.map((p) => [p.pseudo || p.id, p.org || "", p.cas ? "oui" : "non", acts.filter((a) => isDone(a, p.answers?.[a.id])).length + "/" + acts.length,
    ...acts.map((a) => { const x = p.answers?.[a.id]; if (!x) return ""; return a.type === "quiz" ? (x.done ? `${x.score}/${quizLen(a)}` : "") : plain(summarize(a.fields, x, p.answers)); }), recapLink(p)]);
  const csv = "\ufeff" + [head, ...rows].map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const a = h("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: `session-${conf.s}-reponses.csv` });
  document.body.append(a); a.click(); a.remove();
}

async function copyRecaps(e) {
  const text = `Votre récapitulatif personnel de la formation « ${cfg.title} » (téléchargeable en PDF) :\n` + participants.map((p) => `${p.pseudo || p.id} : ${recapLink(p)}`).join("\n");
  try { await navigator.clipboard.writeText(text); e.target.textContent = "Liens copiés ✓"; } catch { prompt("Copiez :", text); }
  setTimeout(() => { e.target.textContent = "Copier les liens des récaps pour le chat"; }, 2500);
}

function synthese() {
  const acts = cfg.activities;
  const quizzes = acts.filter((a) => a.type === "quiz");
  const first = quizzes.find((a) => !a.compareWith), last = quizzes.find((a) => a.compareWith);
  const sc = (a) => participants.filter((p) => p.answers?.[a?.id]?.done).map((p) => p.answers[a.id].score);
  const before = first ? sc(first) : [], after = last ? sc(last) : [];
  const completion = participants.length ? mean(participants.map((p) => acts.filter((a) => isDone(a, p.answers?.[a.id])).length / acts.length)) : 0;
  const sheet = h("div", { id: "synthese-pdf" });
  sheet.append(h("div", { class: "card" },
    h("div", { class: "overline" }, `${cfg.org} · session ${conf.s.toUpperCase()} · ${new Date().toLocaleDateString("fr-FR")}`),
    h("h2", {}, "Synthèse de session"),
    h("div", { class: "stat" },
      h("div", { class: "s" }, h("b", {}, String(participants.length)), "Participants"),
      h("div", { class: "s" }, h("b", {}, Math.round(completion * 100) + " %"), "Activités réalisées"),
      before.length ? h("div", { class: "s light" }, h("b", {}, fmt(mean(before)) + "/" + quizLen(first)), "Test de début") : null,
      after.length ? h("div", { class: "s light" }, h("b", {}, fmt(mean(after)) + "/" + quizLen(last)), "Test de fin") : null,
      before.length && after.length ? h("div", { class: "s light" }, h("b", {}, (mean(after) - mean(before) >= 0 ? "+" : "") + fmt(mean(after) - mean(before))), "Progression moyenne") : null)));
  const ref = after.length ? last : before.length ? first : null;
  if (ref) {
    const qs = cfg.quizzes[ref.quiz];
    const done = participants.filter((p) => p.answers?.[ref.id]?.done);
    const rates = qs.map((q, i) => [q.q, Math.round((done.filter((p) => p.answers[ref.id].answers[i] === q.answer).length / done.length) * 100)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    sheet.append(h("div", { class: "card" }, h("h3", {}, `Notions à retravailler (${ref.title.toLowerCase()})`), bars(rates, " %")));
  }
  for (const a of acts.filter((x) => x.type !== "quiz")) {
    const blocks = a.fields.filter((f) => ["multi", "choice", "checklist", "pick"].includes(f.type) && !f.noTally).map((f) => [f, tally(f, participants, a.id)]).filter(([, t]) => t.length);
    if (blocks.length) sheet.append(h("div", { class: "card" }, h("div", { class: "overline" }, a.num), h("h3", {}, a.title),
      ...blocks.map(([f, t]) => h("div", { style: "margin-bottom:12px" }, h("div", { class: "muted", style: "margin-bottom:4px" }, f.wallTitle || f.label), bars(t.slice(0, 6))))));
  }
  const table = h("table", { class: "gridtable" }, h("tr", {}, h("th", {}, "Participant"), h("th", {}, "Activités"), h("th", {}, "Début"), h("th", {}, "Fin"), h("th", { class: "no-print" }, "Récapitulatif")));
  for (const p of participants) {
    const s0 = first && p.answers?.[first.id]?.done ? p.answers[first.id].score : "·", s1 = last && p.answers?.[last.id]?.done ? p.answers[last.id].score : "·";
    table.append(h("tr", {}, h("td", {}, name(p), h("div", { class: "muted" }, p.cas ? "cas fourni" : p.org || "")), h("td", {}, `${acts.filter((a) => isDone(a, p.answers?.[a.id])).length}/${acts.length}`),
      h("td", {}, String(s0)), h("td", {}, String(s1)), h("td", { class: "no-print" }, h("a", { href: recapLink(p), target: "_blank" }, "Ouvrir"))));
  }
  sheet.append(h("div", { class: "card scroll-x" }, h("h3", {}, "Participants"), table));
  const pdfBtn = h("button", { class: "btn", onclick: async (e) => { e.target.disabled = true; try { await downloadPdf(sheet, `synthese-session-${conf.s}.pdf`); } finally { e.target.disabled = false; } } }, "Télécharger la synthèse (PDF)");
  return [h("div", { class: "card gold actions" }, pdfBtn,
    h("button", { class: "btn ink", onclick: exportCsv }, "Exporter toutes les réponses (Excel)"),
    h("button", { class: "btn ghost", onclick: copyRecaps }, "Copier les liens des récaps pour le chat")), sheet];
}

function paint() {
  const act = cfg.activities.find((a) => a.id === current);
  const content = current === "_synthese" ? synthese() : !act ? overview() : act.type === "quiz" ? quizWall(act) : formWall(act);
  body.replaceChildren(...content);
}

async function refresh() {
  if (document.hidden || window.__pdfBusy) return;
  try {
    const r = await api.get("wall", { f: F, s: conf.s, k: conf.k });
    participants = r.participants.sort((a, b) => (a.pseudo || "").localeCompare(b.pseudo || ""));
    last = new Date();
    info.textContent = `Actualisé à ${last.toLocaleTimeString("fr-FR")}`;
    const y = window.scrollY; paint(); window.scrollTo(0, y);
  } catch (e) {
    if (e.status === 403 || e.status === 503) { setup(e.message); stopLoop(); return; }
    info.textContent = "Réseau indisponible, nouvel essai…";
  }
}

let loop = null;
const stopLoop = () => { clearInterval(loop); loop = null; };
function start() {
  document.body.classList.add("anim");
  root.replaceChildren(top(toolbar()), h("main", {}, h("div", { class: "wrap" }, body)));
  refresh(); stopLoop(); loop = setInterval(refresh, 5000);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && loop) refresh(); });

conf.s ? start() : setup();
