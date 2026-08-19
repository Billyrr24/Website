import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { readJson } from "./store.js";

const SECTION_FILES = {
  preimages: "preimages",
  "public-proposals": "public-proposals",
  referenda: "referenda",
  council: "council",
  "technical-committee": "technical-committee",
  members: "members",
  treasury: "treasury",
  "technical-committee-treasury": "technical-committee-treasury",
  bounties: "bounties",
};

export function createApiServer({ getStatus }) {
  const app = express();
  app.use(cors({ origin: config.corsOrigin === "*" ? true : config.corsOrigin.split(",") }));

  app.get("/api/status", async (_req, res) => {
    res.json(await getStatus());
  });

  app.get("/api/all", async (_req, res) => {
    const snapshot = await readJson("snapshot", { data: null });
    res.json(snapshot.data);
  });

  for (const [route, file] of Object.entries(SECTION_FILES)) {
    app.get(`/api/${route}`, async (_req, res) => {
      const payload = await readJson(file, { data: [] });
      res.json(payload);
    });
  }

  app.get("/api/preimages/:hash", async (req, res) => {
    const payload = await readJson("preimages", { data: [] });
    const item = (payload.data || []).find(
      (p) => p.hash.toLowerCase() === req.params.hash.toLowerCase()
    );
    if (!item) return res.status(404).json({ error: "preimage not found" });
    res.json({ updatedAt: payload.updatedAt, data: item });
  });

  app.get("/api/referenda/:index", async (req, res) => {
    const payload = await readJson("referenda", { data: [] });
    const item = (payload.data || []).find((r) => String(r.index) === req.params.index);
    if (!item) return res.status(404).json({ error: "referendum not found" });
    res.json({ updatedAt: payload.updatedAt, data: item });
  });

  app.get("/api/activity", async (req, res) => {
    const payload = await readJson("activity", { data: [] });
    const limit = Math.min(Number(req.query.limit) || 200, 5000);
    const data = (payload.data || []).slice(-limit).reverse();
    res.json({ updatedAt: payload.updatedAt, data });
  });

  app.get("/api/activity-history", async (req, res) => {
    const payload = await readJson("activity-history", { data: [] });
    const limit = Math.min(Number(req.query.limit) || 200, 5000);
    const before = req.query.before ? Number(req.query.before) : Infinity;
    const data = (payload.data || [])
      .filter((r) => r.block < before)
      .slice(-limit)
      .reverse();
    res.json({ updatedAt: payload.updatedAt, data });
  });

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  return app;
}
