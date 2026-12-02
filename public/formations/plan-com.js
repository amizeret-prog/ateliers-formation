// Formation ORSYS ESC · Élaborer et suivre son plan de communication
// Une activité = un objet. Les champs sont rendus par /js/fields.js ; `checks` alimente l'auto-contrôle.
import { esc, composeSentence } from "/js/fields.js";

const filled = (v) => v != null && String(v).trim() !== "";
const n = (v) => Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0;
const euros = (v) => Math.round(v).toLocaleString("fr-FR") + " €";

const DIAG = {
  type: "sentence", id: "diag",
  parts: ["Notre problème de communication, c'est que", { id: "public", placeholder: "tel public" },
    { id: "verbe", options: ["pense que", "ignore que", "croit que", "ne voit pas que"], empty: "pense / ignore…" },
    { id: "ceci", placeholder: "ceci" }, ", alors que", { id: "cela", placeholder: "cela" }, "."],
};
const POSI = {
  type: "sentence", id: "posi", label: "La formule du positionnement",
  parts: ["Pour", { id: "public", placeholder: "public" }, ",", { id: "marque", placeholder: "marque" }, "est", { id: "categorie", placeholder: "catégorie" },
    "qui", { id: "benefice", placeholder: "bénéfice distinctif" }, ", parce que", { id: "preuve", placeholder: "preuve" }, "."],
};
const CRITERES = ["Affinité", "Couverture", "Répétition", "Coût par contact utile", "Crédibilité", "Contrôle du message", "Délai", "Mesurabilité"];
const PESO = ["Paid · payé", "Earned · gagné", "Shared · partagé", "Owned · possédé"];
const ALEAS = ["Crise interne", "Actualité externe", "Budget", "Concurrence", "Réglementation"];
const CHECKLIST = [
  "Valeurs de départ mesurées avant toute action",
  "Un indicateur par objectif, avec une source et un responsable",
  "Tableau de bord d'une page, mis à jour chaque mois",
  "Suivi budgétaire : prévu, engagé, payé, écart, décision",
  "Veille : médias, réseaux, avis, IA, réglementation",
  "Réserve budgétaire, avec des règles de déblocage écrites à l'avance",
  "Dispositif de crise : cellule, porte-parole, messages d'attente",
  "Interne informé en même temps que l'externe, ou avant",
  "Bilan : ce qui a marché, ce qui a échoué, pourquoi",
  "Archives : diagnostic, plan, résultats, pour le cycle suivant",
];
const RACI_ROLES = ["Responsable communication", "Chargé de communication", "Commercial", "Direction", "Prestataire ou agence"];

const diagText = (d) => composeSentence(DIAG, d && d.diag);
const prioritaires = (dos) => (dos.ec4?.prio || []).filter(filled);
const MOYENS = [
  "Paid · Publicité en ligne ciblée", "Paid · Salon ou événement professionnel", "Paid · Partenariat avec un créateur de contenu",
  "Earned · Relations presse", "Earned · Avis clients et bouche-à-oreille", "Earned · Intervention en conférence",
  "Shared · Publications LinkedIn", "Shared · Salariés ambassadeurs", "Shared · Communauté d'utilisateurs",
  "Owned · Site web, page dédiée", "Owned · Newsletter ou emailing", "Owned · Rencontres ou webinaires organisés par nous", "Owned · Supports internes (intranet, réunions d'équipe)",
];
// Montants indicatifs (cas fictif) proposés à l'exercice 6, modifiables par le stagiaire.
const MONTANTS = {
  "Publicité en ligne ciblée": 60000, "Salon ou événement professionnel": 45000, "Partenariat avec un créateur de contenu": 25000,
  "Relations presse": 30000, "Avis clients et bouche-à-oreille": 10000, "Intervention en conférence": 5000,
  "Publications LinkedIn": 8000, "Salariés ambassadeurs": 12000, "Communauté d'utilisateurs": 15000,
  "Site web, page dédiée": 35000, "Newsletter ou emailing": 8000, "Rencontres ou webinaires organisés par nous": 20000, "Supports internes (intranet, réunions d'équipe)": 10000,
};
const OBJECTIONS = ["C'est trop cher.", "La communication, ça ne se mesure pas.", "Faites juste une vidéo."];
const sansFamille = (m) => String(m).replace(/^(Paid|Earned|Shared|Owned) · /, "").replace(/^Autre : /, "");

function mendelow(rows, prio = []) {
  const q = { ff: [], fa: [], af: [], aa: [] };
  for (const r of rows || []) {
    if (!filled(r.public) || !r.pouvoir || !r.interet) continue;
    const k = (r.pouvoir === "Fort" ? "f" : "a") + (r.interet === "Fort" ? "f" : "a");
    q[k].push(r.public + (prio.includes(r.public) ? " ★" : ""));
  }
  const cell = (k, t, s) => `<div class="cell"><b>${t}</b><div class="muted" style="font-size:12px">${s}</div>${q[k].map((x) => `<span>${esc(x)}</span>`).join("")}</div>`;
  return `<div class="matrix"><div class="ylab">Pouvoir →</div>
    ${cell("fa", "Satisfaire", "Pouvoir fort · intérêt faible")}${cell("ff", "Associer étroitement", "Pouvoir fort · intérêt fort")}
    ${cell("aa", "Surveiller", "Pouvoir faible · intérêt faible")}${cell("af", "Informer, écouter", "Pouvoir faible · intérêt fort")}
    <div class="xlab">Intérêt →</div></div><p class="muted" style="margin-top:6px">★ = public prioritaire</p>`;
}

function house(o) {
  const p = (o.piliers || []).slice(0, 3);
  while (p.length < 3) p.push({});
  return `<div class="house"><div class="roof"><b>Message central</b><div style="font-weight:700;margin-top:4px">${esc(o.toit) || "…"}</div></div>
    <div class="pillars">${p.map((x, i) => `<div class="pillar ${filled(x.pilier) ? "" : "empty"}"><b>Pilier ${i + 1}</b><br>${esc(x.pilier) || "…"}<div class="muted" style="font-size:12px;margin-top:4px">Preuve : ${esc(x.preuve) || "à trouver"}</div></div>`).join("")}</div>
    <div class="base">Fondations : chiffres vérifiables, témoignages, visites, garanties écrites</div></div>`;
}

export default {
  id: "plan-com",
  title: "Élaborer et suivre son plan de communication",
  org: "ORSYS Formation · Réf. ESC",

  cas: {
    nom: "Maison Orvalle",
    html: `<p><b>Cas fictif, chiffres illustratifs.</b> Maison Orvalle fabrique depuis 1978 du petit électroménager réparable (cafetières, bouilloires, robots de cuisine) dans son usine des Hauts-de-France. 180 salariés, 42 M€ de chiffre d'affaires, des produits vendus jusqu'ici par 120 distributeurs indépendants en France et en Belgique.</p>
      <p><b>Le projet.</b> En mars 2027, Orvalle lance la gamme <i>Durable</i> : garantie 10 ans, pièces détachées disponibles 15 ans, et ouvre un atelier de réparation qui crée 25 postes. Pour la première fois, la marque vendra aussi en direct sur son site, ce qui inquiète les distributeurs.</p>
      <p><b>Ce que l'on sait.</b> Notoriété assistée : 18 % dans la région, 6 % au niveau national. 18 % de la cible associe la marque à la fiabilité. 48 % des salariés ont entendu parler du projet. Avis clients : 4,4/5 sur 900 avis. Deux retombées dans la presse spécialisée l'an dernier. Site vieillissant, 1 200 abonnés sur LinkedIn, aucun autre réseau animé. Six commerciaux régionaux.</p>
      <p><b>Le contexte.</b> Les jeunes actifs recherchent des produits durables et réparables, mais se méfient des promesses « vertes », désormais plus strictement encadrées. Face à Orvalle : de grandes marques internationales moins chères et une jeune marque en ligne très active sur les réseaux sociaux. Budget de communication envisagé : 410 000 €.</p>`,
  },

  quizzes: {
    positionnement: [
      { q: "Par quelle étape commence la construction d'un plan de communication ?", options: ["Choisir les moyens de communication", "Établir un diagnostic", "Fixer le budget", "Rédiger les messages"], answer: 1, explain: "Le diagnostic (existant, image, concurrence, contexte) précède les objectifs, les publics et le mix." },
      { q: "Dans la méthode SMART, qu'exige le « M » de mesurable ?", options: ["Un budget chiffré", "Un indicateur et une valeur de départ", "Une échéance datée", "Un responsable nommé"], answer: 1, explain: "Sans valeur de départ, impossible de prouver un changement." },
      { q: "« 400 inscriptions à la journée portes ouvertes » relève d'un objectif…", options: ["cognitif (faire savoir)", "affectif (faire aimer)", "conatif (faire agir)", "institutionnel"], answer: 2, explain: "Il s'agit de faire agir : s'inscrire, essayer, acheter, postuler." },
      { q: "Un article obtenu dans la presse sans acheter d'espace appartient à la famille…", options: ["Paid", "Earned", "Shared", "Owned"], answer: 1, explain: "Earned : la parole des autres, crédible mais non contrôlée." },
      { q: "Que faire d'un public au pouvoir fort mais à l'intérêt faible ?", options: ["L'associer étroitement", "Le satisfaire : informer de façon ciblée, éviter les surprises", "Le surveiller seulement", "L'ignorer"], answer: 1, explain: "Matrice pouvoir et intérêt : on le satisfait, sans le solliciter outre mesure." },
      { q: "Quelle méthode de fixation du budget est la plus défendable devant une direction ?", options: ["Un pourcentage du chiffre d'affaires", "L'alignement sur la concurrence", "Le budget résiduel", "Objectif et tâches"], answer: 3, explain: "On chiffre les actions nécessaires pour atteindre les objectifs : c'est plus long, mais argumenté." },
      { q: "Dans une matrice RACI, combien de « A » par action ?", options: ["Aucun, c'est facultatif", "Un seul", "Deux, pour sécuriser", "Autant que de contributeurs"], answer: 1, explain: "Une seule personne approuve et rend des comptes." },
      { q: "Selon les principes de Barcelone, l'équivalent publicitaire (le prix supposé de l'espace obtenu)…", options: ["est la meilleure mesure des relations presse", "ne mesure aucun effet", "est obligatoire dans un bilan", "remplace les sondages"], answer: 1, explain: "On mesure des effets (outcomes), pas des volumes ou des prix d'espace." },
      { q: "Le coût par contact utile corrige le coût pour mille (CPM) en tenant compte…", options: ["de la répétition", "de l'affinité avec la cible", "du délai de mise en œuvre", "du nombre de supports"], answer: 1, explain: "Seules comptent les personnes de la cible effectivement touchées." },
      { q: "Dans une maison de messages, un pilier sans preuve est…", options: ["un message secondaire", "une promesse", "un argument émotionnel", "acceptable s'il est bien formulé"], answer: 1, explain: "Les fondations sont les preuves : chiffres vérifiables, témoignages, garanties." },
      { q: "Dans un SWOT, les opportunités et les menaces décrivent…", options: ["l'environnement externe", "l'organisation elle-même", "le budget disponible", "les objectifs du plan"], answer: 0, explain: "Interne en haut (forces, faiblesses), externe en bas (opportunités, menaces)." },
      { q: "Quel ordre de diffusion est recommandé pour une annonce importante ?", options: ["Grand public, presse, relais, interne", "Presse, grand public, interne, relais", "Interne, relais, presse, grand public", "Tous en même temps"], answer: 2, explain: "L'ordre de diffusion fait partie du message : les salariés ne doivent pas l'apprendre par la presse." },
    ],
  },

  // Récapitulatif d'une page : ce que le stagiaire emporte et relit dans trois mois.
  recap: (dos) => {
    let num = 0;
    const sec = (_, title, body) => (body ? `<section><h2><span>${++num}</span>${title}</h2>${body}</section>` : "");
    const ul = (arr) => { const a = (arr || []).filter(filled); return a.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""; };
    const out = [];
    const next = () => 0;

    const a = dos["test-amont"], b = dos["test-aval"];
    if (a?.done || b?.done) {
      out.push(`<section><div class="kpis">${a?.done ? `<div class="kpi"><b>${a.score}/12</b>Test de début</div>` : ""}${b?.done ? `<div class="kpi"><b>${b.score}/12</b>Test de fin</div>` : ""}${a?.done && b?.done ? `<div class="kpi"><b>${b.score - a.score >= 0 ? "+" : ""}${b.score - a.score}</b>Progression</div>` : ""}</div></section>`);
    }
    const diag = composeSentence(DIAG, dos.ec4?.diag) || diagText(dos.ex2);
    out.push(sec(next(), "Mon diagnostic", diag ? `<p class="quote">${esc(diag)}</p>` : ""));

    const objs = (dos.ec3?.objs || []).filter((o) => o && (filled(o.formulation) || filled(o.indicateur)));
    out.push(sec(next(), "Mes objectifs", ul(objs.map((o) => o.formulation || `${o.public || ""} : ${o.indicateur || ""} de ${o.depart || "?"} à ${o.cible || "?"}${o.echeance ? ", échéance " + o.echeance : ""}`))));

    const posi = composeSentence(POSI, dos.ec4?.posi);
    const toit = dos.ec3?.toit;
    out.push(sec(next(), "Mon positionnement et mon message", (posi ? `<p class="quote">${esc(posi)}</p>` : "") + (filled(toit) ? `<p><b>Message central :</b> ${esc(toit)}</p>` : "")));

    const msgs = (dos.ec4?.messages || []).filter((m) => m && filled(m.retenir));
    out.push(sec(next(), "Mes publics prioritaires", msgs.length
      ? ul(msgs.map((m) => `${m.public || "Public"} : ${m.retenir}${filled(m.preuve) ? " (preuve : " + m.preuve + ")" : ""}`))
      : ul(dos.ec4?.prio)));

    const mix = (dos.ec5?.mix || []).filter((m) => m && ((m.moyens || []).length || filled(m.moyens_autre)));
    out.push(sec(next(), "Mon mix", mix.map((m) => `<p><b>${esc(m.public || "Public")} :</b> ${esc([...(m.moyens || []).map(sansFamille), m.moyens_autre].filter(filled).join(", "))}${filled(m.ordre) ? `<br><span class="muted">${esc(m.ordre)}</span>` : ""}</p>`).join("")));

    const e7 = dos.ec7 || {};
    const act = e7.action || e7.action_autre;
    if (filled(act)) {
      const tot = Object.values(e7.budget || {}).reduce((t, x) => t + n(x?.Montant), 0);
      const items = [`<b>${esc(act)}</b>${e7.date ? " · date clé : " + esc(e7.date) : ""}`];
      if (filled(e7.objectif)) items.push(esc(e7.objectif));
      if (tot) items.push(`Budget : ${euros(tot)}, dont ${euros(n(e7.budget?.Mesure?.Montant))} pour la mesure`);
      if (filled(e7.indicateur)) items.push(`Indicateur : ${esc(e7.indicateur)}${e7.ratio ? " · " + esc(e7.ratio) + (filled(e7.ratioVal) ? " : " + esc(e7.ratioVal) : "") : ""}`);
      out.push(sec(next(), "Mon action phare", `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`));
    }

    const e8 = dos.ex8 || {};
    const suivi = ul(e8.priorites) + (filled(e8.signal) ? `<p><b>Si</b> ${esc(e8.signal)}, <b>alors</b> ${esc(e8.reponse || "…")}${filled(e8.decideur) ? ` (décision : ${esc(e8.decideur)})` : ""}.</p>` : "");
    out.push(sec(next(), "Mon suivi", suivi));

    const p90 = dos.plan90 || {};
    const phases = ["Diagnostiquer", "Construire", "Lancer et mesurer"];
    const p90html = (filled(p90.lundi) ? `<p class="quote">Dès lundi : ${esc(p90.lundi)}</p>` : "") +
      (p90.phases || []).map((ph, i) => {
        const L = (ph?.actions || []).filter((x) => filled(x.action));
        return L.length ? `<p><b>${phases[i]} :</b> ${L.map((x) => esc(x.action) + (x.date ? " (" + esc(x.date) + ")" : "")).join(" · ")}</p>` : "";
      }).join("");
    out.push(sec(next(), "Mes 90 prochains jours", p90html));
    return out.filter(Boolean).join("");
  },

  activities: [
    {
      id: "test-amont", type: "quiz", quiz: "positionnement", num: "Activité 0", module: "Introduction",
      title: "Test de positionnement",
      objectif: "Mesurer vos connaissances de départ sur la construction et le pilotage d'un plan de communication.",
      consigne: "Répondez seul, sans chercher la bonne réponse. Le même test sera repris en fin de formation.",
      livrable: "Votre score de départ, comparé à celui de la clôture.",
      intro: "12 questions, environ 6 minutes.",
      message: "Le même test vous sera proposé en fin de formation : vous verrez alors votre progression et les corrections.",
    },

    {
      id: "ex1", num: "Exercice 1", module: "Module 1 · Les enjeux",
      title: "Les fondamentaux de la communication",
      objectif: "Échanger sur les fondamentaux de la communication, ses évolutions et ses acteurs, à partir de vos pratiques.",
      consigne: "Pour votre organisation : quels types de plans existent, quels acteurs interviennent, quelles évolutions récentes ont changé votre façon de communiquer ?",
      livrable: "Une carte collective des pratiques du groupe, réutilisée tout au long de la formation.",
      caseHint: "Imaginez la situation d'Orvalle avant le projet : un seul plan annuel, peu formalisé, porté par la direction commerciale.",
      fields: [
        { type: "multi", id: "plans", label: "Quels types de plans existent chez vous ?", cols: true, other: true, wallTitle: "Types de plans présents dans le groupe",
          options: ["Stratégique (3 ans)", "Annuel global", "Par public (interne, partenaires…)", "De campagne", "De projet ou de changement", "De crise, préparé à l'avance", "Aucun plan formalisé"] },
        { type: "multi", id: "acteurs", label: "Quels acteurs interviennent dans votre communication ?", cols: true, other: true, wallTitle: "Acteurs cités",
          options: ["Direction générale", "Service communication", "Agences (conseil, RP, digital, événement)", "Médias et journalistes", "Plateformes et réseaux sociaux", "Créateurs de contenu", "Relais internes (managers, ambassadeurs)", "Partenaires et distributeurs", "Régulateurs (DGCCRF, Arcom, ARPP, CNIL)", "Les publics eux-mêmes (avis, communautés)"] },
        { type: "multi", id: "evolutions", label: "Les trois évolutions qui ont le plus changé votre façon de communiquer", max: 3, cols: true, other: true, wallTitle: "Évolutions marquantes",
          options: ["Poids des plateformes et des algorithmes", "IA générative pour produire des contenus", "IA comme source d'information des publics", "Défiance envers les marques et les institutions", "Saturation de l'attention", "Montée de la vidéo courte", "Exigence de preuves (allégations, RSE)", "Travail hybride, salariés à distance", "Durcissement réglementaire (données, influence)"] },
        { type: "textarea", id: "exemple", label: "Un exemple concret", hint: "Une situation où l'une de ces évolutions vous a obligé à faire autrement.", rows: 3 },
      ],
      checks: (d) => [
        [(d.plans || []).length > 0 || filled(d.plans_autre), "Au moins un type de plan identifié"],
        [(d.acteurs || []).length >= 3, "Au moins trois acteurs cités"],
        [(d.evolutions || []).length >= 1, "Au moins une évolution choisie"],
        [filled(d.exemple), "Un exemple concret pour nourrir l'échange"],
      ],
    },

    {
      id: "ex2", num: "Exercice 2", module: "Module 2 · Le diagnostic",
      title: "Guide d'entretien et analyse SWOT",
      objectif: "Construire un guide d'entretien et une analyse SWOT de communication.",
      consigne: "Seul, en quatre étapes. L'entretien est simulé : vous rédigez les questions, puis vous imaginez vous-même les réponses de la personne interrogée. Ces réponses nourrissent votre SWOT et votre phrase de diagnostic.",
      livrable: "Un guide d'entretien prêt à l'emploi, un entretien simulé, un SWOT et une phrase de diagnostic.",
      caseHint: "Interrogez par exemple les distributeurs indépendants, inquiets de la vente en ligne, ou les jeunes actifs de la région.",
      fields: [
        { type: "html", html: `<div class="card gold" style="margin:0"><div class="overline">À lire avant de commencer</div><p><b>Un entretien simulé.</b> Vous n'interrogez personne pour de vrai : vous jouez les deux rôles. D'abord l'enquêteur, qui prépare les questions. Ensuite la personne interrogée, qui y répond.</p><p style="margin:0"><b>Les réponses sont fictives et c'est vous qui les rédigez.</b> Sur le cas Maison Orvalle, entreprise inventée, imaginez des réponses plausibles à partir des éléments du cas. Sur votre propre organisation, imaginez ce que ce public vous répondrait vraiment, d'après ce que vous savez de lui.</p></div>` },
        { type: "section", title: "Étape 1 sur 4 · Qui allez-vous interroger ?", text: "Le diagnostic part de ce que pensent vos publics, pas de ce que vous pensez d'eux. Choisissez le public dont l'avis compte le plus pour votre plan : c'est la personne dont vous imaginerez les réponses." },
        { type: "choice", id: "public", label: "Le public interrogé", cols: true, other: true, wallTitle: "Publics interrogés",
          options: ["Vos clients", "Vos prospects", "Vos salariés", "Vos partenaires ou distributeurs", "Des journalistes de votre secteur"] },

        { type: "section", title: "Étape 2 sur 4 · Votre guide d'entretien, puis l'entretien simulé", text: "Voici un guide type de huit questions, construit en entonnoir : on cadre, on ouvre large, on resserre, on projette, on conclut." },
        { type: "html", html: `<ol style="margin:0 0 10px;padding-left:20px"><li><b>Adaptez chaque question</b> à votre public : reformulez, remplacez, ajoutez-en deux au plus.</li><li><b>Changez de rôle.</b> Mettez-vous à la place de la personne interrogée et rédigez sa réponse en une ou deux phrases, dans le champ « Réponse imaginée ». Cette réponse est fictive : c'est vous qui l'inventez, de façon réaliste, avec ses hésitations, ses critiques et ses malentendus.</li></ol><p class="muted" style="margin:0">Exemple, un distributeur d'Orvalle. Question : « Racontez-moi votre dernier contact avec nous. » Réponse imaginée : « Le commercial est passé en septembre, très sympathique, mais il ne m'a rien dit de la vente en ligne. Je l'ai appris par un client, et ça ne m'a pas plu. »</p>` },
        { type: "rows", id: "guide", min: 6, max: 10, rowLabel: "Question", gridCols: 1, gridTemplate: "minmax(150px, 1fr) 2.5fr 2.5fr", addLabel: "Ajouter une question",
          default: () => [
            { etape: "Cadrer", question: "Cet échange de vingt minutes nous aide à améliorer notre communication. Vos réponses restent anonymes. Êtes-vous d'accord pour commencer ?" },
            { etape: "Ouvrir large", question: "Racontez-moi votre dernier contact avec nous." },
            { etape: "Ouvrir large", question: "Quand vous pensez à nous, quels sont les trois premiers mots qui vous viennent ?" },
            { etape: "Resserrer", question: "Qu'est-ce qui nous distingue, selon vous, des autres acteurs que vous connaissez ?" },
            { etape: "Resserrer", question: "Qu'avez-vous retenu de ce que nous avons communiqué cette année ?" },
            { etape: "Resserrer", question: "Par quels canaux entendez-vous parler de nous ? Lesquels lisez-vous vraiment ?" },
            { etape: "Projeter", question: "Si notre organisation était une personne, comment la décririez-vous ?" },
            { etape: "Conclure", question: "Qu'aurais-je dû vous demander ?" },
          ],
          columns: [{ id: "etape", label: "Étape de l'entonnoir", type: "select", options: ["Cadrer", "Ouvrir large", "Resserrer", "Projeter", "Conclure"] },
            { id: "question", label: "Question", type: "textarea", rows: 3 },
            { id: "reponse", label: "Réponse imaginée de la personne interrogée", type: "textarea", rows: 3, placeholder: "Ce qu'elle vous répondrait, en une ou deux phrases" }] },

        { type: "section", title: "Étape 3 sur 4 · Votre SWOT", text: "Relisez les réponses que vous avez imaginées : elles sont votre matière première. Classez ce qu'elles révèlent. En haut, l'interne : ce qui dépend de vous. En bas, l'externe : ce qui vient de l'environnement. Trois éléments par case, du plus important au moins important." },
        { type: "swot", id: "swot", summaryLabel: "SWOT" },

        { type: "section", title: "Étape 4 sur 4 · Votre phrase de diagnostic", text: "Elle résume tout ce qui précède : un public, ce qu'il pense ou ignore, et l'écart avec la réalité." },
        { type: "html", html: `<p class="muted">Exemple : « Notre problème de communication, c'est que les jeunes actifs de la région <b>ignorent que</b> l'entreprise conçoit localement des produits réparables, <b>alors que</b> c'est précisément ce qu'ils recherchent. »</p>` },
        { ...DIAG, summaryLabel: "Phrase de diagnostic" },
      ],
      checks: (d) => {
        const G = (d.guide || []).filter((r) => filled(r.question));
        const steps = new Set(G.map((r) => r.etape));
        const sw = d.swot || {};
        const full = ["s", "w", "o", "t"].filter((k) => (sw[k] || []).filter(filled).length >= 3).length;
        const g = d.diag || {};
        return [
          [filled(d.public) || filled(d.public_autre), "Étape 1 : un public choisi"],
          [G.length >= 8 && G.length <= 10, `Étape 2 : ${G.length} question${G.length > 1 ? "s" : ""} (8 à 10 attendues)`],
          [["Ouvrir large", "Resserrer", "Conclure"].every((e) => steps.has(e)), "Étape 2 : le guide ouvre large, resserre et conclut"],
          [G.length > 0 && G.every((r) => filled(r.reponse)), `Étape 2 : ${G.filter((r) => filled(r.reponse)).length}/${G.length} réponses imaginées rédigées`],
          [full === 4, `Étape 3 : ${full}/4 cases complètes à trois éléments`],
          [filled(g.public) && filled(g.ceci) && filled(g.cela), "Étape 4 : la phrase nomme un public, une perception et un écart"],
        ];
      },
    },

    {
      id: "ec3", num: "Étude de cas 3", module: "Module 3 · Les objectifs",
      title: "Objectifs et messages associés",
      objectif: "Définir des objectifs de communication et les messages associés.",
      consigne: "Deux objectifs SMART pour deux publics différents, puis une maison de messages : message central, trois piliers, une preuve par pilier.",
      livrable: "Deux objectifs SMART et une maison de messages.",
      caseHint: "Données de départ utiles : 18 % associent la marque à la fiabilité, 48 % des salariés connaissent le projet.",
      fields: [
        { type: "recall", title: "Votre diagnostic (exercice 2)", render: (dos) => {
          const t = diagText(dos.ex2);
          const f = (dos.ex2?.swot?.s || []).filter(filled);
          return (t ? `<p><b>${esc(t)}</b></p>` : "") + (f.length ? `<div class="k">Vos forces, sources de preuves</div><ul>${f.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
        } },
        { type: "group", id: "objs", repeat: 2, itemTitle: "Objectif", fields: [
          { type: "text", id: "public", label: "Public visé" },
          { type: "choice", id: "niveau", label: "Niveau", options: ["Cognitif · faire savoir", "Affectif · faire aimer", "Conatif · faire agir"], noTally: true },
          { type: "text", id: "indicateur", label: "Indicateur", placeholder: "Ex. part de la cible qui associe la marque à la fiabilité" },
          { type: "text", id: "depart", label: "Valeur de départ", placeholder: "Ex. 18 %" },
          { type: "text", id: "cible", label: "Valeur cible", placeholder: "Ex. 35 %" },
          { type: "date", id: "echeance", label: "Échéance" },
          { type: "textarea", id: "formulation", label: "Formulation complète", rows: 2, placeholder: "Faire passer de 18 % à 35 %, d'ici fin 2027, la part des…" },
          { type: "multi", id: "smart", label: "Grille SMART : cochez ce qui est vrai", options: ["Spécifique : un public, un effet", "Mesurable : un indicateur et une valeur de départ", "Atteignable avec les moyens réels", "Réaliste au regard des enjeux", "Temporel : une échéance datée"] },
        ] },
        { type: "section", title: "La maison de messages", text: "Un pilier sans preuve est une promesse." },
        { type: "text", id: "toit", label: "Le toit · message central", hint: "Une phrase que chaque porte-parole peut redire avec ses mots." },
        { type: "rows", id: "piliers", min: 3, max: 3, rowLabel: "Pilier", gridCols: 2, columns: [{ id: "pilier", label: "Argument" }, { id: "preuve", label: "Preuve" }] },
        { type: "live", id: "maison", print: true, summaryLabel: "Maison de messages", render: (o) => house(o) },
      ],
      checks: (d) => {
        const o = d.objs || [];
        const res = o.map((x, i) => [x && filled(x.public) && filled(x.indicateur) && filled(x.depart) && filled(x.echeance), `Objectif ${i + 1} : public, indicateur, valeur de départ et échéance`]);
        const pubs = o.map((x) => (x?.public || "").trim().toLowerCase()).filter(Boolean);
        res.push([pubs.length === 2 && pubs[0] !== pubs[1], "Deux publics différents"]);
        res.push([filled(d.toit), "Un message central"]);
        const p = (d.piliers || []).filter((x) => filled(x.pilier));
        res.push([p.length === 3 && p.every((x) => filled(x.preuve)), "Trois piliers, chacun avec sa preuve"]);
        return res;
      },
    },

    {
      id: "ec4", num: "Étude de cas 4", module: "Module 4 · Les publics",
      title: "Du diagnostic à la stratégie",
      objectif: "À partir d'un contexte donné, réaliser un diagnostic de communication et formuler une stratégie.",
      consigne: "Seul, en trois temps : vérifiez votre phrase de diagnostic, placez vos publics sur la matrice pouvoir et intérêt pour choisir les deux prioritaires, puis rédigez votre positionnement et ce que chacun doit retenir.",
      livrable: "Une stratégie d'une page : diagnostic, publics prioritaires, positionnement, messages.",
      alwaysCase: true,
      caseHint: "Si vous travaillez sur votre organisation, gardez ce cas sous la main pour vous entraîner, ou fermez-le.",
      fields: [
        { type: "section", title: "1. Le diagnostic", text: "Repris de l'exercice 2. Ajustez-le seulement si besoin." },
        { ...DIAG, default: (dos) => dos.ex2?.diag, summaryLabel: "Diagnostic" },

        { type: "section", title: "2. Les publics", text: "Quatre publics, dont au moins un public interne. Pour chacun, deux clics : son pouvoir sur votre projet, son intérêt pour lui. La matrice se dessine toute seule." },
        { type: "rows", id: "publics", min: 4, max: 6, rowLabel: "Public", gridCols: 3, addLabel: "Ajouter un public",
          columns: [{ id: "public", label: "Public" }, { id: "pouvoir", label: "Pouvoir", type: "select", options: ["Fort", "Faible"] }, { id: "interet", label: "Intérêt", type: "select", options: ["Fort", "Faible"] }] },
        { type: "live", id: "matrice", print: true, summaryLabel: "Matrice pouvoir et intérêt", render: (o) => mendelow(o.publics, o.prio || []) },
        { type: "pick", id: "prio", label: "Vos deux publics prioritaires", hint: "Ceux sans qui votre objectif échoue. Ils seront repris dans l'étude de cas 5.", max: 2, dynamic: true, wallTitle: "Publics jugés prioritaires",
          options: (dos, o) => [...new Set((o.publics || []).map((r) => (r.public || "").trim()).filter(Boolean))], emptyText: "Nommez d'abord vos publics ci-dessus." },

        { type: "section", title: "3. Positionnement et messages" },
        { ...POSI, summaryLabel: "Positionnement" },
        { type: "group", id: "messages", repeat: 2, dynamic: true, itemTitle: (i, dos) => `Ce que doit retenir ${(dos.ec4?.prio || [])[i] || "le public prioritaire " + (i + 1)}`, fields: [
          { type: "text", id: "public", label: "Public", default: (dos, o, ctx) => (dos.ec4?.prio || [])[ctx.groupIndex] },
          { type: "text", id: "retenir", label: "Le message, en une phrase" },
          { type: "text", id: "preuve", label: "La preuve qui le rend crédible" },
        ] },
      ],
      checks: (d) => {
        const g = d.diag || {};
        const pubs = (d.publics || []).filter((r) => filled(r.public));
        const po = d.posi || {};
        const m = (d.messages || []).filter((x) => x && filled(x.retenir));
        return [
          [filled(g.public) && filled(g.ceci) && filled(g.cela), "Diagnostic complet"],
          [pubs.length >= 4 && pubs.every((r) => r.pouvoir && r.interet), "Quatre publics placés sur la matrice"],
          [(d.prio || []).length === 2, "Deux publics prioritaires choisis"],
          [["public", "marque", "categorie", "benefice", "preuve"].every((k) => filled(po[k])), "Positionnement complet, preuve comprise"],
          [m.length === 2 && m.every((x) => filled(x.preuve)), "Un message et une preuve pour chaque public prioritaire"],
        ];
      },
    },

    {
      id: "ec5", num: "Étude de cas 5", module: "Module 5 · Le mix",
      title: "Critères et stratégie de mix",
      objectif: "Choisir les critères et mettre en place la stratégie de mix-communication.",
      consigne: "Choisissez vos trois critères décisifs, puis, pour chacun de vos deux publics prioritaires, retenez trois moyens et dites dans quel ordre vous les déployez.",
      livrable: "Un mix argumenté par public, avec l'ordre de diffusion et les synergies prévues.",
      fields: [
        { type: "pick", id: "criteres", label: "Vos trois critères décisifs", hint: "Ceux qui pèsent le plus dans vos choix. Les autres comptent, moins.", max: 3, options: CRITERES, cols: true, wallTitle: "Critères jugés décisifs" },
        { type: "group", id: "mix", repeat: 2, itemTitle: (i, dos) => {
          const p = prioritaires(dos)[i];
          return `Public prioritaire ${i + 1}${p ? " · " + p : ""}`;
        }, fields: [
          { type: "text", id: "public", label: "Public", default: (dos, o, ctx) => prioritaires(dos)[ctx.groupIndex] },
          { type: "multi", id: "moyens", label: "Vos trois moyens", hint: "Combinez au moins deux familles : payé, gagné, partagé, possédé.", max: 3, cols: true, other: true, options: MOYENS },
          { type: "textarea", id: "ordre", label: "Dans quel ordre, et pourquoi ?", rows: 2, placeholder: "Ex. d'abord les réunions d'équipe, pour que les salariés l'apprennent avant la presse, puis…" },
        ] },
        { type: "textarea", id: "synergies", label: "Une synergie entre vos moyens", rows: 2, placeholder: "Ex. l'article de presse obtenu est relayé par les salariés et repris sur le site" },
      ],
      checks: (d) => {
        const res = [[(d.criteres || []).length === 3, "Trois critères décisifs choisis"]];
        (d.mix || []).forEach((m, i) => {
          const M = [...(m?.moyens || []), ...(filled(m?.moyens_autre) ? ["Autre"] : [])];
          const fam = new Set((m?.moyens || []).map((x) => x.split(" · ")[0]));
          res.push([filled(m?.public), `Public ${i + 1} nommé`]);
          res.push([M.length === 3, `Public ${i + 1} : ${M.length}/3 moyens`]);
          res.push([fam.size >= 2 || (fam.size === 1 && filled(m?.moyens_autre)), `Public ${i + 1} : au moins deux familles combinées`]);
          res.push([filled(m?.ordre), `Public ${i + 1} : ordre de diffusion justifié`]);
        });
        res.push([filled(d.synergies), "Une synergie prévue"]);
        return res;
      },
    },

    {
      id: "ex6", num: "Exercice 6", module: "Module 6 · La présentation",
      title: "Arbitrer et négocier",
      objectif: "Arbitrer entre les outils de communication et identifier les arguments clés pour négocier le budget.",
      consigne: "Le budget de votre plan est réduit de 30 %. Décidez du sort de chaque action, puis rédigez votre argument principal et votre réponse à une objection de la direction financière.",
      livrable: "Un arbitrage chiffré, un argument et une réponse à une objection.",
      caseHint: "Les montants proposés sont fictifs et indicatifs : gardez-les ou ajustez-les.",
      fields: [
        { type: "section", title: "1. L'arbitrage", text: "Vos actions sont reprises de l'étude de cas 5, avec un montant indicatif déjà rempli. Une seule décision par ligne : le calcul se fait tout seul." },
        { type: "rows", id: "lignes", min: 3, max: 10, rowLabel: "Action", gridCols: 3, addLabel: "Ajouter une action",
          default: (dos) => {
            const seen = new Set();
            return (dos.ec5?.mix || []).flatMap((m) => [...(m?.moyens || []), ...(filled(m?.moyens_autre) ? [m.moyens_autre] : [])].map(sansFamille))
              .filter((x) => filled(x) && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()))
              .map((x) => ({ action: x, montant: MONTANTS[x] ? String(MONTANTS[x]) : "" }));
          },
          columns: [{ id: "action", label: "Action" }, { id: "montant", label: "Budget (€)", type: "number", min: 0 }, { id: "decision", label: "Décision", type: "select", options: ["Garder", "Réduire de moitié", "Reporter", "Supprimer"] }] },
        { type: "live", id: "bilan", print: true, summaryLabel: "Arbitrage", render: (o) => {
          const L = (o.lignes || []).filter((r) => filled(r.action));
          const total = L.reduce((s, r) => s + n(r.montant), 0);
          const kept = L.reduce((s, r) => s + (r.decision === "Garder" ? n(r.montant) : r.decision === "Réduire de moitié" ? n(r.montant) / 2 : 0), 0);
          const rep = L.filter((r) => r.decision === "Reporter").reduce((s, r) => s + n(r.montant), 0);
          const target = total * 0.7, done = L.length > 0 && L.every((r) => r.decision), ok = total > 0 && kept <= target + 0.5;
          const label = !total || !done ? "Gardé (décisions en cours)" : ok ? "Gardé : dans le plafond" : "Gardé : au-dessus du plafond";
          return `<div class="stat" style="margin-bottom:22px"><div class="s light"><b>${euros(total)}</b>Budget initial</div><div class="s light"><b>${euros(target)}</b>Plafond après −30 %</div>
            <div class="s" style="${done && total && !ok ? "background:#7A2E22" : ""}"><b>${euros(kept)}</b>${label}</div><div class="s light"><b>${euros(rep)}</b>Reporté</div></div>`;
        } },
        { type: "section", title: "2. Votre argument principal", text: "Une ou deux phrases pour défendre votre arbitrage devant la direction." },
        { type: "textarea", id: "argument", label: "Votre argument", rows: 2 },
        { type: "choice", id: "appui", label: "Sur quoi repose-t-il ?", options: ["Un objectif du plan", "Un risque, le coût de l'inaction", "Une préférence pour un outil"], wallTitle: "Appui des arguments" },
        { type: "section", title: "3. Face à la direction financière", text: "Choisissez une objection et répondez-y en une ou deux phrases, en vous appuyant sur votre plan : objectifs, risques, chiffres." },
        { type: "choice", id: "objection", label: "L'objection", options: OBJECTIONS, wallTitle: "Objections choisies" },
        { type: "textarea", id: "reponse", label: "Votre réponse", rows: 2 },
      ],
      checks: (d) => {
        const L = (d.lignes || []).filter((r) => filled(r.action));
        const total = L.reduce((s, r) => s + n(r.montant), 0);
        const kept = L.reduce((s, r) => s + (r.decision === "Garder" ? n(r.montant) : r.decision === "Réduire de moitié" ? n(r.montant) / 2 : 0), 0);
        return [
          [L.length > 0 && L.every((r) => n(r.montant) > 0 && r.decision), "Un montant et une décision pour chaque action"],
          [total > 0 && L.every((r) => r.decision) && kept <= total * 0.7 + 0.5, "Le budget gardé respecte la coupe de 30 %"],
          [filled(d.argument) && d.appui && d.appui !== "Une préférence pour un outil", "L'argument repose sur un objectif ou un risque, pas sur une préférence d'outil"],
          [d.objection && filled(d.reponse), "Une réponse à une objection"],
        ];
      },
    },

    {
      id: "ec7", num: "Étude de cas 7", module: "Module 7 · La planification",
      title: "Indicateurs, calendrier et ressources",
      objectif: "Construire des indicateurs de performance et un calendrier d'actions, chiffrer les ressources.",
      consigne: "Prenez l'action la plus importante de votre plan et rendez-la opérationnelle : date clé, trois jalons, qui fait quoi, budget par poste, indicateur et ratio.",
      livrable: "Une fiche action complète, chiffrée et datée, modèle pour toutes les autres.",
      caseHint: "Date clé du lancement : mars 2027.",
      fields: [
        { type: "section", title: "1. L'action", text: "Une seule action, la plus importante. Les autres suivront le même modèle." },
        { type: "choice", id: "action", label: "L'action choisie", dynamic: true, other: true, wallTitle: "Actions choisies",
          hint: "Parmi celles que vous avez gardées à l'exercice 6.",
          options: (dos) => (dos.ex6?.lignes || []).filter((r) => filled(r.action) && (r.decision === "Garder" || r.decision === "Réduire de moitié")).map((r) => r.action),
          emptyText: "Aucune action gardée à l'exercice 6 : précisez-la ci-dessous." },
        { type: "text", id: "objectif", label: "Objectif et public visé", placeholder: "Ex. informer les 120 distributeurs avant l'annonce publique" },
        { type: "date", id: "date", label: "Date clé" },

        { type: "section", title: "2. Le rétroplanning", text: "Trois jalons, de la date clé vers aujourd'hui. Les tâches sont proposées : datez-les et nommez un propriétaire. Gardez 20 % de marge sur les tâches critiques." },
        { type: "rows", id: "jalons", min: 3, max: 5, rowLabel: "Jalon", gridCols: 3, addLabel: "Ajouter un jalon",
          default: () => [{ tache: "Validation du message et du budget par la direction" }, { tache: "Production des supports" }, { tache: "Répétition et dernière vérification" }],
          columns: [{ id: "tache", label: "Tâche ou validation" }, { id: "date", label: "Date", type: "date" }, { id: "proprio", label: "Propriétaire" }] },

        { type: "section", title: "3. Qui fait quoi, et combien" },
        { type: "grid", id: "raci", label: "Matrice RACI", hint: "R réalise · A approuve et rend des comptes, un seul · C est consulté · I est informé.", corner: "Acteur", rows: RACI_ROLES, cols: ["Rôle"], cell: { type: "select", options: ["R", "A", "C", "I"], empty: "·" } },
        { type: "live", id: "rappel", render: (o, dos) => {
          const l = (dos.ex6?.lignes || []).find((r) => r.action === o.action);
          if (!l || !n(l.montant)) return "";
          const m = n(l.montant) * (l.decision === "Réduire de moitié" ? 0.5 : 1);
          return `<p class="muted" style="margin:0 0 6px">Budget gardé pour cette action à l'exercice 6 : <b>${euros(m)}</b>. Répartissez-le entre les quatre postes.</p>`;
        } },
        { type: "grid", id: "budget", label: "Budget par poste (€)", corner: "Poste", rows: ["Conception", "Production", "Diffusion", "Mesure"], cols: ["Montant"], cell: { type: "number", min: 0 } },
        { type: "live", id: "total", print: true, summaryLabel: "Budget de l'action", render: (o) => {
          const tot = Object.values(o.budget || {}).reduce((t, x) => t + n(x?.Montant), 0);
          const mes = n(o.budget?.Mesure?.Montant);
          return `<div class="stat" style="margin-bottom:18px"><div class="s"><b>${euros(tot)}</b>Budget de l'action</div><div class="s light"><b>${tot ? Math.round((mes / tot) * 100) : 0} %</b>Part consacrée à la mesure</div></div>`;
        } },

        { type: "section", title: "4. Comment saurez-vous que ça a marché ?" },
        { type: "text", id: "indicateur", label: "Indicateur de performance", placeholder: "Ex. part des distributeurs informés avant l'annonce publique" },
        { type: "choice", id: "ratio", label: "Ratio coût et efficacité", cols: true, options: ["Coût pour mille (CPM)", "Coût par contact utile", "Coût par participant", "Coût par contact qualifié", "Coût par retombée pertinente"] },
        { type: "text", id: "ratioVal", label: "Valeur visée", placeholder: "Ex. 95 € par participant" },
      ],
      checks: (d) => {
        const roles = Object.values(d.raci || {}).map((x) => x?.["Rôle"]);
        const nA = roles.filter((r) => r === "A").length;
        const J = (d.jalons || []).filter((j) => filled(j.tache));
        return [
          [(filled(d.action) || filled(d.action_autre)) && filled(d.date), "Une action et une date clé"],
          [J.length >= 3 && J.every((j) => j.date && filled(j.proprio)), "Trois jalons datés, chacun avec un propriétaire"],
          [nA === 1 && roles.includes("R"), `Un seul A${nA > 1 ? ` (${nA} actuellement)` : ""} et au moins un R`],
          [n(d.budget?.Mesure?.Montant) > 0, "Un poste de mesure au budget"],
          [filled(d.indicateur) && d.ratio, "Un indicateur et un ratio"],
        ];
      },
    },

    {
      id: "ex8", num: "Exercice 8", module: "Module 8 · Le suivi",
      title: "Ma check-list de suivi",
      objectif: "S'approprier la check-list des actions de suivi et l'adapter à votre plan.",
      consigne: "Cochez ce qui existe déjà, choisissez les trois actions de suivi prioritaires et préparez un scénario de repli pour l'action la plus critique.",
      livrable: "Votre check-list personnalisée et un scénario d'aléa prêt à l'emploi.",
      fields: [
        { type: "checklist", id: "existe", label: "Ce qui existe déjà chez vous", items: CHECKLIST, wallTitle: "Déjà en place dans le groupe" },
        { type: "pick", id: "priorites", label: "Vos trois actions de suivi prioritaires", hint: "Parmi ce qui n'existe pas encore.", max: 3, dynamic: true, wallTitle: "Priorités choisies par le groupe",
          options: (dos, o) => CHECKLIST.filter((x) => !(o.existe || []).includes(x)), emptyText: "Tout est déjà en place : bravo." },
        { type: "live", id: "liste", print: true, summaryLabel: "Check-list complète", render: (o) => `<table class="gridtable"><tr><th>Action de suivi</th><th>Statut</th></tr>${CHECKLIST.map((x) => {
          const st = (o.existe || []).includes(x) ? "✓ En place" : (o.priorites || []).includes(x) ? "★ Prioritaire" : "À prévoir";
          return `<tr><td>${esc(x)}</td><td><b>${st}</b></td></tr>`; }).join("")}</table>` },
        { type: "section", title: "Scénario de repli", text: "Pour l'action la plus critique de votre plan." },
        { type: "text", id: "action", label: "Action la plus critique", default: (dos) => dos.ec7?.action || dos.ec7?.action_autre },
        { type: "choice", id: "alea", label: "Famille d'aléa", options: ALEAS, cols: true },
        { type: "text", id: "signal", label: "Signal déclencheur", placeholder: "Ex. coupe budgétaire annoncée en comité de direction" },
        { type: "textarea", id: "reponse", label: "Réponse prévue", rows: 3 },
        { type: "text", id: "decideur", label: "Qui décide ?" },
        { type: "textarea", id: "attente", label: "Message d'attente", rows: 2, placeholder: "Ce que l'on dit tant que l'on ne sait pas tout" },
      ],
      checks: (d) => [
        [(d.priorites || []).length === 3 || CHECKLIST.length - (d.existe || []).length < 3, "Trois priorités choisies"],
        [filled(d.action) && d.alea, "Une action critique et une famille d'aléa"],
        [filled(d.signal) && filled(d.reponse), "Un signal déclencheur et une réponse"],
        [filled(d.decideur), "Un décideur nommé"],
        [filled(d.attente), "Un message d'attente prêt"],
      ],
    },

    {
      id: "plan90", num: "Plan d'action", module: "Clôture",
      title: "Mes 90 prochains jours",
      objectif: "Transformer la formation en actions datées dans votre organisation.",
      consigne: "Pour chacune des trois phases, deux à quatre actions concrètes, datées, avec la personne qui vous accompagne.",
      livrable: "Votre plan d'action sur trois mois, intégré à votre dossier.",
      fields: [
        { type: "group", id: "phases", repeat: 3, itemTitle: (i) => ["1. Diagnostiquer · semaines 1 à 4", "2. Construire · semaines 5 à 8", "3. Lancer et mesurer · semaines 9 à 13"][i], fields: [
          { type: "rows", id: "actions", min: 2, max: 4, rowLabel: "Action", gridCols: 3, addLabel: "Ajouter une action",
            columns: [{ id: "action", label: "Action", placeholder: "Ex. cinq entretiens avec des distributeurs" }, { id: "date", label: "Date", type: "date" }, { id: "avec", label: "Avec qui" }] },
        ] },
        { type: "text", id: "lundi", label: "Mon premier pas, dès lundi" },
        { type: "text", id: "allie", label: "La personne que j'embarque en premier" },
      ],
      checks: (d) => [
        ...(d.phases || []).map((p, i) => [(p?.actions || []).filter((a) => filled(a.action) && a.date).length >= 2, `Phase ${i + 1} : au moins deux actions datées`]),
        [filled(d.lundi), "Un premier pas pour lundi"],
      ],
    },

    {
      id: "test-aval", type: "quiz", quiz: "positionnement", compareWith: "test-amont", correction: true, num: "Clôture", module: "Clôture",
      title: "Test de fin de formation",
      objectif: "Mesurer votre progression et évaluer la formation.",
      consigne: "Reprenez le test du début, puis complétez le questionnaire d'évaluation ORSYS.",
      livrable: "Votre progression entre le début et la fin, et votre avis sur la formation.",
      intro: "Les mêmes 12 questions qu'au début.",
      message: "Votre récapitulatif d'une page est prêt : téléchargez-le en PDF ou envoyez-le-vous par e-mail. Pensez aussi au questionnaire d'évaluation ORSYS.",
      link: { label: "Questionnaire d'évaluation ORSYS", url: "" },
    },
  ],
};
