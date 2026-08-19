import { config } from "./config.js";
import { waitReady } from "./chain.js";
import { buildFullSnapshot } from "./indexer/snapshot.js";
import { startLiveIndexer } from "./indexer/events.js";
import { runBackfill } from "./indexer/backfill.js";
import { createApiServer } from "./api.js";

async function main() {
  console.log(`[server] connecting to ${config.rpcUrl}`);
  const api = await waitReady();
  const chainName = (await api.rpc.system.chain()).toString();
  console.log(`[server] connected to ${chainName} (${api.runtimeVersion.specName.toString()} v${api.runtimeVersion.specVersion.toString()})`);

  console.log("[server] building initial governance snapshot...");
  await buildFullSnapshot(api);
  console.log("[server] initial snapshot written");

  await startLiveIndexer(api);

  // Historical event backfill is opt-in and runs in the background; it
  // never blocks the API or the live indexer.
  runBackfill(api).catch((err) =>
    console.error("[backfill] fatal error:", err?.message || err)
  );

  if (config.snapshotRefreshMs > 0) {
    setInterval(async () => {
      try {
        await buildFullSnapshot(api);
        console.log("[indexer] periodic snapshot refresh complete");
      } catch (err) {
        console.error("[indexer] periodic snapshot refresh failed:", err?.message || err);
      }
    }, config.snapshotRefreshMs);
  }

  const app = createApiServer({
    getStatus: async () => ({
      chain: chainName,
      specVersion: api.runtimeVersion.specVersion.toNumber(),
      rpcUrl: config.rpcUrl,
      connected: api.isConnected,
      currentBlock: Number((await api.rpc.chain.getHeader()).number.toString()),
    }),
  });

  app.listen(config.port, () => {
    console.log(`[server] governance API listening on :${config.port}`);
  });
}

main().catch((err) => {
  console.error("[server] fatal error:", err);
  process.exit(1);
});
