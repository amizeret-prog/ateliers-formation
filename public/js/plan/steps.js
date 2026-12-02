// Outil « Mon plan de communication » : modèle, étapes, calculs et contrôles de cohérence.
import { esc, composeSentence } from "/js/fields.js";

export const filled = (v) => v != null && String(v).trim() !== "";
export const num = (v) => Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0;
export const euros = (v) => Math.round(v).toLocaleString("fr-FR") + " €";

export const NIVEAUX = ["Cognitif · faire savoir", "Affectif · faire aimer", "Conatif · faire agir"];
export const PESO = ["Paid · payé", "Earned · gagné", "Shared · partagé", "Owned · possédé"];
export const METHODES = ["Objectif et tâches", "Pourcentage du chiffre d'affaires", "Alignement sur la concurrence", "Budget disponible"];
export const FREQ = ["Hebdomadaire", "Mensuelle", "Trimestrielle", "À la fin de l'action"];
export const NIV3 = ["Faible", "Moyen", "Fort"];

export const DIAG = {
  type: "sentence", id: "diag", label: "La phrase de diagnostic", hint: "Un public, ce qu'il pense ou ignore, et l'écart avec la réalité.",
  parts: ["Notre problème de communication, c'est que", { id: "public", placeholder: "tel public" },
    { id: "verbe", options: ["pense que", "ignore que", "croit que", "ne voit pas que"], empty: "pense / ignore…" },
    { id: "ceci", placeholder: "ceci" }, ", alors que", { id: "cela", placeholder: "cela" }, "."],
};
export const POSI = {
  type: "sentence", id: "posi", label: "Le positionnement",
  parts: ["Pour", { id: "public", placeholder: "public" }, ",", { id: "marque", placeholder: "marque" }, "est", { id: "categorie", placeholder: "catégorie" },
    "qui", { id: "benefice", placeholder: "bénéfice distinctif" }, ", parce que", { id: "preuve", placeholder: "preuve" }, "."],
};

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const moisLabel = (ym) => { if (!ym) return ""; const [y, m] = ym.split("-").map(Number); return `${MOIS[m - 1]} ${y}`; };
export const dateFr = (d) => { if (!d) return ""; const [y, m, j] = d.split("-").map(Number); return j ? `${j} ${MOIS[m - 1]} ${y}` : moisLabel(d); };
const addMonths = (ym, k) => { let [y, m] = ym.split("-").map(Number); m += k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${String(m).padStart(2, "0")}`; };

export function periode(st) {
  const acts = (st.actions || []).filter((a) => a.debut);
  let d = st.debut || acts.map((a) => a.debut).sort()[0];
  if (!d) { const n = new Date(); d = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`; }
  let f = st.fin || acts.map((a) => a.fin || a.debut).sort().pop() || addMonths(d, 11);
  if (f < d) f = d;
  const months = []; for (let m = d; m <= f && months.length < 36; m = addMonths(m, 1)) months.push(m);
  return months;
}

export const objLabel = (o, i) => `Objectif ${i + 1}${filled(o.public) ? " · " + o.public : ""}`;
export const objectifLabels = (st) => (st.objectifs || []).map(objLabel).filter((_, i) => filled(st.objectifs[i].indicateur) || filled(st.objectifs[i].public));
export const publicNames = (st) => [...new Set((st.publics || []).map((p) => (p.public || "").trim()).filter(Boolean))];
export const prioritaires = (st) => (st.publics || []).filter((p) => filled(p.public) && p.priorite === "1").map((p) => p.public.trim());

export function formulation(o) {
  if (!filled(o.indicateur)) return "";
  const verbe = (o.niveau || "").startsWith("Conatif") ? "Obtenir" : "Faire passer";
  return verbe === "Obtenir" && !filled(o.depart)
    ? `Obtenir ${o.cible || "[cible]"} pour l'indicateur « ${o.indicateur} »${filled(o.public) ? " auprès de " + o.public : ""}${o.echeance ? " d'ici le " + dateFr(o.echeance) : ""}.`
    : `Faire passer ${o.indicateur} de ${o.depart || "[départ]"} à ${o.cible || "[cible]"}${filled(o.public) ? " auprès de " + o.public : ""}${o.echeance ? ", d'ici le " + dateFr(o.echeance) : ""}.`;
}

export function budget(st) {
  const A = (st.actions || []).filter((a) => filled(a.action));
  const actions = A.reduce((s, a) => s + num(a.cout), 0);
  const mesure = num(st.mesure);
  const sous = actions + mesure;
  const reserve = sous * (num(st.reserve) / 100);
  const total = sous + reserve;
  const famille = {}; for (const a of A) { const k = (a.famille || "Non classé").split(" · ")[0]; famille[k] = (famille[k] || 0) + num(a.cout); }
  const parPublic = {}; for (const a of A) { const k = a.public || "Non ciblé"; parPublic[k] = (parPublic[k] || 0) + num(a.cout); }
  return { actions, mesure, reserve, total, famille, parPublic, enveloppe: num(st.enveloppe) };
}

export function mendelowHtml(rows, color = "var(--ink)") {
  const q = { ff: [], fa: [], af: [], aa: [] };
  for (const r of rows || []) {
    if (!filled(r.public) || !r.pouvoir || !r.interet) continue;
    q[(r.pouvoir === "Fort" ? "f" : "a") + (r.interet === "Fort" ? "f" : "a")].push(r.public + (r.priorite === "1" ? " ★" : ""));
  }
  const cell = (k, t, s) => `<div class="cell"><b>${t}</b><div class="muted" style="font-size:12px">${s}</div>${q[k].map((x) => `<span style="background:${color}">${esc(x)}</span>`).join("")}</div>`;
  return `<div class="matrix"><div class="ylab">Pouvoir →</div>${cell("fa", "Satisfaire", "Pouvoir fort · intérêt faible")}${cell("ff", "Associer étroitement", "Pouvoir fort · intérêt fort")}
    ${cell("aa", "Surveiller", "Pouvoir faible · intérêt faible")}${cell("af", "Informer, écouter", "Pouvoir faible · intérêt fort")}<div class="xlab">Intérêt →</div></div>`;
}

export function ganttHtml(st, color = "#2F2933") {
  const months = periode(st);
  const A = (st.actions || []).filter((a) => filled(a.action));
  if (!A.length) return "";
  const head = months.map((m) => `<th>${MOIS[Number(m.slice(5)) - 1].replace(".", "")}<br><span>${m.slice(2, 4)}</span></th>`).join("");
  const rows = A.map((a) => {
    const d = a.debut || months[0], f = a.fin || d;
    return `<tr><td class="gl">${esc(a.action)}</td>${months.map((m) => `<td>${m >= d && m <= f ? `<i style="background:${color}"></i>` : ""}</td>`).join("")}</tr>`;
  }).join("");
  const J = (st.jalons || []).filter((j) => filled(j.jalon) && j.date);
  const jal = J.length ? `<tr><td class="gl"><b>Jalons</b></td>${months.map((m) => { const x = J.filter((j) => j.date.slice(0, 7) === m); return `<td>${x.length ? `<em title="${esc(x.map((j) => j.jalon).join(", "))}">◆</em>` : ""}</td>`; }).join("")}</tr>` : "";
  return `<div class="scroll-x"><table class="gantt"><tr><th class="gl"></th>${head}</tr>${rows}${jal}</table></div>`;
}

// Contrôles de cohérence sur l'ensemble du plan : [ok, message, étape]
export function coherence(st) {
  const res = [];
  const O = (st.objectifs || []).filter((o) => filled(o.indicateur) || filled(o.public));
  const P = (st.publics || []).filter((p) => filled(p.public));
  const prio = prioritaires(st);
  const A = (st.actions || []).filter((a) => filled(a.action));
  const b = budget(st);
  const g = st.diag || {};
  res.push([filled(g.public) && filled(g.ceci) && filled(g.cela), "Le diagnostic tient en une phrase complète", 1]);
  res.push([O.length >= 1, "Au moins un objectif", 2]);
  O.forEach((o, i) => res.push([filled(o.public) && filled(o.indicateur) && filled(o.depart) && filled(o.cible) && filled(o.echeance), `Objectif ${i + 1} : public, indicateur, valeur de départ, cible et échéance`, 2]));
  res.push([P.some((p) => p.type === "Interne") && P.some((p) => p.type === "Externe"), "Des publics internes et externes", 3]);
  res.push([prio.length >= 1 && prio.length <= 3, `Un à trois publics prioritaires (${prio.length} actuellement)`, 3]);
  const posi = st.posi || {};
  res.push([["public", "marque", "categorie", "benefice", "preuve"].every((k) => filled(posi[k])), "Un positionnement complet, preuve comprise", 4]);
  const piliers = (st.piliers || []).filter((x) => filled(x.pilier));
  res.push([piliers.length >= 2 && piliers.every((x) => filled(x.preuve)), "Chaque pilier du message a sa preuve", 4]);
  const msgPubs = (st.msgs || []).filter((m) => filled(m.message)).map((m) => (m.public || "").trim());
  prio.forEach((p) => res.push([msgPubs.includes(p), `Un message pour le public prioritaire « ${p} »`, 4]));
  res.push([A.length >= 3, `Au moins trois actions (${A.length} actuellement)`, 5]);
  res.push([A.every((a) => a.public && a.objectif), "Chaque action vise un public et sert un objectif", 5]);
  prio.forEach((p) => res.push([A.some((a) => a.public === p), `Au moins une action pour « ${p} »`, 5]));
  O.forEach((o, i) => res.push([A.some((a) => a.objectif === objLabel(o, i)), `Au moins une action sert l'objectif ${i + 1}`, 5]));
  res.push([new Set(A.map((a) => a.famille).filter(Boolean)).size >= 2, "Le mix combine au moins deux familles PESO", 5]);
  res.push([b.mesure > 0, "Un budget est réservé à la mesure", 6]);
  res.push([num(st.reserve) > 0, "Une réserve pour les aléas", 6]);
  if (b.enveloppe) res.push([b.total <= b.enveloppe, `Le budget (${euros(b.total)}) tient dans l'enveloppe (${euros(b.enveloppe)})`, 6]);
  res.push([A.every((a) => a.debut && filled(a.responsable)), "Chaque action est datée et a un responsable", 7]);
  const K = (st.kpis || []).filter((k) => filled(k.indicateur));
  res.push([K.length >= O.length && K.length > 0, "Un indicateur suivi par objectif au tableau de bord", 8]);
  res.push([(st.risques || []).some((r) => filled(r.risque) && filled(r.parade)), "Au moins un risque anticipé, avec sa parade", 8]);
  return res;
}

export const STEPS = [
  {
    key: "identite", title: "Votre organisation", short: "Organisation",
    intro: "Ces informations composent la page de garde et la charte de vos documents : votre logo et vos couleurs sont appliqués aux exports Word, Excel et PDF.",
    fields: [
      { type: "text", id: "org", label: "Organisation" },
      { type: "text", id: "titre", label: "Titre du plan", placeholder: "Ex. Plan de communication 2027 · lancement de la gamme Durable" },
      { type: "text", id: "auteur", label: "Rédigé par" },
      { type: "text", id: "fonction", label: "Fonction" },
      { type: "month", id: "debut", label: "Début de la période couverte" },
      { type: "month", id: "fin", label: "Fin de la période couverte" },
      { type: "number", id: "enveloppe", label: "Enveloppe budgétaire disponible (€, facultatif)" },
      { type: "image", id: "logo", label: "Logo", hint: "PNG ou JPG. Il apparaît en page de garde et dans les en-têtes." },
      { type: "color", id: "c1", label: "Couleur principale", value: "#1F3A5F" },
      { type: "color", id: "c2", label: "Couleur d'accent", value: "#E0A100" },
    ],
  },
  {
    key: "diagnostic", title: "Le diagnostic", short: "Diagnostic",
    intro: "Le point de départ : ce qui se passe, ce qui dépend de vous, ce qui vient de l'environnement, et le problème de communication à résoudre.",
    fields: [
      { type: "textarea", id: "contexte", label: "Le contexte et l'enjeu", rows: 4, placeholder: "Le projet, ce qui change, pourquoi communiquer maintenant." },
      { type: "swot", id: "swot", count: 4, summaryLabel: "SWOT" },
      DIAG,
    ],
  },
  {
    key: "objectifs", title: "Les objectifs", short: "Objectifs",
    intro: "Un à quatre objectifs SMART. La formulation se rédige toute seule : un public, un indicateur, une valeur de départ, une cible, une échéance.",
    fields: [
      { type: "rows", id: "objectifs", min: 1, max: 4, rowLabel: "Objectif", gridCols: 3, addLabel: "Ajouter un objectif",
        columns: [{ id: "public", label: "Public" }, { id: "niveau", label: "Niveau", type: "select", options: NIVEAUX }, { id: "indicateur", label: "Indicateur", placeholder: "Ex. part de la cible qui associe la marque à la fiabilité" },
          { id: "depart", label: "Valeur de départ", placeholder: "Ex. 18 %" }, { id: "cible", label: "Valeur cible", placeholder: "Ex. 35 %" }, { id: "echeance", label: "Échéance", type: "date" }] },
      { type: "live", id: "formulations", render: (o) => {
        const F = (o.objectifs || []).map((x, i) => [i, formulation(x)]).filter(([, f]) => f);
        return F.length ? `<div class="card gold" style="margin:0"><div class="overline">Formulations</div><ol style="margin:0;padding-left:20px">${F.map(([, f]) => `<li>${esc(f)}</li>`).join("")}</ol></div>` : "";
      } },
    ],
  },
  {
    key: "publics", title: "Les publics", short: "Publics",
    intro: "Internes et externes. Placez chacun selon son pouvoir sur votre projet et son intérêt pour lui, puis choisissez un à trois publics prioritaires.",
    fields: [
      { type: "rows", id: "publics", min: 3, max: 10, rowLabel: "Public", gridCols: 3, addLabel: "Ajouter un public",
        columns: [{ id: "public", label: "Public" }, { id: "type", label: "Interne / externe", type: "select", options: ["Interne", "Externe"] },
          { id: "pouvoir", label: "Pouvoir", type: "select", options: ["Fort", "Faible"] }, { id: "interet", label: "Intérêt", type: "select", options: ["Fort", "Faible"] },
          { id: "priorite", label: "Priorité", type: "select", options: ["1", "2", "Hors plan"] }, { id: "attente", label: "Ce qu'il attend ou craint" }] },
      { type: "live", id: "matrice", render: (o) => mendelowHtml(o.publics) + `<p class="muted" style="margin-top:6px">★ = public prioritaire</p>` },
    ],
  },
  {
    key: "messages", title: "Positionnement et messages", short: "Messages",
    intro: "Ce que vous voulez qu'on retienne de vous, et ce que chaque public prioritaire doit retenir. Un pilier sans preuve est une promesse.",
    fields: [
      POSI,
      { type: "text", id: "toit", label: "Le message central", hint: "Une phrase que chaque porte-parole peut redire avec ses mots." },
      { type: "rows", id: "piliers", label: "Les piliers du message", min: 3, max: 3, rowLabel: "Pilier", gridCols: 2, columns: [{ id: "pilier", label: "Argument" }, { id: "preuve", label: "Preuve" }] },
      { type: "rows", id: "msgs", label: "Messages par public prioritaire", min: 1, max: 5, rowLabel: "Public", gridCols: 3, addLabel: "Ajouter un public",
        default: (st) => prioritaires(st).map((p) => ({ public: p })),
        columns: [{ id: "public", label: "Public", type: "select", options: (st) => publicNames(st) }, { id: "message", label: "Ce qu'il doit retenir" }, { id: "preuve", label: "Preuve" }] },
    ],
  },
  {
    key: "mix", title: "Le mix et les actions", short: "Actions",
    intro: "Chaque action vise un public, sert un objectif et appartient à une famille : payé, gagné, partagé, possédé. Ce tableau alimente le budget et le calendrier.",
    fields: [
      { type: "rows", id: "actions", min: 3, max: 20, rowLabel: "Action", gridCols: 4, addLabel: "Ajouter une action",
        columns: [{ id: "action", label: "Action", wide: true }, { id: "public", label: "Public visé", type: "select", options: (st) => publicNames(st) },
          { id: "objectif", label: "Objectif servi", type: "select", options: (st) => objectifLabels(st) }, { id: "famille", label: "Famille", type: "select", options: PESO },
          { id: "responsable", label: "Responsable" }, { id: "debut", label: "Début", type: "month" }, { id: "fin", label: "Fin", type: "month" }, { id: "cout", label: "Coût (€)", type: "number", min: 0 }] },
    ],
  },
  {
    key: "budget", title: "Le budget", short: "Budget",
    intro: "Le budget se calcule à partir de vos actions. Ajoutez la mesure et une réserve pour les aléas : c'est ce qui rend le plan défendable.",
    fields: [
      { type: "choice", id: "methode", label: "Méthode de fixation", options: METHODES, cols: true },
      { type: "number", id: "mesure", label: "Budget de mesure et d'évaluation (€)", hint: "Études, sondages, outils de suivi. Repère courant : 5 à 10 % du budget." },
      { type: "number", id: "reserve", label: "Réserve pour aléas (% du budget)", hint: "Repère courant : 10 %." },
      { type: "live", id: "budgetvue", render: (o) => {
        const b = budget(o);
        const over = b.enveloppe && b.total > b.enveloppe;
        const fam = Object.entries(b.famille).map(([k, v]) => `<tr><td>${esc(k)}</td><td style="text-align:right">${euros(v)}</td><td style="text-align:right">${b.actions ? Math.round((v / b.actions) * 100) : 0} %</td></tr>`).join("");
        return `<div class="stat" style="margin-bottom:14px"><div class="s light"><b>${euros(b.actions)}</b>Actions</div><div class="s light"><b>${euros(b.mesure)}</b>Mesure</div><div class="s light"><b>${euros(b.reserve)}</b>Réserve</div>
          <div class="s" style="${over ? "background:#7A2E22" : ""}"><b>${euros(b.total)}</b>${b.enveloppe ? (over ? "Total : au-dessus de l'enveloppe" : "Total : dans l'enveloppe") : "Total"}</div></div>
          ${fam ? `<table class="gridtable"><tr><th>Famille</th><th style="text-align:right">Montant</th><th style="text-align:right">Part</th></tr>${fam}</table>` : ""}`;
      } },
    ],
  },
  {
    key: "calendrier", title: "Le calendrier", short: "Calendrier",
    intro: "Le diagramme se dessine à partir des dates de vos actions. Ajoutez les jalons qui comptent : validations, lancements, temps forts.",
    fields: [
      { type: "live", id: "gantt", render: (o) => ganttHtml(o) || `<p class="muted">Datez vos actions à l'étape « Actions » pour voir le calendrier.</p>` },
      { type: "rows", id: "jalons", label: "Jalons", min: 1, max: 10, rowLabel: "Jalon", gridCols: 3, addLabel: "Ajouter un jalon",
        columns: [{ id: "jalon", label: "Jalon" }, { id: "date", label: "Date", type: "date" }, { id: "responsable", label: "Responsable" }] },
    ],
  },
  {
    key: "pilotage", title: "Le pilotage", short: "Pilotage",
    intro: "Comment vous saurez que le plan fonctionne, et ce que vous ferez si un aléa survient. C'est la partie que les directions regardent en premier.",
    fields: [
      { type: "rows", id: "kpis", label: "Tableau de bord", hint: "Un indicateur par objectif, avec sa source et sa fréquence.", min: 1, max: 8, rowLabel: "Indicateur", gridCols: 3, addLabel: "Ajouter un indicateur",
        default: (st) => (st.objectifs || []).filter((o) => filled(o.indicateur)).map((o) => ({ indicateur: o.indicateur, depart: o.depart, cible: o.cible })),
        columns: [{ id: "indicateur", label: "Indicateur", wide: true }, { id: "source", label: "Source", placeholder: "Ex. sondage, CRM, analytics" }, { id: "frequence", label: "Fréquence", type: "select", options: FREQ },
          { id: "responsable", label: "Responsable" }, { id: "depart", label: "Départ" }, { id: "cible", label: "Cible" }, { id: "alerte", label: "Seuil d'alerte" }] },
      { type: "rows", id: "risques", label: "Risques et parades", min: 1, max: 6, rowLabel: "Risque", gridCols: 3, addLabel: "Ajouter un risque",
        columns: [{ id: "risque", label: "Risque", wide: true }, { id: "probabilite", label: "Probabilité", type: "select", options: NIV3 }, { id: "impact", label: "Impact", type: "select", options: NIV3 },
          { id: "decideur", label: "Qui décide ?" }, { id: "parade", label: "Parade prévue", type: "textarea", wide: true }] },
      { type: "choice", id: "revue", label: "Rythme de revue du plan", options: ["Mensuelle", "Trimestrielle", "Semestrielle"], cols: true },
    ],
  },
];
