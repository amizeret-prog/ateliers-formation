// Outil « Ma stratégie de marque employeur » : navigation par étapes, sauvegarde, reprise de la formation, exports.
import { h, renderFields } from "/js/fields.js";
import { api, slug } from "/js/api.js";
import { STEPS, coherence } from "./steps.js";
import { fromTraining, hasTraining } from "./import.js";

const F = slug(location.pathname.split("/").filter(Boolean)[0] || "dme");
const root = document.getElementById("app");
let cfg = null;
try { cfg = (await import(`/formations/${F}.js`)).default; } catch {}

const LKEY = `afmarque:${F}`;
const profile = (() => { try { return JSON.parse(localStorage.getItem(`af:${F}`)) || null; } catch { return null; } })();
let st = (() => { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch { return {}; } })();
let training = null;

const EXPORT = STEPS.length;
let step = Math.min(EXPORT, Math.max(0, parseInt(location.hash.slice(1), 10) || 0));

const isEmpty = () => !Object.keys(st).some((k) => !["_ts", "c1", "c2"].includes(k) && st[k] && (typeof st[k] !== "object" || JSON.stringify(st[k]).match(/[A-Za-z0-9]/)));

function toast(msg) {
  const t = h("div", { style: "position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:var(--ink);color:var(--on-ink);padding:10px 16px;border-radius:6px;z-index:50;font-size:15px" }, msg);
  document.body.append(t); setTimeout(() => t.remove(), 2400);
}

const stateEl = h("span", { class: "save-state" });
let tLocal = null, tServer = null;
function persist() {
  st._ts = Date.now();
  clearTimeout(tLocal);
  tLocal = setTimeout(() => { try { localStorage.setItem(LKEY, JSON.stringify(st)); stateEl.className = "save-state ok"; stateEl.textContent = "Enregistré"; } catch { stateEl.className = "save-state err"; stateEl.textContent = "Stockage plein : téléchargez une sauvegarde"; } }, 300);
  if (profile) {
    clearTimeout(tServer);
    tServer = setTimeout(() => api.post("save", { f: F, s: profile.s, p: profile.p, act: "ma-marque", data: st }).catch(() => {}), 2500);
  }
}

async function loadServer() {
  if (!profile) return;
  try {
    const r = await api.get("dossier", { f: F, s: profile.s, p: profile.p });
    training = r.doc?.answers || null;
    const remote = training?.["ma-marque"];
    if (remote && (remote._ts || 0) > (st._ts || 0)) { st = { ...remote }; localStorage.setItem(LKEY, JSON.stringify(st)); }
  } catch {}
}

function importTraining() {
  const data = fromTraining(training || {}, { ...profile, org: profile.org }, cfg);
  if (!isEmpty() && !confirm("Remplacer le contenu actuel par vos réponses de la formation ?")) return;
  st = { ...data, c1: st.c1, c2: st.c2, logo: st.logo };
  persist(); render(); toast("Réponses de la formation reprises");
}

function backupJson() {
  const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], { type: "application/json" })), download: `sauvegarde-marque-employeur-${slug(st.org || "organisation")}.json` });
  document.body.append(a); a.click(); a.remove();
}
function restoreJson() {
  const inp = h("input", { type: "file", accept: "application/json,.json" });
  inp.addEventListener("change", async () => {
    try { const data = JSON.parse(await inp.files[0].text()); if (typeof data !== "object") throw 0; st = data; persist(); render(); toast("Stratégie restaurée"); }
    catch { toast("Fichier non reconnu"); }
  });
  inp.click();
}

const go = (i) => { step = i; location.hash = String(i); render(); window.scrollTo(0, 0); };

function header() {
  return h("header", { class: "top" }, h("div", { class: "wrap", style: "max-width:1180px" },
    h("div", { class: "bar" },
      profile ? h("a", { href: `/${F}`, style: "text-decoration:none;font-weight:700" }, "← Mes activités") : h("span", {}),
      profile ? h("span", { class: "chip" }, profile.pseudo) : null),
    h("div", { class: "overline" }, cfg ? cfg.org : "Marque employeur"),
    h("h1", {}, "Ma stratégie de marque employeur"),
    h("p", { style: "margin:4px 0 0" }, "Six étapes guidées, des contrôles de cohérence, et trois fichiers prêts à présenter : Word, Excel de pilotage, PDF.")));
}

function stepper(checks) {
  const nav = h("nav", { class: "stepper" });
  [...STEPS.map((s, i) => [i, s.short]), [EXPORT, "Aperçu et export"]].forEach(([i, label]) => {
    const mine = checks.filter((c) => c[2] === i);
    const ok = i < EXPORT && i > 0 && mine.length && mine.every((c) => c[0]);
    nav.append(h("a", { href: `#${i}`, class: (i === step ? "on" : "") + (ok ? " ok" : ""), onclick: (e) => { e.preventDefault(); go(i); } },
      h("span", { class: "n" }, ok ? "✓" : String(i + 1)), label));
  });
  return nav;
}

function importBanner() {
  if (!profile) return h("div", { class: "card gold" },
    h("p", { style: "margin:0 0 10px" }, "Vous suivez la formation, ou vous avez commencé sur un autre appareil ? Connectez-vous avec votre code de session et votre pseudo : vous retrouverez votre stratégie et vos réponses."),
    h("a", { class: "btn small", href: `/${F}/?next=ma-marque` }, "Me connecter"));
  if (!hasTraining(training)) return null;
  return h("div", { class: "card gold" },
    h("p", { style: "margin:0 0 10px" }, isEmpty()
      ? `Vous avez déjà travaillé pendant la formation${profile.cas && cfg ? " sur le cas " + cfg.cas.nom : ""}. Reprenez vos réponses pour démarrer avec une stratégie déjà remplie.`
      : "Vous pouvez à tout moment repartir de vos réponses de la formation."),
    h("button", { class: isEmpty() ? "btn" : "btn ghost small", onclick: importTraining }, "Reprendre mes réponses de la formation"));
}

function render() {
  const checks = coherence(st);
  const ctx = {
    dossier: st, lives: [], toast,
    changed(src) {
      for (const l of ctx.lives) if (!src || !l.box.contains(src)) l.paint();
      paintChecks();
      stateEl.className = "save-state"; stateEl.textContent = "Modifié";
      persist();
    },
  };
  const checksBox = h("div");
  const paintChecks = () => {
    const all = coherence(st);
    const mine = all.filter((c) => c[2] === step);
    checksBox.replaceChildren(mine.length ? h("div", { class: "card flat" }, h("div", { class: "overline" }, "Contrôle de cohérence"),
      h("ul", { class: "checks" }, ...mine.map(([ok, txt]) => h("li", { class: ok ? "ok" : "ko" }, txt)))) : "");
  };

  let main;
  if (step < EXPORT) {
    const s = STEPS[step];
    main = h("div", {},
      step === 0 ? importBanner() : null,
      h("div", { class: "overline" }, `Étape ${step + 1} sur ${STEPS.length}`),
      h("div", { class: "card" }, h("h2", {}, s.title), h("p", { class: "muted" }, s.intro), renderFields(s.fields, st, ctx)),
      checksBox,
      h("div", { class: "actions no-print", style: "justify-content:space-between" },
        step > 0 ? h("button", { class: "btn ghost", onclick: () => go(step - 1) }, "← Précédent") : h("span"),
        h("button", { class: "btn", onclick: () => go(step + 1) }, step === EXPORT - 1 ? "Aperçu et export →" : "Suivant →")));
    paintChecks();
  } else {
    main = exportView(checks);
  }
  const dock = h("div", { class: "dock" }, h("div", { class: "wrap", style: "max-width:1180px" }, stateEl,
    h("div", { class: "actions" }, h("button", { class: "btn ghost small", onclick: backupJson }, "Sauvegarder (.json)"), h("button", { class: "btn small", onclick: () => go(EXPORT) }, "Exporter"))));
  root.replaceChildren(header(), h("main", {}, h("div", { class: "wrap", style: "max-width:1180px" }, h("div", { class: "planlayout" }, stepper(checks), main))), dock);
}

function exportView(checks) {
  const ok = checks.filter((c) => c[0]).length;
  const todo = checks.filter((c) => !c[0]);
  const preview = h("div", { id: "doc-preview" });
  import("./doc.js").then(({ buildHtml }) => { preview.innerHTML = buildHtml(st); });
  const run = (fn, label) => async (e) => {
    const b = e.target; b.disabled = true; const t = b.textContent; b.textContent = "Préparation…";
    try { const m = await import("./doc.js"); await fn(m); toast(label); } catch (err) { console.error(err); toast("L'export a échoué, réessayez"); }
    finally { b.disabled = false; b.textContent = t; }
  };
  return h("div", {},
    h("div", { class: "card" }, h("h2", {}, "Aperçu et export"),
      h("div", { class: "scoreline" }, h("b", {}, `${ok}/${checks.length}`), h("div", { class: "meter" }, h("i", { style: `width:${Math.round((ok / checks.length) * 100)}%` })), h("span", { class: "muted" }, "points de cohérence validés")),
      todo.length ? h("details", { style: "margin-top:12px" }, h("summary", { style: "cursor:pointer;font-weight:700;color:var(--ink)" }, `${todo.length} point${todo.length > 1 ? "s" : ""} à renforcer avant de présenter la stratégie`),
        h("ul", { class: "checks", style: "margin-top:10px" }, ...todo.map(([, txt, s]) => h("li", { class: "ko" }, h("a", { href: `#${s}`, onclick: (e) => { e.preventDefault(); go(s); }, style: "color:inherit" }, `${txt} · étape ${s + 1}`))))) : h("p", { class: "notice", style: "background:var(--ok-bg);color:var(--ok);margin-top:12px" }, "Votre stratégie est cohérente sur tous les points contrôlés."),
      h("div", { class: "share", style: "margin-top:16px" },
        h("button", { class: "btn", onclick: run((m) => m.exportDocx(st), "Document Word téléchargé") }, "Word modifiable (.docx)"),
        h("button", { class: "btn ink", onclick: run((m) => m.exportXlsx(st), "Classeur Excel téléchargé") }, "Excel de pilotage (.xlsx)"),
        h("button", { class: "btn ghost", onclick: run((m) => m.exportPdf(st, preview), "PDF téléchargé") }, "PDF")),
      h("p", { class: "muted", style: "margin:12px 0 0" }, "Word pour retravailler et diffuser la stratégie, Excel pour la piloter dans la durée (plateforme, indicateurs mois par mois, plan d'actions, calendrier), PDF pour l'envoyer telle quelle."),
      h("p", { class: "muted", style: "margin:6px 0 0" }, profile ? "Votre stratégie est enregistrée dans ce navigateur et sur le serveur de la formation." : "Votre stratégie est enregistrée dans ce navigateur uniquement. ",
        h("button", { class: "link-btn", onclick: restoreJson }, "Restaurer une sauvegarde"))),
    h("div", { class: "overline", style: "margin:6px 0 8px" }, "Aperçu du document"),
    preview);
}

window.addEventListener("hashchange", () => { const i = parseInt(location.hash.slice(1), 10); if (!isNaN(i) && i !== step) { step = Math.min(EXPORT, Math.max(0, i)); render(); } });
await loadServer();
if (!st.c1) st.c1 = "#1F3A5F";
if (!st.c2) st.c2 = "#E0A100";
render();
