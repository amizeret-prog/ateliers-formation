import { getStore } from "@netlify/blobs";
import { handle } from "../lib/core.mjs";

export default async (req) => {
  const store = getStore({ name: "ateliers", consistency: "strong" });
  return handle(req, store, { ANIM_KEY: Netlify.env.get("ANIM_KEY") });
};

export const config = { path: "/api/*" };
