import { h, esc, renderFields, summarize } from "./fields.js";
import { api, slug } from "./api.js";
import { downloadPdf, fileSlug } from "./pdf.js";

const seg = location.pathname.split("/").filter(Boolean);
const F = slug(seg[0] || "");
const A = seg[1] || "";
const root = document.getElementById("app");

let cfg;
try {
  cfg = (await import(`/formations/${F}.js`)).default;
} catch (e) {
  root.replaceChildren(h("main", {}, h("div", { class: "wrap" }, h("div", { class: "card" }, h("h2", {}, "Formation introuvable"), h("p", {}, "Vérifiez l'adresse ou cliquez à nouveau sur le lien donné par le formateur.")))));
  throw e;
}
document.title = cfg.title;
const DOC = cfg.docTitle || "Mon plan de communication";
const TOOL = cfg.tool || { href: "mon-plan", label: "Construire mon vrai plan de communication" };
const docSlug = DOC.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(mon|ma|mes) /, "").replace(/[^a-z0-9]+/g, "-");

const PKEY = `af:${F}`;
const loadProfile = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || null; } catch { return null; } };
const saveProfile = (p) => { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch {} };
const cacheKey = (p) => `afdoc:${F}:${p.s}:${p.p}`;
const readCache = (p) => { try { return JSON.parse(localStorage.getItem(cacheKey(p))) || null; } catch { return null; } };
const writeCache = (p, d) => { try { localStorage.setItem(cacheKey(p), JSON.stringify(d)); } catch {} };

let profile = loadProfile();
let doc = { answers: {} };

function toast(msg) {
  const t = h("div", { style: "position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:var(--ink);color:var(--on-ink);padding:10px 16px;border-radius:6px;z-index:50;font-size:15px" }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

function header(sub) {
  const who = profile
    ? h("div", { class: "who" },
        h("span", { class: "chip gold" }, "Session " + profile.s.toUpperCase()),
        h("span", { class: "chip" }, profile.pseudo),
        h("button", { class: "link-btn", onclick: () => { localStorage.removeItem(PKEY); location.href = `/${F}/${A}`; } }, "Changer"))
    : null;
  return h("header", { class: "top" }, h("div", { class: "wrap" },
    h("div", { class: "bar" }, h("a", { href: `/${F}`, style: "text-decoration:none;font-weight:700" }, "← Mes activités"), who),
    h("div", { class: "overline" }, cfg.org),
    h("h1", {}, sub || cfg.title)));
}

// ---------- Connexion ----------
function viewLogin() {
  const st = { s: "", pseudo: "", org: "", cas: false };
  const err = h("p", { class: "notice hidden" });
  const orgInput = h("input", { type: "text", placeholder: "Nom de votre organisation (facultatif)" });
  const casRadio = (val, label) => {
    const r = h("input", { type: "radio", name: "cas", value: val });
    r.checked = (val === "cas") === st.cas;
    r.addEventListener("change", () => { st.cas = val === "cas"; orgInput.closest("div").classList.toggle("hidden", st.cas); });
    return h("label", { class: "opt" }, r, h("span", {}, label));
  };
  const s = h("input", { type: "text", placeholder: cfg.sessionExample || "Ex. ESC1203", autocapitalize: "characters", autocomplete: "off" });
  const p = h("input", { type: "text", placeholder: "Prénom + initiale, ex. Julie M.", autocomplete: "given-name" });
  const go = h("button", { class: "btn", type: "submit" }, "Commencer");
  const form = h("form", { class: "card" },
    h("h2", {}, "Bienvenue"),
    h("p", {}, cfg.welcome || "Vos réponses sont enregistrées au fil de l'eau. Elles composent, activité après activité, votre propre plan de communication, téléchargeable à la fin."),
    h("div", { class: "field" }, h("label", {}, "Code de session"), h("p", { class: "hint" }, "Le formateur le donne dans le chat de la visio."), s),
    h("div", { class: "field" }, h("label", {}, "Votre pseudo"), h("p", { class: "hint" }, "Gardez le même sur tous vos appareils pour retrouver vos réponses."), p),
    h("div", { class: "field" }, h("div", { class: "label" }, "Vous travaillez sur"), h("div", { class: "opts" },
      casRadio("org", "Ma propre organisation"),
      casRadio("cas", `Le cas fourni : ${cfg.cas.nom}`))),
    h("div", { class: "field" }, orgInput),
    err, go);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = slug(s.value), pid = slug(p.value);
    if (!code || !pid) { err.textContent = "Indiquez le code de session et un pseudo."; err.classList.remove("hidden"); return; }
    go.disabled = true;
    profile = { s: code, p: pid, pseudo: p.value.trim(), org: st.cas ? cfg.cas.nom : orgInput.value.trim(), cas: st.cas };
    try {
      const r = await api.get("dossier", { f: F, s: code, p: pid });
      if (r.doc && r.doc.pseudo) {
        profile.org = r.doc.org ?? profile.org; profile.cas = r.doc.cas ?? profile.cas;
        toast("Dossier retrouvé, bon retour " + r.doc.pseudo);
      } else {
        await api.post("save", { f: F, s: code, p: pid, pseudo: profile.pseudo, org: profile.org, cas: profile.cas });
      }
      saveProfile(profile);
      const nx = new URLSearchParams(location.search).get("next"); if (nx && /^[a-z0-9-]+$/.test(nx)) { location.href = `/${F}/${nx}`; return; }
      route();
    } catch (x) {
      err.textContent = "Connexion impossible pour l'instant. Vérifiez le réseau puis réessayez.";
      err.classList.remove("hidden"); go.disabled = false;
    }
  });
  root.replaceChildren(header(), h("main", {}, h("div", { class: "wrap" }, form)));
}

async function loadDoc() {
  const cached = readCache(profile);
  if (cached) doc = cached;
  try {
    const r = await api.get("dossier", { f: F, s: profile.s, p: profile.p });
    if (r.doc) { doc = r.doc; writeCache(profile, doc); }
  } catch { if (!cached) toast("Hors connexion : vos réponses seront envoyées dès le retour du réseau."); }
  doc.answers = doc.answers || {};
}

const isDone = (act) => {
  const a = doc.answers[act.id];
  if (!a) return false;
  if (act.type === "quiz") return !!a.done;
  return Object.keys(a).some((k) => k !== "_ts");
};

// ---------- Accueil ----------
function viewHome() {
  const list = h("div", { class: "acts" });
  for (const act of cfg.activities) {
    list.append(h("a", { class: "act", href: `/${F}/${act.id}` },
      h("span", { class: "num" }, act.num),
      h("span", { class: "t" }, h("b", {}, act.title), h("small", {}, act.module)),
      h("span", { class: "st" + (isDone(act) ? " done" : "") }, isDone(act) ? "Fait" : "À faire")));
  }
  root.replaceChildren(header(), h("main", {}, h("div", { class: "wrap" },
    h("div", { class: "card gold" }, h("p", { style: "margin:0" }, profile.cas
      ? `Vous travaillez sur le cas ${cfg.cas.nom}. Le contexte est rappelé dans chaque activité.`
      : `Vous travaillez sur ${profile.org || "votre organisation"}. Chaque activité reprend ce que vous avez produit dans les précédentes.`)),
    h("div", { class: "actions", style: "margin:0 0 18px" },
      h("a", { class: "btn", href: `/${F}/${TOOL.href}` }, TOOL.label),
      ...(cfg.extraTools || []).map((t) => h("a", { class: "btn ink", href: `/${F}/${t.href}` }, t.label)),
      h("a", { class: "btn ghost", href: `/${F}/recap` }, "Récapitulatif d'une page (PDF)"),
      h("a", { class: "btn ghost", href: `/${F}/dossier` }, "Dossier complet (PDF)")),
    list)));
}

// ---------- Activité ----------
function casCard(act) {
  if (!profile.cas && !act.alwaysCase) return null;
  return h("details", { class: "card flat", open: act.caseOpen || null },
    h("summary", { style: "cursor:pointer;font-family:var(--display);font-weight:700;color:var(--ink)" }, `Le cas : ${cfg.cas.nom}`),
    h("div", { style: "margin-top:10px", html: cfg.cas.html + (act.caseHint ? `<p><b>Pour cette activité :</b> ${act.caseHint}</p>` : "") }));
}

function brief(act) {
  return h("div", { class: "card" }, h("div", { class: "brief" },
    h("div", {}, h("b", {}, "Objectif"), act.objectif),
    h("div", {}, h("b", {}, "Consigne"), act.consigne),
    h("div", {}, h("b", {}, "Livrable"), act.livrable)));
}

function viewActivity(act) {
  const idx = cfg.activities.indexOf(act);
  const next = cfg.activities[idx + 1];
  const data = structuredClone(doc.answers[act.id] || {});
  delete data._ts;
  const state = h("span", { class: "save-state" }, isDone(act) ? "Enregistré" : "");
  let timer = null, saving = Promise.resolve();

  const save = async () => {
    clearTimeout(timer);
    state.className = "save-state"; state.textContent = "Enregistrement…";
    doc.answers[act.id] = { ...data, _ts: Date.now() };
    writeCache(profile, doc);
    saving = api.post("save", { f: F, s: profile.s, p: profile.p, act: act.id, data })
      .then(() => { state.className = "save-state ok"; state.textContent = "Enregistré"; })
      .catch(() => { state.className = "save-state err"; state.textContent = "Non envoyé (réseau) · réessai auto"; timer = setTimeout(save, 5000); });
    return saving;
  };

  const checksBox = h("div");
  const ctx = {
    dossier: doc.answers, profile, lives: [], toast,
    changed(src) {
      for (const l of ctx.lives) if (!src || !l.box.contains(src)) l.paint();
      paintChecks();
      clearTimeout(timer);
      state.className = "save-state"; state.textContent = "Modifié";
      timer = setTimeout(save, 1200);
    },
  };
  ctx.dossier[act.id] = data;
  function paintChecks() {
    if (!act.checks) return;
    const res = act.checks(data, ctx.dossier, profile);
    checksBox.replaceChildren(h("div", { class: "card flat" }, h("div", { class: "overline" }, "Auto-contrôle"),
      h("ul", { class: "checks" }, ...res.map(([ok, txt]) => h("li", { class: ok ? "ok" : "ko" }, txt)))));
  }

  const form = h("div", { class: "card" }, renderFields(act.fields, data, ctx));
  paintChecks();

  const dock = h("div", { class: "dock" }, h("div", { class: "wrap" }, state, h("div", { class: "actions" },
    h("button", { class: "btn ink small", onclick: async () => { await save(); toast("Enregistré : visible dans le tableau de bord du formateur"); } }, "Enregistrer"),
    next ? h("a", { class: "btn small", href: `/${F}/${next.id}`, onclick: async (e) => { e.preventDefault(); await save(); location.href = `/${F}/${next.id}`; } }, "Suivant →")
         : h("a", { class: "btn small", href: `/${F}/dossier` }, "Mon dossier →"))));

  root.replaceChildren(header(act.title), h("main", {}, h("div", { class: "wrap" },
    h("div", { class: "overline" }, `${act.num} · ${act.module}`),
    brief(act), casCard(act), form, checksBox)), dock);
  window.addEventListener("beforeunload", () => { if (timer) save(); });
}

// ---------- Quiz ----------
function viewQuiz(act) {
  const qs = cfg.quizzes[act.quiz];
  const prev = doc.answers[act.id];
  const data = prev && prev.done ? prev : { answers: [] };
  const box = h("div", { class: "card quiz" });

  const result = () => {
    const ref = act.compareWith && doc.answers[act.compareWith];
    const stats = h("div", { class: "stat" },
      h("div", { class: "s" }, h("b", {}, `${data.score}/${qs.length}`), act.compareWith ? "Fin de formation" : "Votre score"),
      ref && ref.done ? h("div", { class: "s light" }, h("b", {}, `${ref.score}/${qs.length}`), "Début de formation") : null,
      ref && ref.done ? h("div", { class: "s light" }, h("b", {}, (data.score - ref.score >= 0 ? "+" : "") + (data.score - ref.score)), "Progression") : null);
    const parts = [h("h3", {}, "Merci, c'est enregistré"), stats];
    if (act.message) parts.push(h("p", { style: "margin-top:14px" }, act.message));
    if (act.correction) {
      qs.forEach((q, i) => {
        parts.push(h("div", { class: "qq", style: "margin-top:16px" }, h("h4", {}, `${i + 1}. ${q.q}`),
          h("div", { class: "opts" }, ...q.options.map((o, j) => h("div", { class: "opt" + (j === q.answer ? " good" : data.answers[i] === j ? " bad" : "") }, o))),
          q.explain ? h("p", { class: "explain" }, q.explain) : null));
      });
    }
    if (act.compareWith && cfg.recap) parts.push(h("div", { class: "actions", style: "margin-top:16px" }, h("a", { class: "btn", href: `/${F}/recap` }, "Voir et télécharger mon récapitulatif"), h("a", { class: "btn ink", href: `/${F}/${TOOL.href}` }, TOOL.label)));
    if (act.link && act.link.url) parts.push(h("p", { style: "margin-top:16px" }, h("a", { class: "btn", href: act.link.url, target: "_blank", rel: "noopener" }, act.link.label)));
    box.replaceChildren(...parts);
  };

  const ask = () => {
    const form = h("form");
    qs.forEach((q, i) => {
      form.append(h("div", { class: "qq" }, h("h4", {}, `${i + 1}. ${q.q}`), h("div", { class: "opts" }, ...q.options.map((o, j) => {
        const r = h("input", { type: "radio", name: "q" + i, value: j, required: true });
        r.addEventListener("change", () => { data.answers[i] = j; });
        return h("label", { class: "opt" }, r, h("span", {}, o));
      }))));
    });
    const btn = h("button", { class: "btn", type: "submit" }, "Valider mes réponses");
    form.append(btn);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (qs.some((_, i) => data.answers[i] == null)) { toast("Répondez à toutes les questions"); return; }
      btn.disabled = true;
      data.score = qs.reduce((n, q, i) => n + (data.answers[i] === q.answer ? 1 : 0), 0);
      data.done = true;
      doc.answers[act.id] = { ...data, _ts: Date.now() };
      writeCache(profile, doc);
      try { await api.post("save", { f: F, s: profile.s, p: profile.p, act: act.id, data }); } catch { toast("Réseau indisponible, réessayez"); btn.disabled = false; return; }
      result();
      window.scrollTo(0, 0);
    });
    box.replaceChildren(h("p", { class: "muted" }, act.intro || ""), form);
  };

  data.done ? result() : ask();
  const idx = cfg.activities.indexOf(act);
  const next = cfg.activities[idx + 1];
  root.replaceChildren(header(act.title), h("main", {}, h("div", { class: "wrap" },
    h("div", { class: "overline" }, `${act.num} · ${act.module}`), brief(act), box,
    next ? h("a", { class: "btn ghost", href: `/${F}/${next.id}` }, "Activité suivante →") : null)));
}

// ---------- Dossier ----------
function viewDossier() {
  const today = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const cards = [];
  for (const act of cfg.activities) {
    const a = doc.answers[act.id];
    if (!a) continue;
    if (act.type === "quiz") {
      if (a.done) cards.push(h("div", { class: "card" }, h("div", { class: "overline" }, act.num), h("h3", {}, act.title), h("p", {}, `Score : ${a.score}/${cfg.quizzes[act.quiz].length}`)));
      continue;
    }
    const html = summarize(act.fields, a, doc.answers);
    if (html) cards.push(h("div", { class: "card" }, h("div", { class: "overline" }, `${act.num} · ${act.module}`), h("h2", {}, act.dossierTitle || act.title), h("div", { class: "sum", html })));
  }
  const forget = h("button", { class: "link-btn", onclick: async () => {
    if (!confirm("Supprimer définitivement votre dossier de cette session ?")) return;
    try { await api.post("forget", { f: F, s: profile.s, p: profile.p }); } catch {}
    localStorage.removeItem(cacheKey(profile)); localStorage.removeItem(PKEY); location.href = `/${F}`;
  } }, "Supprimer mes données");
  root.replaceChildren(header(DOC), h("main", {}, h("div", { class: "wrap" },
    h("div", { class: "card gold no-print" },
      h("p", {}, `Tout ce que vous avez produit pendant la formation, rassemblé${profile.org ? " pour " + profile.org : ""}. Pour l'enregistrer : bouton ci-dessous, puis « Enregistrer au format PDF ».`),
      h("div", { class: "actions" },
        h("button", { class: "btn", onclick: async (e) => { e.target.disabled = true; e.target.textContent = "Préparation du PDF…"; try { await downloadPdf(document.getElementById("dossier-pdf"), `dossier-${fileSlug(profile.pseudo)}.pdf`); } finally { e.target.disabled = false; e.target.textContent = "Télécharger en PDF"; } } }, "Télécharger en PDF"),
        cfg.recap ? h("a", { class: "btn ink", href: `/${F}/recap` }, "Mon récapitulatif d'une page") : null, forget)),
    h("div", { id: "dossier-pdf" },
      h("div", { class: "print-head", style: "display:block;margin-bottom:14px" }, h("div", { class: "overline" }, cfg.org), h("h2", {}, cfg.title), h("p", { class: "muted" }, `${profile.pseudo}${profile.org ? " · " + profile.org : ""} · ${today}`)),
      cards.length ? cards : h("div", { class: "card" }, h("p", {}, "Rien pour l'instant : vos activités apparaîtront ici au fur et à mesure."))))));
}

// ---------- Récapitulatif d'une page ----------
function viewRecap(prof, readOnly) {
  const today = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const link = `${location.origin}/${F}/recap?s=${encodeURIComponent(prof.s)}&p=${encodeURIComponent(prof.p)}`;
  const body = cfg.recap(doc.answers || {});
  const sheet = h("article", { class: "recap", id: "recap-pdf" },
    h("div", { class: "rhead" }, h("div", { class: "overline" }, cfg.org), h("h1", {}, `${DOC} en une page`),
      h("div", { class: "muted" }, `${prof.pseudo || ""}${prof.org ? " · " + prof.org : ""} · ${today}`)),
    h("div", { html: body || "<p>Votre récapitulatif se remplira au fil des activités.</p>" }),
    h("div", { class: "foot" }, `${cfg.title} · version en ligne : ${link.replace(/^https?:\/\//, "")}`));
  const mail = () => {
    const subject = `${DOC} · ${cfg.title}`;
    const text = `Bonjour,\n\nVoici mon récapitulatif de la formation « ${cfg.title} » :\n${link}\n\nLa page permet de le télécharger en PDF à tout moment.\n`;
    location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  };
  const copy = async (e) => {
    try { await navigator.clipboard.writeText(link); e.target.textContent = "Lien copié ✓"; } catch { prompt("Votre lien personnel :", link); }
  };
  const pdfBtn = h("button", { class: "btn", onclick: async (e) => {
    e.target.disabled = true; e.target.textContent = "Préparation du PDF…";
    try { await downloadPdf(sheet, `${docSlug}-${fileSlug(prof.pseudo)}.pdf`); } finally { e.target.disabled = false; e.target.textContent = "Télécharger le PDF"; }
  } }, "Télécharger le PDF");
  const share = h("div", { class: "card gold no-print" },
    h("h3", {}, "Gardez-le avec vous"),
    h("p", { class: "muted" }, "Trois façons de le retrouver après la formation. Le lien personnel reste valable 90 jours après votre dernière modification."),
      readOnly ? null : h("p", { style: "margin:0 0 12px" }, h("a", { href: `/${F}/${TOOL.href}` }, `Étape suivante : ${TOOL.label.charAt(0).toLowerCase() + TOOL.label.slice(1)}, exportable en Word, Excel et PDF →`)),
    h("div", { class: "share" }, pdfBtn,
      h("button", { class: "btn ink", onclick: mail }, "M'envoyer par e-mail"),
      h("button", { class: "btn ghost", onclick: copy }, "Copier mon lien personnel")));
  root.replaceChildren(readOnly ? h("header", { class: "top" }, h("div", { class: "wrap" }, h("div", { class: "overline" }, cfg.org), h("h1", {}, "Récapitulatif"))) : header("Mon récapitulatif"),
    h("main", {}, h("div", { class: "wrap" }, share, sheet)));
}

// ---------- Routeur ----------
async function route() {
  const qs = new URLSearchParams(location.search);
  if (A === "recap" && qs.get("s") && qs.get("p") && cfg.recap) {
    const prof = { s: slug(qs.get("s")), p: slug(qs.get("p")) };
    try { const r = await api.get("dossier", { f: F, s: prof.s, p: prof.p }); doc = r.doc || { answers: {} }; } catch { doc = { answers: {} }; }
    return viewRecap({ ...prof, pseudo: doc.pseudo || prof.p, org: doc.org }, true);
  }
  if (!profile) return viewLogin();
  await loadDoc();
  if (A === "dossier") return viewDossier();
  if (A === "recap" && cfg.recap) return viewRecap(profile, false);
  const act = cfg.activities.find((x) => x.id === A);
  if (!act) return viewHome();
  window.scrollTo(0, 0);
  return act.type === "quiz" ? viewQuiz(act) : viewActivity(act);
}
route();
