// Reprise des réponses de la formation (activités plan-com) dans l'outil « Mon plan de communication ».
import { composeSentence } from "/js/fields.js";
import { filled, num } from "./steps.js";

const NIV = { "Cognitif · faire savoir": "Cognitif · faire savoir", "Affectif · faire aimer": "Affectif · faire aimer", "Conatif · faire agir": "Conatif · faire agir" };
const FAM = { Paid: "Paid · payé", Earned: "Earned · gagné", Shared: "Shared · partagé", Owned: "Owned · possédé" };
const strip = (html) => { const d = document.createElement("div"); d.innerHTML = html.replace(/<\/p>/g, "\n\n"); return d.textContent.replace(/\n{3,}/g, "\n\n").trim(); };

export function fromTraining(dos, profile, cfg) {
  const st = {};
  st.org = profile?.org || "";
  st.auteur = profile?.pseudo || "";
  if (profile?.cas && cfg?.cas) {
    st.titre = `Plan de communication · ${cfg.cas.nom}`;
    st.contexte = strip(cfg.cas.html).replace(/^Cas fictif, chiffres illustratifs\.\s*/, "");
  }
  const sw = dos.ex2?.swot;
  if (sw) st.swot = { s: [...(sw.s || [])], w: [...(sw.w || [])], o: [...(sw.o || [])], t: [...(sw.t || [])] };
  const diag = dos.ec4?.diag && filled(dos.ec4.diag.ceci) ? dos.ec4.diag : dos.ex2?.diag;
  if (diag) st.diag = { ...diag };

  st.objectifs = (dos.ec3?.objs || []).filter((o) => o && (filled(o.public) || filled(o.indicateur)))
    .map((o) => ({ public: o.public || "", niveau: NIV[o.niveau] || "", indicateur: o.indicateur || "", depart: o.depart || "", cible: o.cible || "", echeance: o.echeance || "" }));

  const prio = dos.ec4?.prio || [];
  st.publics = (dos.ec4?.publics || []).filter((p) => filled(p.public))
    .map((p) => ({ public: p.public.trim(), pouvoir: p.pouvoir || "", interet: p.interet || "", priorite: prio.includes(p.public.trim()) ? "1" : "2" }));

  if (dos.ec4?.posi) st.posi = { ...dos.ec4.posi };
  if (filled(dos.ec3?.toit)) st.toit = dos.ec3.toit;
  if (dos.ec3?.piliers) st.piliers = dos.ec3.piliers.map((p) => ({ pilier: p.pilier || "", preuve: p.preuve || "" }));
  st.msgs = (dos.ec4?.messages || []).filter((m) => m && (filled(m.retenir) || filled(m.public))).map((m) => ({ public: m.public || "", message: m.retenir || "", preuve: m.preuve || "" }));

  // Actions : moyens retenus (EC5), montants et décisions (Ex6), détails de l'action phare (EC7)
  const lignes = dos.ex6?.lignes || [];
  const actions = [];
  for (const m of dos.ec5?.mix || []) {
    const list = [...(m?.moyens || []), ...(filled(m?.moyens_autre) ? ["Autre · " + m.moyens_autre] : [])];
    for (const x of list) {
      const [fam, ...rest] = x.split(" · ");
      const name = rest.join(" · ") || x;
      const l = lignes.find((r) => r.action === name);
      if (l && (l.decision === "Supprimer")) continue;
      actions.push({ action: name, public: m.public || "", famille: FAM[fam] || "", cout: l ? String(num(l.montant) * (l.decision === "Réduire de moitié" ? 0.5 : 1)) : "" });
    }
  }
  const e7 = dos.ec7 || {};
  const phare = e7.action || e7.action_autre;
  if (filled(phare)) {
    let a = actions.find((x) => x.action === phare);
    if (!a) { a = { action: phare }; actions.unshift(a); }
    const tot = Object.values(e7.budget || {}).reduce((t, x) => t + num(x?.Montant), 0);
    if (tot) a.cout = String(tot - num(e7.budget?.Mesure?.Montant));
    if (e7.date) a.fin = e7.date.slice(0, 7);
    const A = Object.entries(e7.raci || {}).find(([, v]) => v?.["Rôle"] === "A");
    if (A) a.responsable = A[0];
    if (num(e7.budget?.Mesure?.Montant)) st.mesure = String(num(e7.budget.Mesure.Montant));
    st.jalons = (e7.jalons || []).filter((j) => filled(j.tache)).map((j) => ({ jalon: j.tache, date: j.date || "", responsable: j.proprio || "" }));
    if (filled(e7.indicateur)) st.kpis = [{ indicateur: e7.indicateur, frequence: "Mensuelle" }];
  }
  if (actions.length) st.actions = actions;

  const e8 = dos.ex8 || {};
  if (filled(e8.signal) || filled(e8.reponse)) {
    st.risques = [{ risque: [e8.alea, e8.signal].filter(filled).join(" : "), parade: [e8.reponse, filled(e8.attente) ? "Message d'attente : " + e8.attente : ""].filter(filled).join("\n"), decideur: e8.decideur || "" }];
  }
  st.reserve = "10";
  st.methode = "Objectif et tâches";
  return JSON.parse(JSON.stringify(st));
}

export const hasTraining = (dos) => ["ex2", "ec3", "ec4", "ec5", "ex6", "ec7", "ex8"].some((k) => dos && dos[k] && Object.keys(dos[k]).length > 1);
export { composeSentence };
