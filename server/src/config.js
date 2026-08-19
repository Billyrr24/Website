import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  rpcUrl: process.env.RPC_URL || "wss://rpc-mainnet.vtrs.io:443",
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  dataDir: path.resolve(__dirname, "..", process.env.DATA_DIR || "data"),
  backfillFromBlock: Number(process.env.BACKFILL_FROM_BLOCK || 0),
  backfillConcurrency: Number(process.env.BACKFILL_CONCURRENCY || 8),
  snapshotRefreshMs: Number(process.env.SNAPSHOT_REFRESH_MS || 300000),
};
