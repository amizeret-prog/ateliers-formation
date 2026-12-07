// Moteur de champs : rendu éditable et résumé en lecture seule, piloté par la configuration d'une formation.

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}

const val = (fn, ctx, obj) => (typeof fn === "function" ? fn(ctx.dossier, obj, ctx) : fn);
const filled = (v) => v != null && String(v).trim() !== "";

function bindInput(el, obj, key, ctx) {
  el.value = obj[key] ?? "";
  el.addEventListener("input", () => { obj[key] = el.value; ctx.changed(el); });
  return el;
}

// Sélecteur de mois (AAAA-MM), identique dans tous les navigateurs, libellés en français.
const MOIS_FR = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
function monthSelect(obj, key, ctx) {
  const y0 = new Date().getFullYear() - 1;
  const s = h("select", {}, h("option", { value: "" }, "Mois…"));
  for (let y = y0; y <= y0 + 4; y++) for (let m = 1; m <= 12; m++) { const v = `${y}-${String(m).padStart(2, "0")}`; s.append(h("option", { value: v }, `${MOIS_FR[m - 1]} ${y}`)); }
  s.value = obj[key] ?? "";
  s.addEventListener("change", () => { obj[key] = s.value; ctx.changed(s); });
  return s;
}

function control(col, obj, ctx) {
  const ph = col.placeholder || "";
  if (col.type === "month") return monthSelect(obj, col.id, ctx);
  if (col.type === "select") {
    const s = h("select", {}, h("option", { value: "" }, col.empty || "Choisir…"), ...val(col.options, ctx, obj).map((o) => h("option", { value: o }, o)));
    s.value = obj[col.id] ?? "";
    s.addEventListener("change", () => { obj[col.id] = s.value; ctx.changed(s); });
    return s;
  }
  if (col.type === "textarea") return bindInput(h("textarea", { rows: col.rows || 2, placeholder: ph }), obj, col.id, ctx);
  const type = col.type === "number" ? "number" : col.type === "date" ? "date" : col.type === "month" ? "month" : "text";
  const inp = h("input", { type, placeholder: ph, inputmode: type === "number" ? "decimal" : null, min: col.min ?? null });
  return bindInput(inp, obj, col.id, ctx);
}

function wrapField(spec, ...content) {
  return h("div", { class: "field" },
    spec.label ? h("div", { class: "label" }, spec.label) : null,
    spec.hint ? h("p", { class: "hint" }, spec.hint) : null,
    ...content);
}

export function renderFields(fields, obj, ctx) {
  const frag = document.createDocumentFragment();
  for (const spec of fields) {
    if (spec.when && !spec.when(ctx.dossier, obj, ctx)) continue;
    const el = renderField(spec, obj, ctx);
    if (el) frag.append(el);
  }
  return frag;
}

function live(ctx, build) {
  const box = h("div");
  const paint = () => { box.replaceChildren(build()); };
  paint();
  ctx.lives.push({ box, paint });
  return box;
}

export function renderField(spec, obj, ctx) {
  const t = spec.type;
  // Un tableau de lignes encore toutes vides compte comme vide : le défaut (ex. questions proposées) peut alors s'appliquer.
  const blank = (v) => !filled(v) || (Array.isArray(v) && v.every((r) => !r || (typeof r === "object" ? !Object.values(r).some(filled) : !filled(r))));
  if (spec.default && blank(obj[spec.id])) {
    const d = spec.default(ctx.dossier, obj, ctx);
    if (d != null && (!Array.isArray(d) || d.length)) obj[spec.id] = structuredClone(d);
  }

  if (t === "section") return h("div", { class: "field" }, h("h3", {}, spec.title), spec.text ? h("p", { class: "muted" }, spec.text) : null);
  if (t === "html") return h("div", { class: "field", html: val(spec.html, ctx, obj) });
  if (t === "recall") {
    const html = spec.render(ctx.dossier, ctx);
    if (!html) return null;
    return h("div", { class: "card gold" }, h("div", { class: "overline" }, spec.title || "Rappel"), h("div", { class: "sum", html }));
  }
  if (t === "live") return live(ctx, () => h("div", { html: spec.render(obj, ctx.dossier, ctx) || "" }));

  if (t === "color") {
    if (!filled(obj[spec.id])) obj[spec.id] = spec.value || "#2F2933";
    const inp = h("input", { type: "color", style: "width:64px;height:44px;padding:2px;cursor:pointer" });
    inp.value = obj[spec.id];
    inp.addEventListener("input", () => { obj[spec.id] = inp.value; ctx.changed(inp); });
    return wrapField(spec, inp);
  }

  if (t === "image") {
    const box = h("div", { class: "actions" });
    const paint = () => {
      box.replaceChildren();
      if (obj[spec.id]) box.append(h("img", { src: obj[spec.id], alt: "", style: "max-height:64px;max-width:200px;border:1px solid var(--line);border-radius:4px;padding:4px;background:#fff" }),
        h("button", { class: "btn ghost small", type: "button", onclick: () => { obj[spec.id] = ""; paint(); ctx.changed(box); } }, "Retirer"));
      const file = h("input", { type: "file", accept: "image/png,image/jpeg,image/svg+xml,image/webp", style: "display:none" });
      file.addEventListener("change", () => {
        const f = file.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const max = spec.max || 360, r = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement("canvas"); c.width = Math.round(img.width * r) || max; c.height = Math.round(img.height * r) || max;
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            obj[spec.id] = c.toDataURL("image/png"); paint(); ctx.changed(box);
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(f);
      });
      box.append(file, h("button", { class: "btn ghost small", type: "button", onclick: () => file.click() }, obj[spec.id] ? "Changer" : "Choisir un fichier"));
    };
    paint();
    return wrapField(spec, box);
  }

  if (t === "month") return wrapField(spec, monthSelect(obj, spec.id, ctx));

  if (t === "text" || t === "textarea" || t === "number" || t === "date") {
    const el = t === "textarea"
      ? h("textarea", { rows: spec.rows || 4, placeholder: spec.placeholder || "" })
      : h("input", { type: t === "number" ? "number" : t === "date" ? "date" : "text", placeholder: spec.placeholder || "", inputmode: t === "number" ? "decimal" : null });
    return wrapField(spec, bindInput(el, obj, spec.id, ctx));
  }

  if (t === "list") {
    if (!Array.isArray(obj[spec.id])) obj[spec.id] = [];
    const arr = obj[spec.id];
    const items = [];
    for (let i = 0; i < spec.count; i++) {
      const inp = h("input", { type: "text", placeholder: val(spec.placeholder, ctx, obj) || "" });
      inp.value = arr[i] ?? "";
      inp.addEventListener("input", () => { arr[i] = inp.value; ctx.changed(inp); });
      items.push(h("div", { class: "list-item" }, h("span", { class: "n" }, String(i + 1)), inp));
    }
    return wrapField(spec, ...items);
  }

  if (t === "choice" || t === "multi" || t === "checklist" || t === "pick") {
    const multi = t !== "choice";
    const build = () => {
      const opts = val(spec.options || spec.items, ctx, obj) || [];
      if (multi && !Array.isArray(obj[spec.id])) obj[spec.id] = [];
      if (multi) obj[spec.id] = obj[spec.id].filter((v) => opts.includes(v) || v.startsWith("Autre :"));
      const name = (ctx.uid = (ctx.uid || 0) + 1, "f" + ctx.uid);
      const list = h("div", { class: "opts" + (spec.cols ? " cols" : "") });
      if (!opts.length && spec.emptyText) list.append(h("p", { class: "muted" }, spec.emptyText));
      for (const o of opts) {
        const inp = h("input", { type: multi ? "checkbox" : "radio", name, value: o });
        inp.checked = multi ? obj[spec.id].includes(o) : obj[spec.id] === o;
        const lab = h("label", { class: "opt" }, inp, h("span", {}, o));
        inp.addEventListener("change", () => {
          if (multi) {
            const cur = obj[spec.id];
            if (inp.checked) {
              if (spec.max && cur.length >= spec.max) { inp.checked = false; ctx.toast(`${spec.max} choix au maximum`); return; }
              cur.push(o);
            } else obj[spec.id] = cur.filter((x) => x !== o);
          } else obj[spec.id] = o;
          ctx.changed(inp);
        });
        list.append(lab);
      }
      if (spec.other) {
        const key = spec.id + "_autre";
        list.append(h("div", {}, bindInput(h("input", { type: "text", placeholder: "Autre (précisez)" }), obj, key, ctx)));
      }
      return list;
    };
    if (spec.dynamic) {
      const box = h("div");
      const paint = () => box.replaceChildren(build());
      paint();
      ctx.lives.push({ box, paint });
      return wrapField(spec, box);
    }
    return wrapField(spec, build());
  }

  if (t === "sentence") {
    if (typeof obj[spec.id] !== "object" || !obj[spec.id]) obj[spec.id] = {};
    const o = obj[spec.id];
    const line = h("div", { class: "sentence" });
    for (const part of spec.parts) {
      if (typeof part === "string") line.append(document.createTextNode(" " + part + " "));
      else if (part.options) line.append(control({ ...part, type: "select" }, o, ctx));
      else line.append(control({ ...part, type: "text" }, o, ctx));
    }
    const prev = live(ctx, () => h("div", { class: "preview" }, composeSentence(spec, o) || "Votre phrase apparaîtra ici."));
    return wrapField(spec, line, prev);
  }

  if (t === "swot") {
    if (typeof obj[spec.id] !== "object" || !obj[spec.id]) obj[spec.id] = {};
    const o = obj[spec.id];
    const n = spec.count || 3;
    const quad = (k, title, sub, cls) => {
      if (!Array.isArray(o[k])) o[k] = [];
      const box = h("div", { class: "q " + cls }, h("h4", {}, title), h("div", { class: "muted" }, sub));
      for (let i = 0; i < n; i++) {
        const inp = h("input", { type: "text", placeholder: `${title} ${i + 1}` });
        inp.value = o[k][i] ?? "";
        inp.addEventListener("input", () => { o[k][i] = inp.value; ctx.changed(inp); });
        box.append(h("div", { class: "list-item" }, inp));
      }
      return box;
    };
    return wrapField(spec, h("div", { class: "swot" },
      h("div", { class: "axis" }, "Interne · ce qui dépend de nous"),
      quad("s", "Forces", "Vrai, distinctif, prouvable", "s"),
      quad("w", "Faiblesses", "Angles morts, promesses non tenues", "w"),
      h("div", { class: "axis" }, "Externe · ce qui vient de l'environnement"),
      quad("o", "Opportunités", "Publics, médias, loi, concurrence", "o"),
      quad("t", "Menaces", "Ce qui peut affaiblir ou couvrir notre voix", "t")));
  }

  if (t === "rows") {
    if (!Array.isArray(obj[spec.id])) obj[spec.id] = [];
    const arr = obj[spec.id];
    while (arr.length < (spec.min || 1)) arr.push({});
    const box = h("div", { class: "rows" });
    const paint = () => {
      box.replaceChildren();
      arr.forEach((row, i) => {
        const grid = h("div", { class: "grid", style: `--cols:${spec.gridCols || Math.min(spec.columns.length, 3)}${spec.gridTemplate ? ";--tpl:" + spec.gridTemplate : ""}` });
        for (const col of spec.columns) {
          grid.append(h("div", { class: col.wide ? "wide" : "" }, h("label", {}, col.label), control(col, row, ctx)));
        }
        const del = arr.length > (spec.min || 1)
          ? h("button", { class: "del", type: "button", title: "Supprimer", onclick: () => { arr.splice(i, 1); paint(); ctx.changed(box); } }, "×")
          : null;
        box.append(h("div", { class: "row" }, del, h("div", { class: "rn" }, (spec.rowLabel || "Ligne") + " " + (i + 1)), grid));
      });
      if (!spec.max || arr.length < spec.max) {
        box.append(h("button", { class: "btn ghost small", type: "button", onclick: () => { arr.push({}); paint(); ctx.changed(box); } }, "+ " + (spec.addLabel || "Ajouter une ligne")));
      }
    };
    paint();
    return wrapField(spec, box);
  }

  if (t === "grid") {
    if (typeof obj[spec.id] !== "object" || !obj[spec.id] || Array.isArray(obj[spec.id])) obj[spec.id] = {};
    const o = obj[spec.id];
    const build = () => {
      const rows = val(spec.rows, ctx, obj) || [];
      const cols = val(spec.cols, ctx, obj) || [];
      if (!rows.length) return h("p", { class: "muted" }, spec.emptyText || "Rien à afficher pour l'instant.");
      const table = h("table", { class: "gridtable" }, h("tr", {}, h("th", {}, spec.corner || ""), ...cols.map((c) => h("th", {}, c))));
      for (const r of rows) {
        if (!o[r]) o[r] = {};
        const tr = h("tr", {}, h("td", {}, h("b", {}, r)));
        for (const c of cols) tr.append(h("td", {}, control({ ...spec.cell, id: c }, o[r], ctx)));
        table.append(tr);
      }
      return h("div", { class: "scroll-x" }, table);
    };
    if (spec.dynamic) {
      const box = h("div");
      const paint = () => box.replaceChildren(build());
      paint();
      ctx.lives.push({ box, paint });
      return wrapField(spec, box);
    }
    return wrapField(spec, build());
  }

  if (t === "group") {
    if (!Array.isArray(obj[spec.id])) obj[spec.id] = [];
    const arr = obj[spec.id];
    const box = h("div");
    const build = () => {
      box.replaceChildren();
      for (let i = 0; i < spec.repeat; i++) {
        if (!arr[i]) arr[i] = {};
        const title = typeof spec.itemTitle === "function" ? spec.itemTitle(i, ctx.dossier) : `${spec.itemTitle || "Élément"} ${i + 1}`;
        ctx.groupIndex = i;
        box.append(h("div", { class: "group" }, h("h3", {}, title), renderFields(spec.fields, arr[i], ctx)));
      }
      return box;
    };
    build();
    // dynamic : le groupe se redessine quand un autre champ de l'activité change (ex. titres repris d'un choix).
    if (spec.dynamic) ctx.lives.push({ box, paint: build });
    return h("div", { class: "field" }, spec.label ? h("h3", {}, spec.label) : null, spec.hint ? h("p", { class: "hint" }, spec.hint) : null, box);
  }

  return h("p", { class: "notice" }, "Type de champ inconnu : " + t);
}

export function composeSentence(spec, o) {
  if (!o) return "";
  const any = spec.parts.some((p) => typeof p !== "string" && filled(o[p.id]));
  if (!any) return "";
  return spec.parts.map((p) => (typeof p === "string" ? p : filled(o[p.id]) ? o[p.id] : `[${p.placeholder || "…"}]`)).join(" ").replace(/\s+([,.])/g, "$1").replace(/\s+/g, " ").trim();
}

// ---------- Résumé en lecture seule (mur, dossier PDF) ----------

const li = (arr) => {
  const a = (arr || []).filter(filled);
  return a.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
};

export function summarize(fields, obj, dossier) {
  if (!obj) return "";
  let out = "";
  for (const spec of fields) {
    if (spec.when && !spec.when(dossier, obj, {})) continue;
    const v = obj[spec.id];
    const k = spec.summaryLabel || spec.label || spec.title;
    const head = k ? `<div class="k">${esc(k)}</div>` : "";
    switch (spec.type) {
      case "live":
        if (spec.print) { const html = spec.render(obj, dossier, {}); if (html) out += head + html; }
        break;
      case "text": case "number": case "date": case "month":
        if (filled(v)) out += head + `<div>${esc(v)}${spec.unit ? " " + esc(spec.unit) : ""}</div>`;
        break;
      case "textarea":
        if (filled(v)) out += head + `<div>${esc(v).replace(/\n/g, "<br>")}</div>`;
        break;
      case "list":
        if (li(v)) out += head + li(v);
        break;
      case "choice": {
        const x = [v, obj[spec.id + "_autre"]].filter(filled);
        if (x.length) out += head + `<div>${x.map(esc).join(" · ")}</div>`;
        break;
      }
      case "multi": case "checklist": case "pick": {
        const x = [...(v || []), obj[spec.id + "_autre"]].filter(filled);
        if (x.length) out += head + li(x);
        break;
      }
      case "sentence": {
        const s = composeSentence(spec, v);
        if (s) out += head + `<div><b>${esc(s)}</b></div>`;
        break;
      }
      case "swot": {
        if (!v) break;
        const q = (key, t, c) => `<div class="q ${c}"><b>${t}</b>${li(v[key]) || "<div class='muted'>·</div>"}</div>`;
        if (["s", "w", "o", "t"].some((key) => (v[key] || []).some(filled)))
          out += head + `<div class="swot">${q("s", "Forces", "s")}${q("w", "Faiblesses", "w")}${q("o", "Opportunités", "o")}${q("t", "Menaces", "t")}</div>`;
        break;
      }
      case "rows": {
        const rows = (v || []).filter((r) => r && Object.values(r).some(filled));
        if (!rows.length) break;
        out += head + `<div class="scroll-x"><table><tr>${spec.columns.map((c) => `<th>${esc(c.label)}</th>`).join("")}</tr>${rows
          .map((r) => `<tr>${spec.columns.map((c) => `<td>${esc(r[c.id])}</td>`).join("")}</tr>`).join("")}</table></div>`;
        break;
      }
      case "grid": {
        if (!v) break;
        const rows = Object.keys(v).filter((r) => Object.values(v[r] || {}).some(filled));
        if (!rows.length) break;
        const cols = [...new Set(rows.flatMap((r) => Object.keys(v[r])))];
        out += head + `<div class="scroll-x"><table><tr><th></th>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${rows
          .map((r) => `<tr><td><b>${esc(r)}</b></td>${cols.map((c) => `<td>${esc(v[r][c])}</td>`).join("")}</tr>`).join("")}</table></div>`;
        break;
      }
      case "group": {
        (v || []).forEach((item, i) => {
          const inner = summarize(spec.fields, item, dossier);
          if (inner) {
            const title = typeof spec.itemTitle === "function" ? spec.itemTitle(i, dossier) : `${spec.itemTitle || "Élément"} ${i + 1}`;
            out += `<div class="k" style="color:var(--ink)">${esc(title)}</div><div style="padding-left:10px;border-left:2px solid var(--gold)">${inner}</div>`;
          }
        });
        break;
      }
    }
  }
  return out;
}

// Comptage des réponses d'un champ à choix sur l'ensemble des participants (carte collective).
export function tally(spec, docs, actId) {
  const counts = new Map();
  for (const d of docs) {
    const a = d.answers && d.answers[actId];
    if (!a) continue;
    const v = a[spec.id];
    const arr = Array.isArray(v) ? v : filled(v) ? [v] : [];
    if (filled(a[spec.id + "_autre"])) arr.push("Autre : " + a[spec.id + "_autre"]);
    for (const x of arr) counts.set(x, (counts.get(x) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
