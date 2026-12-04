// Logique de l'API, indépendante du stockage (Netlify Blobs en ligne, mémoire en local).
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const MAX_BODY = 300 * 1024;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const slug = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

const keyOf = (f, s, p) => `${f}/${s}/${p}`;

function ids(params) {
  const f = slug(params.f), s = slug(params.s), p = slug(params.p);
  if (!ID.test(f) || !ID.test(s)) return null;
  return { f, s, p };
}

export async function handle(req, store, env = {}) {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/?/, "");
  const q = Object.fromEntries(url.searchParams);

  try {
    if (route === "ping") return json({ ok: true, t: Date.now() });

    if (route === "dossier" && req.method === "GET") {
      const id = ids(q);
      if (!id || !ID.test(id.p)) return json({ error: "Paramètres invalides" }, 400);
      const doc = (await store.get(keyOf(id.f, id.s, id.p), { type: "json" })) || null;
      return json({ doc });
    }

    if (route === "save" && req.method === "POST") {
      const raw = await req.text();
      if (raw.length > MAX_BODY) return json({ error: "Contenu trop volumineux" }, 413);
      const body = JSON.parse(raw || "{}");
      const id = ids(body);
      if (!id || !ID.test(id.p)) return json({ error: "Paramètres invalides" }, 400);
      const key = keyOf(id.f, id.s, id.p);
      const now = Date.now();
      const doc = (await store.get(key, { type: "json" })) || { answers: {}, created: now };
      if (body.pseudo) doc.pseudo = String(body.pseudo).slice(0, 60);
      if (body.org !== undefined) doc.org = String(body.org).slice(0, 120);
      if (body.cas !== undefined) doc.cas = !!body.cas;
      if (body.act) {
        const act = slug(body.act);
        if (!ID.test(act)) return json({ error: "Activité invalide" }, 400);
        doc.answers[act] = { ...(body.data || {}), _ts: now };
      }
      doc.updated = now;
      await store.setJSON(key, doc, { metadata: { updated: now } });
      return json({ ok: true, updated: now });
    }

    if (route === "wall" && req.method === "GET") {
      const id = ids({ ...q, p: "x" });
      if (!id) return json({ error: "Paramètres invalides" }, 400);
      // Clé formateur facultative : vérifiée seulement si la variable ANIM_KEY est définie dans Netlify.
      const expected = env.ANIM_KEY;
      if (expected && q.k !== expected) return json({ error: "Clé formateur incorrecte", needKey: true }, 403);
      // « ESC 1203 », « esc-1203 » et « ESC1203 » désignent la même session : on regroupe les variantes.
      const flat = (x) => x.replace(/-/g, "");
      const all = (await store.list({ prefix: `${id.f}/` })).blobs;
      const blobs = all.filter((b) => flat(b.key.split("/")[1]) === flat(id.s));
      const docs = await Promise.all(
        blobs.map(async (b) => {
          const d = await store.get(b.key, { type: "json" });
          return d ? { id: b.key.split("/").pop(), ...d } : null;
        })
      );
      return json({ participants: docs.filter(Boolean) });
    }

    // Liste des codes de session qui ont reçu des réponses, pour retrouver la bonne session côté formateur.
    if (route === "sessions" && req.method === "GET") {
      const f = slug(q.f);
      if (!ID.test(f)) return json({ error: "Paramètres invalides" }, 400);
      const expected = env.ANIM_KEY;
      if (expected && q.k !== expected) return json({ error: "Clé formateur incorrecte", needKey: true }, 403);
      const { blobs } = await store.list({ prefix: `${f}/` });
      const counts = {};
      for (const b of blobs) { const s = b.key.split("/")[1].replace(/-/g, ""); counts[s] = (counts[s] || 0) + 1; }
      return json({ sessions: Object.entries(counts).map(([code, n]) => ({ code, n })) });
    }

    if (route === "forget" && req.method === "POST") {
      const body = JSON.parse((await req.text()) || "{}");
      const id = ids(body);
      if (!id || !ID.test(id.p)) return json({ error: "Paramètres invalides" }, 400);
      await store.delete(keyOf(id.f, id.s, id.p));
      return json({ ok: true });
    }

    return json({ error: "Route inconnue" }, 404);
  } catch (e) {
    return json({ error: "Erreur serveur", detail: String(e && e.message) }, 500);
  }
}

// Suppression des dossiers non modifiés depuis `days` jours.
export async function purge(store, days = 90) {
  const limit = Date.now() - days * 86400000;
  const { blobs } = await store.list();
  let removed = 0;
  for (const b of blobs) {
    const meta = await store.getMetadata(b.key);
    const updated = meta && meta.metadata && Number(meta.metadata.updated);
    if (updated && updated < limit) {
      await store.delete(b.key);
      removed++;
    }
  }
  return removed;
}
