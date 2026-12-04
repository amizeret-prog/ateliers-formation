// Outil « Ma stratégie de marque employeur » : modèle, étapes et contrôles de cohérence.
import { esc } from "/js/fields.js";
import { filled, num, euros, ganttHtml, periode, moisLabel, dateFr } from "/js/plan/steps.js";
import { fenetreHtml, matriceCibles, promesseText } from "/formations/dme.js";

export { filled, num, euros, ganttHtml, periode, moisLabel, dateFr, fenetreHtml, matriceCibles, promesseText };

export const SCENARIOS = ["Révéler", "Réaligner", "Repositionner"];
export const FAMILLES = ["Rémunération et avantages", "Opportunités", "Organisation", "Travail", "Personnes"];
export const LEVIERS = ["Offres d'emploi", "Site carrière", "Processus de recrutement", "Expérience candidat", "Intégration", "Management de proximité", "Ambassadeurs salariés", "Réseaux sociaux", "Avis en ligne", "Écoles et partenaires", "Événements et salons", "Rémunération et avantages", "Formation et mobilité"];
export const ZONES = ["Attirer", "Convertir", "Intégrer", "Fidéliser"];
export const OUTILS = ["Logiciel de recrutement (ATS)", "Statistiques du site carrière", "Statistiques des réseaux", "Enquête en ligne", "Plateformes d'avis", "SIRH et paie", "Audit des IA"];
export const FREQ = ["Hebdomadaire", "Mensuelle", "Trimestrielle", "Semestrielle"];
export const PROMESSE = {
  type: "sentence", id: "promesse", label: "La promesse employeur",
  hint: "Chez [entreprise], vous [bénéfice] grâce à [preuve]. En échange, nous attendons [exigence].",
  parts: ["Chez", { id: "entreprise", placeholder: "entreprise" }, ", vous", { id: "benefice", placeholder: "bénéfice principal" },
    "grâce à", { id: "preuve", placeholder: "preuve distinctive" }, ". En échange, nous attendons", { id: "exigence", placeholder: "exigence assumée" }, "."],
};
export const CRASH = ["Vraie", "Désirable", "Distinctive", "Durable", "Tenable"];

export const cibleNames = (st) => [...new Set((st.cibles || []).map((p) => (p.cible || "").trim()).filter(Boolean))];
export const prioritaires = (st) => (st.cibles || []).filter((p) => filled(p.cible) && p.priorite === "Prioritaire").map((p) => p.cible.trim());
export const budget = (st) => (st.actions || []).filter((a) => filled(a.action)).reduce((s, a) => s + num(a.cout), 0);

// [ok, message, étape]
export function coherence(st) {
  const res = [];
  const fen = ["vitrine", "atout", "angle"].filter((k) => filled(st[k])).length;
  res.push([fen === 3, "Vitrine, atout caché et angle mort renseignés", 1]);
  res.push([(st.sources || []).filter((s) => filled(s.source)).length >= 2, "Au moins deux sources d'écoute planifiées", 1]);
  res.push([filled(st.scenario), "Un scénario stratégique choisi", 1]);
  const C = (st.cibles || []).filter((c) => filled(c.cible));
  const prio = prioritaires(st);
  res.push([C.some((c) => c.type === "Interne") && C.some((c) => c.type === "Externe"), "Des cibles internes et externes", 2]);
  res.push([prio.length >= 1 && prio.length <= 3, `Une à trois cibles prioritaires (${prio.length} actuellement)`, 2]);
  const pr = st.promesse || {};
  res.push([["entreprise", "benefice", "preuve", "exigence"].every((k) => filled(pr[k])), "Une promesse complète, exigence comprise", 3]);
  const P = (st.piliers || []).filter((p) => filled(p.pilier));
  res.push([P.length >= 3 && P.every((p) => filled(p.preuve)), "Trois piliers au moins, chacun avec sa preuve", 3]);
  res.push([(st.crash || []).length === 5, `Crash-test passé (${(st.crash || []).length}/5)`, 3]);
  if (st.scenario === "Réaligner") res.push([P.some((p) => p.statut === "Chantier à mener"), "Réalignement : les chantiers à mener avant de communiquer sont identifiés", 3]);
  const A = (st.actions || []).filter((a) => filled(a.action));
  res.push([A.length >= 3, `Au moins trois actions (${A.length} actuellement)`, 4]);
  res.push([A.every((a) => a.cible && a.levier), "Chaque action vise une cible et active un levier", 4]);
  prio.forEach((p) => res.push([A.some((a) => a.cible === p), `Au moins une action pour « ${p} »`, 4]));
  res.push([A.some((a) => ["Processus de recrutement", "Expérience candidat", "Intégration", "Management de proximité"].includes(a.levier)), "Au moins une action sur l'expérience vécue, pas seulement sur la communication", 4]);
  res.push([A.every((a) => a.debut && filled(a.responsable)), "Chaque action est datée et a un responsable", 4]);
  const K = (st.kpis || []).filter((k) => filled(k.indicateur));
  res.push([K.length >= 2, "Au moins deux indicateurs au tableau de bord", 5]);
  res.push([K.length > 0 && K.every((k) => filled(k.depart) && filled(k.cible)), "Chaque indicateur a une valeur de départ et une cible", 5]);
  res.push([K.length > 0 && K.every((k) => filled(k.decision)), "Chaque indicateur passe le test de décision", 5]);
  res.push([new Set(K.map((k) => k.zone).filter(Boolean)).size >= 3, "Le tableau couvre au moins trois zones du tunnel", 5]);
  return res;
}

export const STEPS = [
  {
    key: "identite", title: "Votre organisation", short: "Organisation",
    intro: "Ces informations composent la page de garde et la charte de vos documents : votre logo et vos couleurs sont appliqués aux exports Word, Excel et PDF.",
    fields: [
      { type: "text", id: "org", label: "Organisation" },
      { type: "text", id: "titre", label: "Titre du document", placeholder: "Ex. Stratégie de marque employeur 2027" },
      { type: "text", id: "auteur", label: "Rédigé par" },
      { type: "text", id: "fonction", label: "Fonction" },
      { type: "month", id: "debut", label: "Début de la période couverte" },
      { type: "month", id: "fin", label: "Fin de la période couverte" },
      { type: "image", id: "logo", label: "Logo", hint: "PNG ou JPG. Il apparaît en page de garde et dans les en-têtes." },
      { type: "color", id: "c1", label: "Couleur principale", value: "#1F3A5F" },
      { type: "color", id: "c2", label: "Couleur d'accent", value: "#E0A100" },
    ],
  },
  {
    key: "diagnostic", title: "Le diagnostic", short: "Diagnostic",
    intro: "L'écart entre ce que vous êtes et ce que l'on perçoit de vous, et le scénario qui en découle.",
    fields: [
      { type: "textarea", id: "contexte", label: "Le contexte et l'enjeu", rows: 4, placeholder: "Postes difficiles à pourvoir, départs précoces, transformation en cours, ce qui rend la démarche urgente." },
      { type: "textarea", id: "vitrine", label: "La vitrine · connu de nous et des candidats", rows: 2 },
      { type: "textarea", id: "atout", label: "L'atout caché · connu de nous, ignoré à l'extérieur", rows: 2 },
      { type: "textarea", id: "angle", label: "L'angle mort · connu à l'extérieur, ignoré ou nié en interne", rows: 2 },
      { type: "textarea", id: "inexplore", label: "La zone inexplorée · ni nous ni eux ne le savons", rows: 2 },
      { type: "live", id: "fenetre", render: (o) => fenetreHtml(o) },
      { type: "rows", id: "sources", label: "Les sources d'écoute", hint: "Ce que vous allez interroger pour vérifier ce diagnostic.", min: 2, max: 8, rowLabel: "Source", gridCols: 3, addLabel: "Ajouter une source",
        columns: [{ id: "source", label: "Source", placeholder: "Ex. rapport d'étonnement à trois mois" }, { id: "quand", label: "Quand", type: "month" }, { id: "responsable", label: "Responsable" }] },
      { type: "choice", id: "scenario", label: "Le scénario", options: SCENARIOS, cols: true, hint: "Révéler : l'expérience est bonne, l'image floue. Réaligner : la promesse dépasse la réalité. Repositionner : les cibles ont changé." },
      { type: "text", id: "pourquoi", label: "Pourquoi ce scénario", placeholder: "Une phrase" },
    ],
  },
  {
    key: "cibles", title: "Les cibles", short: "Cibles",
    intro: "Internes et externes. La criticité mesure l'impact du poste sur l'activité, la rareté la tension sur le marché.",
    fields: [
      { type: "rows", id: "cibles", min: 3, max: 10, rowLabel: "Cible", gridCols: 3, addLabel: "Ajouter une cible",
        columns: [{ id: "cible", label: "Population" }, { id: "type", label: "Interne / externe", type: "select", options: ["Interne", "Externe"] },
          { id: "criticite", label: "Criticité", type: "select", options: ["Forte", "Moyenne"] }, { id: "rarete", label: "Sur le marché", type: "select", options: ["Rare", "Disponible"] },
          { id: "priorite", label: "Priorité", type: "select", options: ["Prioritaire", "Secondaire", "Hors plan"] }, { id: "attentes", label: "Ce qui la décide" }] },
      { type: "live", id: "matrice", render: (o) => matriceCibles(o.cibles, prioritaires(o)) + `<p class="muted" style="margin-top:6px">★ = cible prioritaire</p>` },
    ],
  },
  {
    key: "plateforme", title: "La plateforme de marque", short: "Plateforme",
    intro: "Le document de référence interne qui sert à arbitrer : toute offre, tout contenu, tout discours de recruteur doit pouvoir s'y rattacher.",
    fields: [
      { type: "text", id: "raison", label: "Raison d'être" },
      PROMESSE,
      { type: "rows", id: "piliers", label: "Les piliers", min: 3, max: 5, rowLabel: "Pilier", gridCols: 3, addLabel: "Ajouter un pilier",
        columns: [{ id: "pilier", label: "Pilier" }, { id: "preuve", label: "Preuve" }, { id: "statut", label: "Statut", type: "select", options: ["Prouvé aujourd'hui", "Chantier à mener"] }] },
      { type: "grid", id: "evp", label: "Position face aux concurrents", corner: "Famille de bénéfices", rows: FAMILLES, cols: ["Position"], cell: { type: "select", options: ["Au-dessus", "Au niveau", "En dessous"], empty: "·" } },
      { type: "text", id: "ton", label: "La personnalité et le ton", placeholder: "Ex. direct, technique, fier sans emphase" },
      { type: "text", id: "interdits", label: "Ce que l'on ne dit jamais", placeholder: "Ex. superlatifs invérifiables, photos de banque d'images" },
      { type: "text", id: "signature", label: "La signature" },
      { type: "multi", id: "crash", label: "Crash-test : la promesse est…", options: CRASH, cols: true },
    ],
  },
  {
    key: "actions", title: "Le plan d'actions", short: "Actions",
    intro: "Chaque action vise une cible et active un levier. Les leviers d'expérience (processus, intégration, management) tiennent la promesse ; les leviers de communication la font connaître.",
    fields: [
      { type: "rows", id: "actions", min: 3, max: 20, rowLabel: "Action", gridCols: 4, addLabel: "Ajouter une action",
        columns: [{ id: "action", label: "Action", wide: true }, { id: "cible", label: "Cible", type: "select", options: (st) => cibleNames(st) },
          { id: "levier", label: "Levier", type: "select", options: LEVIERS }, { id: "responsable", label: "Responsable" },
          { id: "debut", label: "Début", type: "month" }, { id: "fin", label: "Fin", type: "month" }, { id: "cout", label: "Coût (€)", type: "number", min: 0 }] },
      { type: "live", id: "budget", render: (o) => {
        const b = budget(o);
        return b ? `<div class="stat" style="margin-bottom:14px"><div class="s"><b>${euros(b)}</b>Budget des actions</div></div>` : "";
      } },
      { type: "live", id: "gantt", render: (o) => ganttHtml(o) || `<p class="muted">Datez vos actions pour voir le calendrier.</p>` },
      { type: "rows", id: "jalons", label: "Jalons", min: 1, max: 10, rowLabel: "Jalon", gridCols: 3, addLabel: "Ajouter un jalon",
        columns: [{ id: "jalon", label: "Jalon" }, { id: "date", label: "Date", type: "date" }, { id: "responsable", label: "Responsable" }] },
    ],
  },
  {
    key: "pilotage", title: "Le pilotage", short: "Pilotage",
    intro: "Huit indicateurs au plus, répartis sur le tunnel. Pour chacun : que ferons-nous si ce chiffre bouge ?",
    fields: [
      { type: "rows", id: "kpis", min: 2, max: 8, rowLabel: "Indicateur", gridCols: 3, addLabel: "Ajouter un indicateur",
        columns: [{ id: "zone", label: "Zone", type: "select", options: ZONES }, { id: "indicateur", label: "Indicateur", wide: true }, { id: "miroir", label: "Indicateur miroir" },
          { id: "outil", label: "Outil", type: "select", options: OUTILS }, { id: "frequence", label: "Fréquence", type: "select", options: FREQ }, { id: "responsable", label: "Responsable" },
          { id: "depart", label: "Départ" }, { id: "cible", label: "Cible" }, { id: "alerte", label: "Seuil d'alerte" }, { id: "decision", label: "Si ça bouge, nous…", wide: true }] },
      { type: "multi", id: "parties", label: "Qui reçoit quels chiffres", options: ["La direction", "Les managers", "Les ambassadeurs", "Le CSE", "Les recruteurs"], cols: true },
      { type: "choice", id: "revue", label: "Rythme de revue", options: ["Mensuelle", "Trimestrielle", "Semestrielle"], cols: true },
    ],
  },
];

export const kpiLine = (k) => `${esc(k.indicateur)}${filled(k.depart) || filled(k.cible) ? ` : ${esc(k.depart || "?")} → ${esc(k.cible || "?")}` : ""}`;
