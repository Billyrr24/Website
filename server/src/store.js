import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config.js";

async function ensureDataDir() {
  await fs.mkdir(config.dataDir, { recursive: true });
}

/** Atomically write JSON to data/<name>.json (write tmp file, then rename). */
export async function writeJson(name, data) {
  await ensureDataDir();
  const file = path.join(config.dataDir, `${name}.json`);
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  const payload = JSON.stringify(
    { updatedAt: new Date().toISOString(), data },
    (_key, value) => (typeof value === "bigint" ? value.toString() : value),
    2
  );
  await fs.writeFile(tmp, payload, "utf8");
  await fs.rename(tmp, file);
}

export async function readJson(name, fallback = null) {
  try {
    const file = path.join(config.dataDir, `${name}.json`);
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Append one record to a bounded JSON array file (e.g. the live activity feed). */
export async function appendToFeed(name, record, maxEntries = 5000) {
  await ensureDataDir();
  const existing = (await readJson(name, { data: [] })).data || [];
  existing.push(record);
  while (existing.length > maxEntries) existing.shift();
  await writeJson(name, existing);
  return existing;
}
