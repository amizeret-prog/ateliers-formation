// Serveur local de test : mêmes réécritures que _redirects, API branchée sur un stockage fichier.
// Usage : ANIM_KEY=test node tools/dev-server.mjs  puis http://localhost:8888
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handle } from "../netlify/lib/core.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const dataFile = path.join(root, "tools/.data/store.json");
fs.mkdirSync(path.dirname(dataFile), { recursive: true });
const mem = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, "utf8")) : {};
const persist = () => fs.writeFileSync(dataFile, JSON.stringify(mem));

const store = {
  async get(k) { return mem[k] ? structuredClone(mem[k].v) : null; },
  async setJSON(k, v, o = {}) { mem[k] = { v, m: o.metadata || {} }; persist(); },
  async delete(k) { delete mem[k]; persist(); },
  async list({ prefix = "" } = {}) { return { blobs: Object.keys(mem).filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  async getMetadata(k) { return mem[k] ? { metadata: mem[k].m } : null; },
};

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".txt": "text/plain" };

function resolve(urlPath) {
  const file = path.join(pub, decodeURIComponent(urlPath));
  if (file.startsWith(pub) && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  if (fs.existsSync(path.join(file, "index.html"))) return path.join(file, "index.html");
  const seg = urlPath.split("/").filter(Boolean);
  if (seg[0] === "anim" && seg.length === 2) return path.join(pub, "anim.html");
  if (seg[1] === "mon-plan") return path.join(pub, "plan.html");
  if (seg[1] === "ma-marque") return path.join(pub, "marque.html");
  if (seg[1] === "audit-ia") return path.join(pub, "audit-ia.html");
  if (seg[1] === "tunnel") return path.join(pub, "tunnel.html");
  if (seg.length >= 1 && seg.length <= 2) return path.join(pub, "app.html");
  return null;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) {
    const body = req.method === "POST" ? await new Promise((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => r(b)); }) : undefined;
    const r = await handle(new Request(url, { method: req.method, body }), store, { ANIM_KEY: process.env.ANIM_KEY });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(await r.text());
  }
  const file = resolve(url.pathname);
  if (!file) { res.writeHead(404); return res.end("404"); }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 8888, () => console.log("http://localhost:" + (process.env.PORT || 8888)));
