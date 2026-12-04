// Reprise des réponses de la formation DME dans l'outil « Ma stratégie de marque employeur ».
import { filled } from "./steps.js";

const strip = (html) => { const d = document.createElement("div"); d.innerHTML = html.replace(/<\/p>/g, "\n\n"); return d.textContent.replace(/\n{3,}/g, "\n\n").trim(); };
const ym = (d) => (d ? String(d).slice(0, 7) : "");

export function fromTraining(dos, profile, cfg) {
  const st = {};
  st.org = profile?.org || "";
  st.auteur = profile?.pseudo || "";
  if (profile?.cas && cfg?.cas) {
    st.titre = `Stratégie de marque employeur · ${cfg.cas.nom}`;
    st.contexte = strip(cfg.cas.html).replace(/^Cas fictif, chiffres illustratifs\.\s*/, "");
  }
  const a1 = dos.at1 || {}, a2 = dos.at2 || {}, a3 = dos.at3 || {}, a5 = dos.at5 || {};
  if (!st.contexte && filled(a1.poste)) st.contexte = `Poste prioritaire : ${a1.poste}.` + ((a1.ruptures || []).filter((r) => filled(r.point)).length ? ` Points de rupture identifiés : ${(a1.ruptures || []).filter((r) => filled(r.point)).map((r) => r.point).join(" ; ")}.` : "");
  for (const k of ["vitrine", "atout", "angle", "inexplore"]) if (filled(a2[k])) st[k] = a2[k];
  st.sources = (a2.sources || []).map((s, i) => ({ source: s.replace(/^(Interne|Externe) · /, ""), responsable: "", quand: "", _q: (a2.kit?.[i]?.quand || "") }));
  st.sources.forEach((s) => { if (s._q) s.source += ` (${s._q})`; delete s._q; });
  if (filled(a3.scenario)) st.scenario = a3.scenario.split(" · ")[0];
  if (filled(a3.pourquoi)) st.pourquoi = a3.pourquoi;
  const prio = a3.prio || [];
  st.cibles = (a3.cibles || []).filter((c) => filled(c.cible)).map((c) => ({ cible: c.cible.trim(), type: c.type || "", criticite: c.criticite || "", rarete: c.rarete || "", priorite: prio.includes(c.cible.trim()) ? "Prioritaire" : "Secondaire" }));
  if (filled(a1.poste) && !st.cibles.some((c) => c.cible.toLowerCase() === a1.poste.trim().toLowerCase())) st.cibles.push({ cible: a1.poste.trim(), type: "Externe", priorite: "Prioritaire", attentes: (a1.criteres || []).join(", ") });
  if (filled(a3.raison)) st.raison = a3.raison;
  if (a3.promesse) st.promesse = { ...a3.promesse };
  if (a3.piliers) st.piliers = a3.piliers.map((p) => ({ pilier: p.pilier || "", preuve: p.preuve || "", statut: p.statut || "" }));
  if (a3.evp) st.evp = JSON.parse(JSON.stringify(a3.evp));
  for (const k of ["ton", "signature"]) if (filled(a3[k])) st[k] = a3[k];
  st.crash = (a3.crash || []).map((c) => c.split(" : ")[0]);

  const actions = [];
  for (const r of (a1.ruptures || []).filter((x) => filled(x.correction))) actions.push({ action: r.correction, cible: filled(a1.poste) ? a1.poste.trim() : "", levier: "Processus de recrutement" });
  for (const p of (a3.piliers || []).filter((x) => x.statut === "Chantier à mener" && filled(x.pilier))) actions.push({ action: `Chantier : rendre vrai « ${p.pilier} »`, levier: "Management de proximité" });
  if (filled(dos.at4?.titre)) actions.push({ action: `Publier l'offre « ${dos.at4.titre} »`, cible: filled(a1.poste) ? a1.poste.trim() : "", levier: "Offres d'emploi" });
  const phases = dos.plan90?.phases || [];
  phases.forEach((ph) => (ph?.actions || []).filter((x) => filled(x.action)).forEach((x) => actions.push({ action: x.action, responsable: x.avec || "", debut: ym(x.date), fin: ym(x.date) })));
  if (actions.length) st.actions = actions;

  st.kpis = (a5.kpis || []).filter((k) => filled(k.resultat)).map((k) => ({ zone: k.zone || "", indicateur: k.resultat, miroir: k.miroir || "", outil: k.outil || "", depart: k.depart || "", cible: k.cible || "", decision: k.decision || "", frequence: "Mensuelle" }));
  st.parties = [...(a5.public || [])];
  if (filled(a5.rythme)) st.revue = a5.rythme.startsWith("Mensuel") ? "Mensuelle" : a5.rythme;
  return JSON.parse(JSON.stringify(st));
}

export const hasTraining = (dos) => ["at1", "at2", "at3", "at4", "at5", "plan90"].some((k) => dos && dos[k] && Object.keys(dos[k]).length > 1);
