// Formation ORSYS DME · Marque employeur, attirer et fidéliser les talents
// Une activité = un objet. Les champs sont rendus par /js/fields.js ; `checks` alimente l'auto-contrôle.
import { esc, composeSentence } from "/js/fields.js";

const filled = (v) => v != null && String(v).trim() !== "";
const n = (v) => Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0;
const euros = (v) => Math.round(v).toLocaleString("fr-FR") + " €";
const nonEmpty = (rows, k) => (rows || []).filter((r) => r && filled(r[k]));

// ---------- Référentiels repris du support ----------
export const PERSONA_Q = [
  ["Qui est-il ?", "Situation, expérience, contraintes de vie, ce qui l'occupe aujourd'hui."],
  ["Qu'est-ce qui le fait fuir ?", "Les signaux qui le découragent, du titre de l'offre au premier appel."],
  ["Qu'est-ce qui le décide ?", "Le déclic final : une rencontre, une preuve, une réponse rapide."],
];
const SOURCES_INFO = ["Donnée : entretien ou enquête", "Donnée : chiffres RH ou ATS", "Témoignage d'un salarié", "Supposition de l'équipe"];
const ETAPES = [
  ["Découvrir", "Il entend parler de vous : bouche-à-oreille, offre, réseau, IA."],
  ["S'informer", "Il vérifie : site, avis, salariés, réponses des IA."],
  ["Postuler", "Il mesure l'effort demandé : formulaire, CV, temps passé."],
  ["Être évalué", "Il juge votre sérieux : délais, interlocuteurs, retours."],
  ["Décider", "Il compare : offre, preuve, sentiment."],
  ["Intégrer", "Il confronte la promesse à la réalité, dès le premier jour."],
];
const RESSENTI = ["Fluide", "Moyen", "Point de rupture"];
const ECOUTE = {
  "Interne · Baromètre salariés et eNPS": ["Sur une échelle de 0 à 10, recommanderiez-vous notre entreprise comme employeur à un proche ? Pourquoi cette note ?", "Qu'est-ce qui vous fait rester ?", "Qu'est-ce qui pourrait vous faire partir ?", "Qu'est-ce qui a changé, en bien ou en mal, depuis un an ?", "Que diriez-vous à un ami qui hésite à nous rejoindre ?"],
  "Interne · Rapport d'étonnement à trois mois": ["Qu'est-ce qui vous a surpris en bien depuis votre arrivée ?", "Qu'est-ce qui vous a surpris en moins bien ?", "Qu'est-ce qui ne correspondait pas à ce que l'on vous avait dit en entretien ?", "Qu'auriez-vous aimé savoir avant de signer ?", "Que changeriez-vous dans votre accueil ?"],
  "Interne · Entretien de départ": ["Racontez-moi le moment où vous avez commencé à penser à partir.", "Qu'est-ce qui aurait pu vous faire rester ?", "Qu'est-ce que votre nouvel employeur vous offre que nous n'offrions pas ?", "Qu'est-ce que vous regretterez ?", "Que diriez-vous de nous à quelqu'un qui hésite à nous rejoindre ?"],
  "Interne · Groupe d'écoute par population": ["Décrivez une bonne journée de travail ici.", "Décrivez une mauvaise journée.", "Qu'est-ce qui rend notre métier difficile à expliquer à l'extérieur ?", "Qu'est-ce que nous faisons mieux que les autres employeurs du secteur ?", "Qu'est-ce que l'on promet et que l'on ne tient pas ?"],
  "Interne · Données RH (turnover, départs en période d'essai)": ["Quelles équipes concentrent les départs avant douze mois ?", "À quel moment du parcours les départs se produisent-ils ?", "Quels postes restent ouverts le plus longtemps ?", "Quelles sources de recrutement donnent les embauches qui restent ?", "Quels écarts entre sites, métiers ou managers ?"],
  "Interne · Les managers": ["Que promettez-vous en entretien de recrutement ?", "Qu'est-ce que vous ne pouvez pas tenir aujourd'hui ?", "Que vous disent les candidats qui refusent ?", "Qu'est-ce qui fait rester les meilleurs de votre équipe ?", "De quoi auriez-vous besoin pour mieux accueillir ?"],
  "Externe · Avis en ligne": ["Quels thèmes reviennent dans les cinquante derniers avis ?", "Qu'est-ce qui est loué de façon récurrente ?", "Qu'est-ce qui est reproché de façon récurrente ?", "Les avis diffèrent-ils selon les métiers ou les sites ?", "Répondons-nous aux avis, et comment ?"],
  "Externe · Candidats, y compris refusés et ayant décliné": ["Comment avez-vous entendu parler de nous ?", "Qu'est-ce qui vous a donné envie de postuler ?", "Comment avez-vous vécu nos délais et nos réponses ?", "Pour ceux qui ont décliné : qu'est-ce qui a fait pencher la balance ailleurs ?", "Que diriez-vous de notre processus à un ami ?"],
  "Externe · Écoles et partenaires emploi": ["Que disent vos étudiants ou vos candidats de nous ?", "À qui nous comparent-ils ?", "Qu'est-ce qui les freine ?", "Quels employeurs du secteur sont les plus demandés, et pourquoi ?", "Que pourrions-nous faire ensemble ?"],
  "Externe · Offres des concurrents": ["Quels salaires affichent-ils pour des postes comparables ?", "Quelle promesse mettent-ils en avant ?", "Quels délais et quelles étapes annoncent-ils ?", "Quels avantages citent-ils que nous ne citons pas ?", "Qu'est-ce qu'ils ne peuvent pas dire et que nous pouvons dire ?"],
  "Externe · Écoute sociale et médias locaux": ["Où parle-t-on de nous comme employeur ?", "Sur quel ton ?", "Qui en parle : salariés, anciens, candidats, presse ?", "Quel événement a fait réagir ces derniers mois ?", "Quel sujet revient sans que nous l'ayons lancé ?"],
  "Externe · Audit des assistants IA": ["Quel est le salaire d'un [poste] chez [entreprise] ?", "Comment est le management chez [entreprise] ?", "Fait-il bon travailler chez [entreprise] ?", "Quelles sont les perspectives d'évolution chez [entreprise] ?", "Quelles entreprises recommandes-tu pour un [poste] à [ville], et pourquoi ?"],
};
const SCENARIOS = ["Révéler · l'expérience est bonne, l'image est faible ou floue", "Réaligner · la promesse dépasse la réalité, on corrige d'abord les pratiques", "Repositionner · les cibles ou le marché ont changé, on redéfinit la promesse"];
const FAMILLES = ["Rémunération et avantages", "Opportunités", "Organisation", "Travail", "Personnes"];
const CRASH = [
  "Vraie : les salariés la signeraient sans rire",
  "Désirable : les cibles prioritaires y voient un bénéfice qui compte pour elles",
  "Distinctive : elle passe le test du logo (un concurrent ne pourrait pas la signer)",
  "Durable : elle sera encore vraie dans trois ans",
  "Tenable : chaque manager peut la tenir dans son équipe, dès lundi",
];
const ZONES = ["Attirer", "Convertir", "Intégrer", "Fidéliser"];
const OUTILS = ["Logiciel de recrutement (ATS)", "Statistiques du site carrière", "Statistiques des réseaux", "Enquête en ligne", "Plateformes d'avis", "SIRH et paie", "Audit des IA"];
const INDICATEURS_TRI = [
  "Nombre d'abonnés à la page entreprise", "Délai de pourvoi des postes critiques", "Nombre de vues des offres", "Départs avant 12 mois d'ancienneté",
  "Nombre de likes sur les vidéos métier", "Taux d'acceptation des offres", "Nombre total de candidatures reçues", "Part de candidatures pertinentes",
];
const VANITE = ["Nombre d'abonnés à la page entreprise", "Nombre de vues des offres", "Nombre de likes sur les vidéos métier", "Nombre total de candidatures reçues"];
const DISCRIM = [
  [/\bjeunes?\b/i, "« jeune » (critère d'âge)"], [/\bdynamiques?\b/i, "« dynamique » (souvent lu comme un critère d'âge)"],
  [/\b\d{2}\s*(?:à|-)\s*\d{2}\s*ans\b/i, "une tranche d'âge"], [/\b(?:moins|plus) de \d{2} ans\b/i, "une limite d'âge"],
  [/\bbelle présentation\b|\bphysique\b/i, "l'apparence physique"], [/\blangue maternelle\b|\bnatif\b|\bnative\b/i, "« langue maternelle » ou « natif » (origine)"],
  [/\bnationalité\b/i, "la nationalité"], [/\bsans enfants?\b|\bcélibataire\b|\bsituation de famille\b/i, "la situation de famille"],
  [/\bhomme\b(?!\s*\/)|\bfemme\b(?!\s*\/)/i, "un genre précisé"],
];

const PROMESSE = {
  type: "sentence", id: "promesse", label: "Votre promesse employeur",
  hint: "La dernière partie, l'exigence assumée, rend la promesse crédible et filtre ceux qui ne resteraient pas.",
  parts: ["Chez", { id: "entreprise", placeholder: "entreprise" }, ", vous", { id: "benefice", placeholder: "bénéfice principal" },
    "grâce à", { id: "preuve", placeholder: "preuve distinctive" }, ". En échange, nous attendons", { id: "exigence", placeholder: "exigence assumée" }, "."],
};
export const promesseText = (o) => composeSentence(PROMESSE, o);

// ---------- Rendus visuels ----------
export function fenetreHtml(f = {}) {
  const q = (k, t, s, cls) => `<div class="jq ${cls}"><b>${t}</b><small>${s}</small><div>${esc(f[k] || "").replace(/\n/g, "<br>") || '<span class="muted">…</span>'}</div></div>`;
  return `<div class="johari"><div class="jh"></div><div class="jh">Connu des candidats</div><div class="jh">Ignoré des candidats</div>
    <div class="jv">Connu de nous</div>${q("vitrine", "La vitrine", "à entretenir", "v")}${q("atout", "L'atout caché", "à révéler", "a")}
    <div class="jv">Ignoré de nous</div>${q("angle", "L'angle mort", "à écouter", "m")}${q("inexplore", "La zone inexplorée", "à enquêter", "i")}</div>`;
}

// Ressentis du parcours : tableau compact (grille), avec reprise des anciennes réponses en lignes.
const parcoursRows = (o = {}) => ETAPES.map(([e], i) => ({ etape: e, ressenti: o.ressentis?.[e]?.Ressenti || o.parcours?.[i]?.ressenti || "" }));

function parcoursHtml(rows = []) {
  const col = { Fluide: "ok", Moyen: "mid", "Point de rupture": "ko" };
  return `<div class="journey">${ETAPES.map(([e], i) => {
    const r = rows[i] || {};
    return `<div class="step ${col[r.ressenti] || ""}"><i>${i + 1}</i><b>${esc(e)}</b><span>${esc(r.ressenti || "à évaluer")}</span></div>`;
  }).join("")}</div>`;
}

export function matriceCibles(rows = [], prio = []) {
  const q = { ff: [], fd: [], mf: [], md: [] };
  for (const r of rows) {
    if (!filled(r.cible) || !r.criticite || !r.rarete) continue;
    q[(r.criticite === "Forte" ? "f" : "m") + (r.rarete === "Rare" ? "f" : "d")].push(r.cible + (prio.includes(r.cible.trim()) ? " ★" : ""));
  }
  const cell = (k, t, s) => `<div class="cell"><b>${t}</b><div class="muted" style="font-size:12px">${s}</div>${q[k].map((x) => `<span>${esc(x)}</span>`).join("")}</div>`;
  return `<div class="matrix"><div class="ylab">Criticité pour l'activité →</div>
    ${cell("ff", "Priorité absolue", "Critiques et rares · promesse ciblée, approche directe")}${cell("fd", "Fidéliser", "Critiques et disponibles · le risque est le départ")}
    ${cell("mf", "Fabriquer le vivier", "Moins critiques mais rares · alternance, école interne")}${cell("md", "Processus efficace", "Moins critiques et disponibles · pas d'effort dédié")}
    <div class="xlab">Rare sur le marché ← → Disponible</div></div>`;
}

function plateformeHtml(o, dos) {
  const p = nonEmpty(o.piliers, "pilier");
  const crashOk = (o.crash || []).length === CRASH.length;
  return `<div class="platform">
    ${filled(o.raison) ? `<div class="pf-row"><b>Raison d'être</b><div>${esc(o.raison)}</div></div>` : ""}
    <div class="pf-promise"><b>Promesse</b><div>${esc(promesseText(o.promesse)) || '<span class="muted">Votre promesse apparaîtra ici.</span>'}</div>
      <span class="badge ${crashOk ? "ok" : ""}">${crashOk ? "Crash-test réussi" : `Crash-test : ${(o.crash || []).length}/5`}</span></div>
    <div class="pf-pillars">${(p.length ? p : [{}, {}, {}]).map((x, i) => `<div class="${x.statut === "Chantier à mener" ? "todo" : ""}"><b>Pilier ${i + 1}</b><div class="t">${esc(x.pilier) || "…"}</div><small>Preuve : ${esc(x.preuve) || "à trouver"}</small>${x.statut === "Chantier à mener" ? '<em>Chantier avant de communiquer</em>' : ""}</div>`).join("")}</div>
    ${filled(o.ton) || filled(o.signature) ? `<div class="pf-row"><b>Ton et signature</b><div>${esc(o.ton || "")}${filled(o.signature) ? ` · « ${esc(o.signature)} »` : ""}</div></div>` : ""}
  </div>`;
}

const fourchette = (o) => (n(o.smin) || n(o.smax) ? `${n(o.smin) ? euros(n(o.smin)) : "…"} à ${n(o.smax) ? euros(n(o.smax)) : "…"} ${o.periode || "brut annuel"}` : "");
const offreTexte = (o) => {
  const L = [];
  if (filled(o.titre)) L.push(o.titre, "");
  if (filled(o.accroche)) L.push(o.accroche, "");
  if (filled(o.semaine)) L.push("Votre semaine type", o.semaine, "");
  if (filled(o.apprendre)) L.push("Ce que vous apprendrez", o.apprendre, "");
  const f = fourchette(o);
  if (f || filled(o.avantages) || filled(o.temps)) L.push("Rémunération et conditions", [f, o.temps, o.avantages].filter(filled).join("\n"), "");
  if (filled(o.equipe)) L.push("Votre équipe", o.equipe, "");
  const P = nonEmpty(o.process, "etape");
  if (P.length) L.push("Le processus", ...P.map((r, i) => `${i + 1}. ${r.etape}${filled(r.delai) ? " (" + r.delai + ")" : ""}`), filled(o.contact) ? `Votre interlocuteur : ${o.contact}` : "");
  return L.join("\n").trim();
};

function offreHtml(o) {
  const P = nonEmpty(o.process, "etape");
  const words = offreTexte(o).split(/\s+/).filter(Boolean).length;
  const sec = (t, v) => (filled(v) ? `<h4>${t}</h4><p>${esc(v).replace(/\n/g, "<br>")}</p>` : "");
  return `<article class="jobad">
    <div class="ja-head"><div class="overline">Offre d'emploi</div><h3>${esc(o.titre) || "Titre du poste"}</h3>
      <div class="ja-tags">${fourchette(o) ? `<span>${esc(fourchette(o))}</span>` : '<span class="warn">Fourchette de salaire manquante</span>'}${filled(o.lieu) ? `<span>${esc(o.lieu)}</span>` : ""}${filled(o.temps) ? `<span>${esc(o.temps)}</span>` : ""}</div></div>
    ${filled(o.accroche) ? `<p class="ja-lead">${esc(o.accroche)}</p>` : ""}
    ${sec("Votre semaine type", o.semaine)}${sec("Ce que vous apprendrez", o.apprendre)}${sec("Avantages", o.avantages)}${sec("Votre équipe", o.equipe)}
    ${P.length ? `<h4>Le processus</h4><ol class="ja-proc">${P.map((r) => `<li><b>${esc(r.etape)}</b>${filled(r.delai) ? ` <span>${esc(r.delai)}</span>` : ""}</li>`).join("")}</ol>${filled(o.contact) ? `<p>Votre interlocuteur : <b>${esc(o.contact)}</b></p>` : ""}` : ""}
    <div class="ja-foot">${words} mots · environ ${Math.max(1, Math.round(words / 230))} min de lecture</div></article>`;
}

function promptIA(o, dos) {
  const persona = (dos.at1?.persona || []).filter((r) => filled(r.reponse)).map((r) => `- ${r.question} ${r.reponse}`).join("\n");
  const prom = promesseText(dos.at3?.promesse);
  return `Tu es un candidat exigeant et un expert du recrutement. Critique l'offre d'emploi ci-dessous sans la réécrire.
${persona ? `\nLe candidat visé (persona) :\n${persona}\n` : ""}${prom ? `\nLa promesse employeur que l'offre doit tenir : ${prom}\n` : ""}
Donne-moi, en listes courtes :
1. Ce qui donne envie de postuler.
2. Ce qui ferait fuir ce candidat, phrase par phrase.
3. Les informations qui manquent pour décider (salaire, lieu, rythme, processus, délais).
4. Tout terme qui pourrait être discriminatoire ou exclure des profils (âge, genre, origine, apparence, exigences non nécessaires).
5. Les trois corrections les plus rentables, par ordre d'importance.

L'offre :
"""
${offreTexte(o) || "(collez ici votre offre)"}
"""`;
}

function boardHtml(rows = []) {
  const R = nonEmpty(rows, "resultat");
  return `<div class="board">${ZONES.map((z) => {
    const L = R.filter((r) => r.zone === z);
    return `<div class="zone"><b>${z}</b>${L.length ? L.map((r) => `<div class="kpi-line"><div class="t">${esc(r.resultat)}</div><div class="v"><span>${esc(r.depart || "?")}</span> → <span class="c">${esc(r.cible || "?")}</span></div>${filled(r.miroir) ? `<small>Miroir : ${esc(r.miroir)}</small>` : ""}</div>`).join("") : '<div class="muted" style="font-size:13px">Aucun indicateur</div>'}</div>`;
  }).join("")}</div>`;
}

// ---------- Configuration ----------
export default {
  id: "dme",
  title: "Marque employeur, attirer et fidéliser les talents",
  org: "ORSYS Formation · Réf. DME",
  docTitle: "Ma stratégie de marque employeur",
  sessionExample: "Ex. DME0712",
  welcome: "Vos réponses sont enregistrées au fil de l'eau. Exercice après exercice, elles composent votre propre stratégie de marque employeur, téléchargeable à la fin.",
  tool: { href: "ma-marque", label: "Construire ma stratégie de marque employeur" },
  extraTools: [{ href: "audit-ia", label: "Auditer ce que les IA disent de nous" }, { href: "tunnel", label: "Calculer les indicateurs de mon tunnel" }],

  cas: {
    nom: "Valmont",
    html: `<p><b>Cas fictif, chiffres illustratifs.</b> Valmont conçoit et maintient des systèmes de traitement de l'air pour les hôpitaux et l'industrie. 850 salariés, un siège à Lyon, une usine et un centre de maintenance à Valenciennes. Le carnet de commandes est plein.</p>
      <p><b>La situation.</b> Inès Garnier vient d'être nommée responsable marque employeur. 46 postes sont ouverts, dont 19 techniciens de maintenance introuvables. Quatre jeunes ingénieurs sont partis avant leur premier anniversaire. Le directeur général, Philippe Aubry, veut « une vidéo qui claque » pour la fin du mois.</p>
      <p><b>Ce que l'on sait.</b> Note moyenne des avis en ligne : 3,1/5, avec « management à l'ancienne » en tête des critiques. Délai moyen de recrutement d'un technicien : 75 jours. Une école interne forme les techniciens pendant six mois, et 92 % des alternants sont embauchés, mais personne n'en parle à l'extérieur. Les salaires ne sont affichés dans aucune offre. À Valenciennes, Karim Benali, manager maintenance, a vu partir trois techniciens cette année.</p>
      <p><b>Les personnages.</b> Inès (RH et communication, lucide, sans budget), Philippe (direction, veut des résultats visibles), Karim (management de proximité, méfiant envers « le siège »), Léa Moreau (ingénieure data, 26 ans, neuf mois d'ancienneté, hésite à partir).</p>`,
  },

  quizzes: {
    positionnement: [
      { q: "Qui a proposé en 1996 la première définition de la marque employeur ?", options: ["Philip Kotler", "Tim Ambler et Simon Barrow", "Denise Rousseau", "Michael Spence"], answer: 1, explain: "Ambler et Barrow (1996) : l'ensemble des bénéfices fonctionnels, économiques et psychologiques procurés par l'emploi et associés à l'entreprise qui emploie." },
      { q: "Que désigne l'EVP ?", options: ["Le budget annuel de la marque employeur", "La proposition de valeur employeur : ce que l'on offre en échange de l'engagement", "Un indicateur d'engagement des salariés", "Le logo de la page carrière"], answer: 1, explain: "Employee Value Proposition : la promesse, structurée par familles de bénéfices (rémunération, opportunités, organisation, travail, personnes)." },
      { q: "Ce que perçoivent les candidats de vous aujourd'hui, c'est…", options: ["votre identité employeur", "votre promesse", "votre image employeur", "votre culture"], answer: 2, explain: "L'identité est ce que l'on est, la promesse ce que l'on s'engage à offrir, l'image ce que les cibles perçoivent, la réputation le jugement accumulé." },
      { q: "Une force réelle de l'entreprise, connue en interne mais jamais racontée à l'extérieur, se place dans la fenêtre de l'employeur en…", options: ["vitrine", "atout caché", "angle mort", "zone inexplorée"], answer: 1, explain: "Connu de nous, ignoré des candidats : c'est un atout caché, à révéler." },
      { q: "La promesse dépasse la réalité vécue par les salariés. Quel scénario choisir ?", options: ["Révéler : communiquer davantage", "Réaligner : corriger d'abord les pratiques, ensuite communiquer", "Repositionner : changer de cibles", "Lancer une campagne vidéo"], answer: 1, explain: "Communiquer en situation de réalignement accélère la dégradation : chaque nouveau salarié vérifie la promesse de l'intérieur." },
      { q: "Sur 100 salariés interrogés : 50 donnent 9 ou 10, 20 donnent 7 ou 8, 30 donnent 0 à 6. Quel est l'eNPS ?", options: ["+50", "+20", "+70", "-10"], answer: 1, explain: "eNPS = % de promoteurs (9 et 10) moins % de détracteurs (0 à 6) : 50 - 30 = +20. Les notes 7 et 8 ne comptent pas." },
      { q: "Dans une offre d'emploi en France, la mention « jeune et dynamique »…", options: ["est conseillée pour attirer les profils motivés", "est interdite : elle introduit un critère d'âge discriminatoire", "est autorisée si le poste est physique", "est autorisée dans les PME"], answer: 1, explain: "Code du travail, articles L1132-1 (discriminations) et L5331-2 (pas de limite d'âge dans une offre, sauf exceptions légales)." },
      { q: "Où en est la transparence salariale (directive UE 2023/970) en France, en décembre 2026 ?", options: ["Elle n'existe qu'au niveau européen, sans projet français", "Le projet de loi de transposition est déposé au Sénat, les mesures ne sont pas encore applicables", "La loi est en vigueur depuis le 7 juin 2026", "Elle ne concerne que la fonction publique"], answer: 1, explain: "Projet de loi présenté le 10 septembre 2026 et déposé au Sénat en procédure accélérée. Le principe d'égalité de rémunération s'applique déjà ; vérifiez l'avancement du texte le jour de la session." },
      { q: "Selon le règlement européen sur l'IA, un logiciel d'IA qui trie des candidatures est…", options: ["un système à risque minimal", "un système à haut risque", "un système interdit", "hors du champ du règlement"], answer: 1, explain: "Emploi et recrutement figurent à l'annexe III (haut risque). Les obligations s'appliquent à partir du 2 décembre 2027, après le report voté en 2026." },
      { q: "Montrer aussi les aspects difficiles du poste avant l'embauche (astreintes, cadence)…", options: ["fait fuir les bons candidats", "réduit modestement les départs, surtout parce que l'employeur paraît honnête", "est interdit par le code du travail", "n'a aucun effet mesurable"], answer: 1, explain: "L'aperçu réaliste du poste (Wanous ; méta-analyse d'Earnest, Allen et Landis, 2011) : un effet réel mais modeste, qui passe par l'honnêteté perçue." },
      { q: "Lequel est un indicateur de décision, et non de vanité ?", options: ["Le nombre d'abonnés à la page entreprise", "Le nombre de vues d'une vidéo métier", "Le taux de départ avant 12 mois", "Le nombre total de candidatures reçues"], answer: 2, explain: "Test : si ce chiffre double ou baisse de moitié, que ferons-nous différemment lundi ? Les départs précoces déclenchent une décision." },
      { q: "Des postes critiques pour l'activité mais faciles à pourvoir sur le marché appellent d'abord…", options: ["une campagne de notoriété", "un effort de fidélisation : le risque est le départ, pas le recrutement", "des partenariats écoles", "aucun effort particulier"], answer: 1, explain: "Matrice criticité et rareté : critiques et disponibles, on fidélise et on fait évoluer en interne." },
    ],
  },

  // Récapitulatif d'une page : ce que le stagiaire emporte et relit dans trois mois.
  recap: (dos) => {
    let num = 0;
    const sec = (title, body) => (body ? `<section><h2><span>${++num}</span>${title}</h2>${body}</section>` : "");
    const ul = (arr) => { const a = (arr || []).filter(filled); return a.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""; };
    const out = [];
    const a = dos["test-amont"], b = dos["test-aval"];
    if (a?.done || b?.done) {
      out.push(`<section><div class="kpis">${a?.done ? `<div class="kpi"><b>${a.score}/12</b>Test de début</div>` : ""}${b?.done ? `<div class="kpi"><b>${b.score}/12</b>Test de fin</div>` : ""}${a?.done && b?.done ? `<div class="kpi"><b>${b.score - a.score >= 0 ? "+" : ""}${b.score - a.score}</b>Progression</div>` : ""}</div></section>`);
    }
    const a1 = dos.at1 || {};
    out.push(sec("Mon candidat cible", (filled(a1.poste) ? `<p><b>${esc(a1.poste)}</b>${(a1.criteres || []).length ? ` · ce qui le décide : ${esc(a1.criteres.join(", "))}` : ""}</p>` : "") +
      (nonEmpty(a1.ruptures, "point").length ? `<p><b>Points de rupture à corriger :</b></p>` + ul(nonEmpty(a1.ruptures, "point").map((r) => `${r.point}${filled(r.correction) ? " → " + r.correction : ""}`)) : "")));
    const f = dos.at2 || {};
    if (["vitrine", "atout", "angle", "inexplore"].some((k) => filled(f[k]))) out.push(sec("Ma fenêtre de l'employeur", fenetreHtml(f)));
    const a3 = dos.at3 || {};
    const prom = promesseText(a3.promesse);
    out.push(sec("Ma stratégie", (filled(a3.scenario) ? `<p><b>Scénario :</b> ${esc(a3.scenario.split(" · ")[0])}${filled(a3.pourquoi) ? ` · ${esc(a3.pourquoi)}` : ""}</p>` : "") +
      ((a3.prio || []).length ? `<p><b>Cibles prioritaires :</b> ${esc(a3.prio.join(", "))}</p>` : "") +
      (prom ? `<p class="quote">${esc(prom)}</p>` : "") +
      ul(nonEmpty(a3.piliers, "pilier").map((p) => `${p.pilier}${filled(p.preuve) ? " (preuve : " + p.preuve + ")" : ""}${p.statut === "Chantier à mener" ? " · chantier à mener" : ""}`))));
    const o = dos.at4 || {};
    if (filled(o.titre)) out.push(sec("Mon offre d'emploi", `<p><b>${esc(o.titre)}</b>${fourchette(o) ? ` · ${esc(fourchette(o))}` : ""}</p>` + ul(nonEmpty(o.corrections, "correction").map((c) => c.correction))));
    const K = nonEmpty(dos.at5?.kpis, "resultat");
    if (K.length) out.push(sec("Mon tableau de bord", ul(K.map((k) => `${k.zone ? k.zone + " · " : ""}${k.resultat} : ${k.depart || "?"} → ${k.cible || "?"}${filled(k.decision) ? ` (si ça bouge : ${k.decision})` : ""}`))));
    const p90 = dos.plan90 || {};
    const phases = ["Enquêter", "Formuler", "Tester"];
    const p90html = (filled(p90.lundi) ? `<p class="quote">Dès lundi : ${esc(p90.lundi)}</p>` : "") +
      (p90.phases || []).map((ph, i) => {
        const L = (ph?.actions || []).filter((x) => filled(x.action));
        return L.length ? `<p><b>${phases[i]} :</b> ${L.map((x) => esc(x.action) + (x.date ? " (" + esc(x.date) + ")" : "")).join(" · ")}</p>` : "";
      }).join("") + (filled(p90.sponsor) ? `<p>Je le présente à : <b>${esc(p90.sponsor)}</b></p>` : "");
    out.push(sec("Mes 90 prochains jours", p90html));
    return out.filter(Boolean).join("");
  },

  activities: [
    {
      id: "test-amont", type: "quiz", quiz: "positionnement", num: "Activité 0", module: "Introduction",
      title: "Test de positionnement",
      objectif: "Mesurer vos connaissances de départ sur la marque employeur, ses outils et son cadre légal.",
      consigne: "Répondez seul, sans chercher la bonne réponse. Le même test sera repris en fin de formation.",
      livrable: "Votre score de départ, comparé à celui de la Finale.",
      intro: "12 questions, environ 6 minutes.",
      message: "Le même test vous sera proposé en fin de formation : vous verrez alors votre progression et les corrections.",
    },

    {
      id: "at1", num: "Exercice 1", module: "Module 1 · Les enjeux",
      title: "Dans la tête de nos candidats",
      objectif: "Analyser les comportements et attentes des candidats visés, leur perception des employeurs et leurs pratiques de recherche d'emploi.",
      consigne: "Environ 15 minutes, seul. Choisissez un poste difficile à pourvoir. Répondez à trois des six questions du persona (1, 4 et 6) en notant d'où vient chaque information, puis évaluez les six étapes du parcours candidat.",
      livrable: "Un persona sourcé et deux points de rupture du parcours à corriger.",
      caseHint: "Poste suggéré : technicien de maintenance en traitement de l'air à Valenciennes. 19 postes ouverts, 75 jours de délai moyen.",
      fields: [
        { type: "section", title: "1. Le poste fantôme", text: "Celui qui reste ouvert, que l'on republie, dont on parle en comité de direction." },
        { type: "text", id: "poste", label: "Le poste choisi", placeholder: "Ex. technicien de maintenance CVC, Valenciennes" },
        { type: "section", title: "2. Le persona en trois réponses", text: "Une phrase par réponse suffit. L'essentiel est la colonne de droite : ce que l'on sait, ou ce que l'on suppose." },
        { type: "rows", id: "persona", min: 3, max: 3, rowLabel: "Question", gridCols: 1, gridTemplate: "minmax(230px, 1.2fr) 2.2fr 1.3fr",
          default: () => PERSONA_Q.map(([q]) => ({ question: q })),
          columns: [{ id: "question", label: "Question" }, { id: "reponse", label: "Votre réponse", placeholder: "Une phrase" },
            { id: "source", label: "D'où le savez-vous ?", type: "select", options: SOURCES_INFO }] },
        { type: "live", id: "fiabilite", render: (o) => {
          const R = (o.persona || []).filter((r) => filled(r.reponse));
          if (!R.length) return "";
          const sup = R.filter((r) => r.source === SOURCES_INFO[3] || !r.source).length;
          return `<div class="stat" style="margin:-4px 0 16px"><div class="s light"><b>${R.length - sup}/${R.length}</b>Réponses appuyées sur des faits</div><div class="s ${sup > R.length / 2 ? "" : "light"}"><b>${sup}</b>Suppositions à vérifier</div></div>`;
        } },
        { type: "multi", id: "canaux", label: "Où cherche-t-il un emploi ? Cochez", cols: true, other: true, wallTitle: "Où cherchent les candidats visés",
          options: ["Indeed", "LinkedIn", "France Travail", "Bouche-à-oreille et cooptation", "Sites d'avis sur les employeurs", "Assistants IA (ChatGPT, Gemini…)", "Écoles, forums, salons", "Instagram, TikTok, Facebook", "Site carrière des entreprises", "Agences d'intérim et cabinets"] },
        { type: "pick", id: "criteres", label: "Ses trois critères décisifs", max: 3, cols: true, wallTitle: "Critères décisifs des candidats visés",
          options: ["Salaire affiché et juste", "Temps de trajet", "Horaires et équilibre de vie", "Télétravail", "Formation et évolution", "Sens et utilité du métier", "Manager et ambiance", "Stabilité de l'emploi", "Réputation de l'entreprise", "Rapidité du processus"] },
        { type: "section", title: "3. Le parcours candidat", text: "Six étapes, six occasions de tenir ou de trahir la promesse. Mettez-vous à la place de votre candidat et choisissez un ressenti par étape." },
        { type: "grid", id: "ressentis", corner: "Étape", rows: ETAPES.map(([e]) => e), cols: ["Ressenti"], cell: { type: "select", options: RESSENTI, empty: "·" } },
        { type: "live", id: "parcoursvue", print: true, summaryLabel: "Parcours candidat", render: (o) => parcoursHtml(parcoursRows(o)) },
        { type: "rows", id: "ruptures", label: "Vos deux points de rupture à corriger", hint: "Les deux étapes qui coûtent le plus de candidats, et ce que vous changez.", min: 2, max: 2, rowLabel: "Rupture", gridCols: 2,
          columns: [{ id: "point", label: "Ce qui casse" }, { id: "correction", label: "La correction" }] },
      ],
      wallExtra: (ps) => {
        const R = ps.flatMap((p) => (p.answers?.at1?.persona || []).filter((r) => filled(r.reponse)));
        if (!R.length) return "";
        const sup = R.filter((r) => r.source === SOURCES_INFO[3] || !r.source).length;
        const rup = {}; for (const p of ps) parcoursRows(p.answers?.at1 || {}).forEach((r) => { if (r.ressenti === "Point de rupture") rup[r.etape] = (rup[r.etape] || 0) + 1; });
        const top = Object.entries(rup).sort((a, b) => b[1] - a[1]);
        return `<h3>Ce que le groupe sait, et ce qu'il suppose</h3><div class="stat"><div class="s"><b>${Math.round((sup / R.length) * 100)} %</b>des réponses du persona sont des suppositions</div>${top.length ? `<div class="s light"><b>${esc(top[0][0])}</b>Étape la plus souvent en rupture (${top[0][1]})</div>` : ""}</div>`;
      },
      checks: (d) => {
        const P = (d.persona || []).filter((r) => filled(r.reponse));
        const faits = P.filter((r) => r.source && r.source !== SOURCES_INFO[3]).length;
        const R = nonEmpty(d.ruptures, "point");
        return [
          [filled(d.poste), "Un poste précis choisi"],
          [P.length === 3, `${P.length}/3 réponses du persona`],
          [P.length > 0 && P.every((r) => r.source), "Une source indiquée pour chaque réponse"],
          [faits >= 1, `Au moins une réponse appuyée sur un fait (${faits} actuellement)`],
          [(d.criteres || []).length === 3, "Trois critères décisifs"],
          [parcoursRows(d).every((r) => r.ressenti), "Les six étapes du parcours évaluées"],
          [R.length === 2 && R.every((r) => filled(r.correction)), "Deux ruptures, chacune avec sa correction"],
        ];
      },
    },

    {
      id: "at2", num: "Exercice 2", module: "Module 2 · Le positionnement",
      title: "Construire son outil d'investigation",
      objectif: "Construire un outil permettant de cerner son image de marque employeur, en interne et en externe.",
      consigne: "Environ 20 minutes, seul. Choisissez deux sources d'écoute, une interne et une externe. Gardez ou ajustez les trois questions proposées pour chacune, notez qui s'en charge et quand, puis placez vos premiers constats dans la fenêtre de l'employeur.",
      livrable: "Un kit d'enquête prêt à déployer et une première fenêtre de l'employeur.",
      caseHint: "Chez Valmont, l'école interne de six mois est un atout caché ; le « management à l'ancienne » cité dans les avis est un angle mort.",
      fields: [
        { type: "html", html: `<div class="card gold" style="margin:0"><div class="overline">À lire avant de commencer</div><p><b>Pourquoi cet exercice.</b> Avant d'écrire une promesse employeur (exercice 3), il faut savoir quelle image vous renvoyez vraiment, et pas seulement celle que vous croyez renvoyer. Vous préparez ici une petite enquête que vous pourrez lancer en rentrant : où écouter, quoi demander, qui s'en charge.</p><p><b>Vous n'interrogez personne aujourd'hui.</b> Vous construisez l'outil, pas les résultats. Les constats de la fenêtre de l'employeur sont vos hypothèses de départ : l'enquête les confirmera ou les corrigera.</p><ol style="margin:0;padding-left:20px"><li><b>Deux sources d'écoute</b> : une qui fait parler vos salariés (interne), une qui montre ce que voient les candidats et le marché (externe).</li><li><b>Trois questions par source</b>, déjà proposées : relisez-les, gardez celles qui vous servent, reformulez les autres.</li><li><b>Une ligne d'organisation</b> par source : quoi repérer, pour quand, par qui.</li><li><b>La fenêtre de l'employeur</b> : une phrase par case, avec ce que vous savez ou soupçonnez aujourd'hui.</li></ol></div>` },
        { type: "pick", id: "sources", label: "Vos deux sources d'écoute", hint: "Une interne et une externe. Trois questions sont proposées pour chacune : gardez-les, ajustez-les ou remplacez-les. Pour choisir, deux critères : celle que vous pourrez réellement lancer dans le mois, et celle qui répond à votre doute le plus fort (par exemple les avis en ligne si votre note vous inquiète, les entretiens de départ si le turnover vous préoccupe).", max: 2, cols: true, options: Object.keys(ECOUTE), wallTitle: "Sources d'écoute retenues" },
        { type: "group", id: "kit", repeat: 2, dynamic: true, hint: "Selon la source, ce sont les questions que vous poserez (enquête, entretien, groupe) ou celles que vous vous poserez en analysant (avis, données RH, offres des concurrents). Une bonne question est ouverte et ne souffle pas la réponse : « Êtes-vous satisfait de votre intégration ? » appelle un oui poli ; « Qu'est-ce qui vous a surpris depuis votre arrivée ? » fait parler.", itemTitle: (i, dos) => (dos.at2?.sources || [])[i] || `Source ${i + 1} · choisissez-la ci-dessus`, fields: [
          { type: "rows", id: "questions", min: 3, max: 5, rowLabel: "Question", gridCols: 1, addLabel: "Ajouter une question",
            default: (dos, o, ctx) => (ECOUTE[(dos.at2?.sources || [])[ctx.groupIndex]] || []).slice(0, 3).map((q) => ({ q })),
            columns: [{ id: "q", label: "Question ouverte, non orientée" }] },
          { type: "text", id: "quand", label: "Ce que vous allez repérer, quand et par qui", hint: "Une seule ligne, trois informations. Autre exemple, en interne : les raisons de départ citées dans les dix derniers entretiens, relues par le RRH avant fin février.", placeholder: "Ex. les thèmes récurrents des 50 derniers avis, codés par Inès d'ici le 15 janvier" },
        ] },
        { type: "live", id: "fermees", render: (o) => {
          const Q = (o.kit || []).flatMap((k) => (k?.questions || []).map((r) => r.q)).filter(filled);
          const bad = Q.filter((q) => /^(est-ce|êtes-vous|etes-vous|avez-vous|trouvez-vous|pensez-vous|aimez-vous|seriez-vous|diriez-vous que)\b/i.test(q.trim()));
          return bad.length ? `<p class="notice">Ces questions appellent un oui ou un non : reformulez-les en questions ouvertes (« qu'est-ce qui… », « racontez-moi… »).</p><ul class="muted">${bad.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : "";
        } },
        { type: "section", title: "La fenêtre de l'employeur", text: "Vos premiers constats, même provisoires, en une phrase chacun. En ligne : ce que nous savons de nous. En colonne : ce que les candidats savent de nous. Ce sont des hypothèses : écrivez ce que vous savez ou soupçonnez aujourd'hui, l'enquête préparée ci-dessus servira à le vérifier. Les exemples grisés viennent du cas Valmont." },
        { type: "text", id: "vitrine", label: "La vitrine · connu de nous et des candidats, à entretenir", hint: "Ce que vous mettez en avant et que les candidats vous reconnaissent déjà.", placeholder: "Ex. une entreprise industrielle solide, au carnet de commandes plein, qui équipe les hôpitaux" },
        { type: "text", id: "atout", label: "L'atout caché · connu de nous, ignoré à l'extérieur, à révéler", hint: "Ce que vos salariés apprécient et dont personne ne parle dehors : la matière première de votre future communication.", placeholder: "Ex. l'école interne de six mois, 92 % des alternants embauchés" },
        { type: "text", id: "angle", label: "L'angle mort · connu à l'extérieur, ignoré ou nié en interne, à écouter", hint: "Ce que disent les avis, les candidats ou les anciens, et que l'on préfère ne pas entendre en interne. Piste : la critique qui revient le plus souvent.", placeholder: "Ex. le « management à l'ancienne » cité en tête des avis" },
        { type: "text", id: "inexplore", label: "La zone inexplorée · ni nous ni eux ne le savons, à enquêter (facultatif)", hint: "Ce que personne ne sait encore : c'est exactement ce que votre enquête doit éclairer. Formulez-le comme une question.", placeholder: "Ex. pourquoi les jeunes ingénieurs partent-ils avant un an ?" },
        { type: "live", id: "fenetrevue", print: true, summaryLabel: "Fenêtre de l'employeur", render: (o) => fenetreHtml(o) },
      ],
      checks: (d) => {
        const S = d.sources || [];
        const K = (d.kit || []).slice(0, 2);
        const Q = K.flatMap((k) => (k?.questions || []).map((r) => r.q)).filter(filled);
        const fermees = Q.filter((q) => /^(est-ce|êtes-vous|etes-vous|avez-vous|trouvez-vous|pensez-vous|aimez-vous|seriez-vous|diriez-vous que)\b/i.test(q.trim())).length;
        return [
          [S.length === 2, "Deux sources d'écoute choisies"],
          [S.some((s) => s.startsWith("Interne")) && S.some((s) => s.startsWith("Externe")), "Une source interne et une externe"],
          [K.length === 2 && K.every((k) => (k?.questions || []).filter((r) => filled(r.q)).length >= 3), "Trois questions par source"],
          [Q.length > 0 && fermees === 0, fermees ? `${fermees} question${fermees > 1 ? "s" : ""} fermée${fermees > 1 ? "s" : ""} à reformuler` : "Des questions ouvertes"],
          [K.length === 2 && K.every((k) => filled(k?.quand)), "Pour chaque source : quoi repérer, quand et par qui"],
          [["vitrine", "atout", "angle"].every((k) => filled(d[k])), "Vitrine, atout caché et angle mort renseignés"],
        ];
      },
    },

    {
      id: "at3", num: "Exercice 3", module: "Module 3 · La stratégie",
      title: "Ma stratégie et ma plateforme",
      objectif: "Définir sa stratégie générale, ses grands axes et ses objectifs, puis décliner sa plateforme de marque.",
      consigne: "Environ 25 minutes, seul. Choisissez votre scénario, placez trois ou quatre cibles sur la matrice, situez-vous face aux concurrents, écrivez votre promesse avec la formule, appuyez-la sur des preuves et passez-la au crash-test.",
      livrable: "Une plateforme de marque employeur en version 1 et la liste des preuves à réunir.",
      caseHint: "Exemple de promesse Valmont : « Chez Valmont, vous apprenez un métier rare qui protège des vies, grâce à notre école interne de six mois. En échange, nous attendons de la rigueur et des astreintes partagées. »",
      fields: [
        { type: "recall", title: "Votre fenêtre de l'employeur (exercice 2)", render: (dos) => {
          const f = dos.at2 || {};
          return ["vitrine", "atout", "angle"].some((k) => filled(f[k])) ? fenetreHtml(f) : "";
        } },
        { type: "section", title: "1. Le scénario", text: "Le critère : l'écart entre identité et image." },
        { type: "choice", id: "scenario", label: "Votre scénario", options: SCENARIOS, wallTitle: "Scénarios choisis" },
        { type: "text", id: "pourquoi", label: "Pourquoi, en une phrase", placeholder: "Ex. l'intégration ne tient pas la promesse : on corrige avant de communiquer" },
        { type: "section", title: "2. Les cibles", text: "Une marque employeur qui parle à tout le monde ne parle à personne. Trois ou quatre populations, internes ou externes." },
        { type: "rows", id: "cibles", min: 3, max: 4, rowLabel: "Cible", gridCols: 4, addLabel: "Ajouter une cible",
          columns: [{ id: "cible", label: "Population" }, { id: "type", label: "Interne / externe", type: "select", options: ["Interne", "Externe"] },
            { id: "criticite", label: "Criticité", type: "select", options: ["Forte", "Moyenne"] }, { id: "rarete", label: "Sur le marché", type: "select", options: ["Rare", "Disponible"] }] },
        { type: "live", id: "matrice", print: true, summaryLabel: "Matrice criticité et rareté", render: (o) => matriceCibles(o.cibles, o.prio) + `<p class="muted" style="margin-top:6px">★ = cible prioritaire</p>` },
        { type: "pick", id: "prio", label: "Vos deux cibles prioritaires", max: 2, dynamic: true, wallTitle: "Cibles prioritaires du groupe",
          options: (dos, o) => [...new Set((o.cibles || []).map((r) => (r.cible || "").trim()).filter(Boolean))], emptyText: "Nommez d'abord vos cibles ci-dessus." },
        { type: "section", title: "3. Votre position face aux concurrents", text: "Une proposition de valeur forte n'excelle pas partout : elle assume ses points moyens et mise sur deux ou trois points d'excellence prouvables." },
        { type: "grid", id: "evp", corner: "Famille de bénéfices", rows: FAMILLES, cols: ["Position"], cell: { type: "select", options: ["Au-dessus", "Au niveau", "En dessous"], empty: "·" } },
        { type: "section", title: "4. La promesse", text: "Raison d'être, ton et signature se travaillent ensuite dans l'outil « Ma stratégie de marque employeur »." },
        { ...PROMESSE, summaryLabel: "Promesse" },
        { type: "rows", id: "piliers", label: "Deux ou trois piliers et leurs preuves", hint: "Un pilier sans preuve est un chantier, pas un message.", min: 2, max: 3, rowLabel: "Pilier", gridCols: 3, addLabel: "Ajouter un pilier",
          columns: [{ id: "pilier", label: "Pilier" }, { id: "preuve", label: "Preuve" }, { id: "statut", label: "Statut", type: "select", options: ["Prouvé aujourd'hui", "Chantier à mener"] }] },
        { type: "section", title: "5. Le crash-test", text: "Une seule réponse négative renvoie la promesse en chantier. Cochez seulement ce qui est vrai aujourd'hui." },
        { type: "checklist", id: "crash", items: CRASH, wallTitle: "Crash-test : critères validés" },
        { type: "live", id: "plateformevue", print: true, summaryLabel: "Plateforme de marque employeur", render: (o, dos) => plateformeHtml(o, dos) },
      ],
      checks: (d) => {
        const C = nonEmpty(d.cibles, "cible");
        const pr = d.promesse || {};
        const P = nonEmpty(d.piliers, "pilier");
        const evp = Object.values(d.evp || {}).map((x) => x?.Position).filter(Boolean);
        const res = [
          [filled(d.scenario) && filled(d.pourquoi), "Un scénario choisi et justifié"],
          [C.length >= 3 && C.every((r) => r.criticite && r.rarete), "Trois cibles au moins, placées sur la matrice"],
          [C.some((r) => r.type === "Interne"), "Au moins une cible interne (fidéliser, c'est aussi la marque employeur)"],
          [(d.prio || []).length === 2, "Deux cibles prioritaires"],
          [evp.length === 5 && evp.includes("Au-dessus"), "Les cinq familles situées, dont au moins un point d'excellence"],
          [["entreprise", "benefice", "preuve", "exigence"].every((k) => filled(pr[k])), "Une promesse complète, exigence comprise"],
          [P.length >= 2 && P.every((x) => filled(x.preuve)), "Deux piliers au moins, chacun avec sa preuve"],
          [(d.crash || []).length === 5, `Crash-test : ${(d.crash || []).length}/5`],
        ];
        if (filled(d.scenario) && d.scenario.startsWith("Réaligner")) res.push([P.some((x) => x.statut === "Chantier à mener"), "Réalignement : au moins un pilier identifié comme chantier"]);
        return res;
      },
    },

    {
      id: "at4", num: "Exercice 4", module: "Module 4 · La mise en œuvre",
      title: "Rédiger une offre d'emploi",
      objectif: "Rédiger une offre d'emploi cohérente avec votre plateforme, conforme et attractive pour la cible visée.",
      consigne: "Environ 20 minutes, seul. Reprenez votre poste fantôme et rédigez l'essentiel des sept blocs en cinq blocs courts, fourchette de salaire comprise. Faites-la critiquer par une IA avec le prompt fourni, puis notez les deux corrections que vous retenez.",
      livrable: "Une offre publiable, sa version critiquée et la liste des corrections retenues.",
      caseHint: "Rappel : les salaires ne sont affichés dans aucune offre Valmont, et le délai moyen de recrutement d'un technicien est de 75 jours.",
      fields: [
        { type: "recall", title: "Ce que l'offre doit tenir", render: (dos) => {
          const p = promesseText(dos.at3?.promesse);
          const c = dos.at1?.criteres || [];
          return (filled(dos.at1?.poste) ? `<p><b>Poste :</b> ${esc(dos.at1.poste)}</p>` : "") + (c.length ? `<p><b>Ce qui décide votre candidat :</b> ${esc(c.join(", "))}</p>` : "") + (p ? `<p><b>Votre promesse :</b> ${esc(p)}</p>` : "");
        } },
        { type: "section", title: "Les cinq blocs", text: "Phrases courtes : l'aperçu se construit sous vos yeux." },
        { type: "text", id: "titre", label: "1. Un titre clair", hint: "Le métier tel que le candidat le cherche, avec H/F ou un intitulé épicène.", default: (dos) => (filled(dos.at1?.poste) ? dos.at1.poste + " H/F" : "") },
        { type: "text", id: "lieu", label: "Lieu", placeholder: "Ex. Valenciennes, interventions dans un rayon de 80 km" },
        { type: "textarea", id: "accroche", label: "2. Une accroche", hint: "Le problème que ce poste résout, en deux phrases.", rows: 2 },
        { type: "textarea", id: "semaine", label: "3. Une semaine type", hint: "Trois ou quatre lignes : missions concrètes, outils, rythme, lieux.", rows: 3 },
        { type: "html", html: `<div class="field"><div class="label">4. Rémunération et conditions</div><p class="hint">Une fourchette. Bientôt une obligation : autant en faire un avantage avant les autres.</p></div>` },
        { type: "number", id: "smin", label: "Salaire minimum (€)" },
        { type: "number", id: "smax", label: "Salaire maximum (€)" },
        { type: "choice", id: "periode", label: "Exprimé en", options: ["brut annuel", "brut mensuel"], cols: true, noTally: true },
        { type: "text", id: "temps", label: "Temps de travail et rythme", placeholder: "Ex. 35 h, astreinte une semaine sur six, compensée" },
        { type: "text", id: "avantages", label: "Avantages (facultatif)" },
        { type: "text", id: "equipe", label: "5. L'équipe et le processus", hint: "Le manager et la taille de l'équipe en une phrase, puis les étapes : le processus est prérempli, ajustez-le.", placeholder: "Ex. une équipe de 8 techniciens, managée par Karim Benali" },
        { type: "rows", id: "process", min: 2, max: 5, rowLabel: "Étape", gridCols: 2, addLabel: "Ajouter une étape",
          default: () => [{ etape: "Échange téléphonique de 20 minutes", delai: "sous 5 jours" }, { etape: "Rencontre sur site avec le manager et un technicien", delai: "sous 10 jours" }, { etape: "Réponse définitive", delai: "48 h après la rencontre" }],
          columns: [{ id: "etape", label: "Étape" }, { id: "delai", label: "Délai annoncé" }] },
        { type: "text", id: "contact", label: "Interlocuteur nommé", placeholder: "Ex. Inès Garnier, responsable recrutement" },
        { type: "live", id: "apercu", print: true, summaryLabel: "L'offre", render: (o) => offreHtml(o) },
        { type: "live", id: "conformite", render: (o) => {
          const txt = [o.titre, o.accroche, o.semaine, o.apprendre, o.equipe, o.avantages].filter(filled).join(" ");
          const hits = DISCRIM.filter(([re]) => re.test(txt)).map(([, l]) => l);
          return hits.length ? `<p class="notice"><b>À vérifier :</b> votre texte contient ${hits.map(esc).join(", ")}. Ces mentions peuvent constituer une discrimination (code du travail, art. L1132-1 et L5331-2).</p>` : "";
        } },
        { type: "section", title: "La critique par l'IA", text: "Copiez ce prompt (cliquez dans le cadre, tout se sélectionne), collez-le dans l'assistant IA de votre choix, puis lisez la critique. N'y mettez aucune donnée personnelle." },
        { type: "live", id: "prompt", render: (o, dos) => `<textarea readonly rows="10" onclick="this.select()" style="font-size:14px;background:var(--surface-gold)">${esc(promptIA(o, dos))}</textarea>` },
        { type: "rows", id: "corrections", label: "Les deux corrections retenues", hint: "Les plus rentables, d'après la critique de l'IA ou votre relecture avec les yeux du persona.", min: 2, max: 4, rowLabel: "Correction", gridCols: 2, addLabel: "Ajouter une correction",
          columns: [{ id: "correction", label: "Ce que vous changez" }, { id: "origine", label: "Origine", type: "select", options: ["Critique de l'IA", "Relecture persona", "Auto-contrôle"] }] },
      ],
      checks: (d) => {
        const txt = [d.titre, d.accroche, d.semaine, d.apprendre, d.equipe, d.avantages].filter(filled).join(" ");
        const hits = DISCRIM.filter(([re]) => re.test(txt)).length;
        const P = nonEmpty(d.process, "etape");
        return [
          [filled(d.titre) && /\b(H\/F|F\/H|H-F|F-H)\b/i.test(d.titre), "Un titre clair, avec H/F ou F/H"],
          [filled(d.accroche) && filled(d.semaine) && filled(d.equipe), "Accroche, semaine type et équipe rédigées"],
          [n(d.smin) > 0 && n(d.smax) >= n(d.smin), "Une fourchette de salaire cohérente"],
          [P.length >= 2 && P.every((r) => filled(r.delai)) && filled(d.contact), "Un processus avec délais et un interlocuteur nommé"],
          [hits === 0, hits ? "Des mentions à risque à retirer" : "Aucune mention discriminatoire détectée"],
          [nonEmpty(d.corrections, "correction").length >= 2, "Au moins deux corrections retenues"],
        ];
      },
    },

    {
      id: "at5", num: "Exercice 5", module: "Module 5 · La mesure",
      title: "Choisir ses indicateurs et ses outils",
      objectif: "Sélectionner les indicateurs et outils de mesure d'impact adaptés à votre stratégie et à vos cibles.",
      consigne: "Environ 15 minutes, seul. Échauffement : repérez les indicateurs de vanité. Puis retenez deux ou trois indicateurs de résultat, chacun avec son miroir, l'outil qui le produit et le test de décision.",
      livrable: "Votre tableau de bord en une page, avec les valeurs de départ connues ou à collecter.",
      caseHint: "Objectifs Valmont : délai de recrutement des techniciens de 75 à 45 jours ; départs avant 12 mois de 4 à 1 par an ; réponse à 100 % des candidats sous 10 jours.",
      fields: [
        { type: "section", title: "Échauffement · vanité ou décision ?", text: "Cochez les indicateurs de vanité : ceux qui montent facilement et ne disent pas si l'on recrute mieux." },
        { type: "multi", id: "vanite", options: INDICATEURS_TRI, cols: true, wallTitle: "Indicateurs jugés « de vanité »" },
        { type: "live", id: "vanitecorr", render: (o) => {
          const v = o.vanite || [];
          if (!v.length) return "";
          const ok = INDICATEURS_TRI.filter((x) => VANITE.includes(x) === v.includes(x)).length;
          return `<p class="notice" style="background:var(--surface-gold);color:var(--ink)"><b>${ok}/8 bien classés.</b> Test : si ce chiffre double ou baisse de moitié, que ferez-vous différemment lundi ? Sans réponse, c'est de la vanité. Les indicateurs d'audience restent utiles comme signaux avancés, reliés à un résultat.</p>`;
        } },
        { type: "html", html: `<p class="hint" style="margin:0 0 12px">Pour calculer vos valeurs de départ étage par étage, utilisez l'outil <a href="/dme/tunnel" target="_blank" rel="noopener"><b>Calculer les indicateurs de mon tunnel</b></a>.</p>` },
        { type: "section", title: "Votre tableau de bord", text: "Deux ou trois indicateurs. Le miroir est l'indicateur qui empêche de tricher avec le premier (ex. délai de recrutement, miroir : départs en période d'essai)." },
        { type: "rows", id: "kpis", min: 2, max: 3, rowLabel: "Indicateur", gridCols: 3, addLabel: "Ajouter un indicateur",
          columns: [{ id: "zone", label: "Zone", type: "select", options: ZONES }, { id: "resultat", label: "Indicateur de résultat" },
            { id: "miroir", label: "Indicateur miroir" }, { id: "outil", label: "Outil ou source", type: "select", options: OUTILS }, { id: "depart", label: "Valeur de départ", placeholder: "ou « à collecter »" },
            { id: "cible", label: "Cible" }, { id: "decision", label: "Si ça bouge, nous…", wide: true }] },
        { type: "live", id: "board", print: true, summaryLabel: "Tableau de bord en une page", render: (o) => boardHtml(o.kpis) },
        { type: "multi", id: "public", label: "À qui le présentez-vous, et avec quels chiffres ?", cols: true, options: ["La direction", "Les managers", "Les ambassadeurs", "Le CSE", "Les recruteurs"], wallTitle: "Parties prenantes mobilisées" },
        { type: "choice", id: "rythme", label: "Rythme de revue", options: ["Mensuel avec l'équipe, trimestriel avec la direction", "Trimestriel", "Semestriel"], cols: true },
      ],
      checks: (d) => {
        const v = d.vanite || [];
        const K = nonEmpty(d.kpis, "resultat");
        return [
          [v.length > 0 && INDICATEURS_TRI.every((x) => VANITE.includes(x) === v.includes(x)), "Échauffement : les quatre indicateurs de vanité repérés"],
          [K.length >= 2, `${K.length} indicateur${K.length > 1 ? "s" : ""} de résultat (deux au moins)`],
          [K.length > 0 && K.every((k) => k.zone && k.outil), "Une zone et un outil pour chaque indicateur"],
          [K.length > 0 && K.every((k) => filled(k.miroir)), "Un indicateur miroir pour chacun"],
          [K.length > 0 && K.every((k) => filled(k.depart) && filled(k.cible)), "Valeur de départ et cible pour chacun"],
          [K.length > 0 && K.every((k) => filled(k.decision)), "Le test de décision passé pour chacun"],
          [new Set(K.map((k) => k.zone)).size >= 2, "Au moins deux zones du tunnel couvertes"],
        ];
      },
    },

    {
      id: "plan90", num: "Plan d'action", module: "Clôture",
      title: "Mes 90 prochains jours",
      objectif: "Transformer la formation en actions datées dans votre organisation.",
      consigne: "Pour chacune des trois phases, une à trois actions concrètes, datées, avec la personne qui vous accompagne. Puis votre premier pas, dès lundi.",
      livrable: "Votre plan d'action sur trois mois, intégré à votre récapitulatif.",
      fields: [
        { type: "group", id: "phases", repeat: 3, itemTitle: (i) => ["1. Enquêter · jours 1 à 30", "2. Formuler · jours 31 à 60", "3. Tester · jours 61 à 90"][i], fields: [
          { type: "rows", id: "actions", min: 1, max: 3, rowLabel: "Action", gridCols: 3, addLabel: "Ajouter une action",
            columns: [{ id: "action", label: "Action", placeholder: "Ex. lire et coder les 50 derniers avis" }, { id: "date", label: "Date", type: "date" }, { id: "avec", label: "Avec qui" }] },
        ] },
        { type: "text", id: "lundi", label: "Mon premier pas, dès lundi", placeholder: "Une action de moins de 30 minutes" },
        { type: "text", id: "sponsor", label: "La personne à qui je présente ce plan dans la semaine" },
        { type: "multi", id: "premiers", label: "Les chantiers que j'ouvre en premier", cols: true, wallTitle: "Chantiers ouverts en premier par le groupe",
          options: ["Répondre à tous les candidats", "Afficher les salaires", "Audit des IA", "Rapport d'étonnement", "Entretiens de départ", "Réécrire les offres", "Programme d'ambassadeurs", "Tableau de bord mensuel", "Convaincre la direction"] },
      ],
      checks: (d) => [
        ...(d.phases || []).map((p, i) => [(p?.actions || []).filter((a) => filled(a.action) && a.date).length >= 1, `Phase ${i + 1} : au moins une action datée`]),
        [filled(d.lundi), "Un premier pas pour lundi"],
        [filled(d.sponsor), "Un sponsor à qui présenter le plan"],
      ],
    },

    {
      id: "test-aval", type: "quiz", quiz: "positionnement", compareWith: "test-amont", correction: true, num: "Clôture", module: "Clôture",
      title: "Test de fin de formation",
      objectif: "Mesurer votre progression par rapport au test de départ et évaluer la formation.",
      consigne: "Repassez le test de positionnement, puis complétez le questionnaire d'évaluation ORSYS.",
      livrable: "Votre score de progression et votre avis sur la formation.",
      intro: "Les mêmes 12 questions qu'au début.",
      message: "Votre récapitulatif d'une page est prêt : téléchargez-le en PDF ou envoyez-le-vous par e-mail. Pensez aussi au questionnaire d'évaluation ORSYS.",
      link: { label: "Questionnaire d'évaluation ORSYS", url: "" },
    },
  ],
};
