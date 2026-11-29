import { getStore } from "@netlify/blobs";
import { purge } from "../lib/core.mjs";

// Chaque nuit : supprime les dossiers participants inactifs depuis 90 jours.
export default async () => {
  const store = getStore({ name: "ateliers", consistency: "strong" });
  const removed = await purge(store, 90);
  console.log(`purge: ${removed} dossier(s) supprimé(s)`);
};

export const config = { schedule: "@daily" };
