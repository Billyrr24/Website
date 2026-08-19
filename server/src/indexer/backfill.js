import { config } from "../config.js";
import { readJson, writeJson, appendToFeed } from "../store.js";
import { GOVERNANCE_SECTIONS } from "./events.js";

function toPlain(value) {
  return JSON.parse(
    JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? v.toString() : v))
  );
}

async function scanBlock(api, blockNumber) {
  const blockHash = await api.rpc.chain.getBlockHash(blockNumber);
  const [events, timestamp] = await Promise.all([
    api.query.system.events.at(blockHash),
    api.query.timestamp.now.at(blockHash),
  ]);

  const found = [];
  events.forEach((record, eventIndex) => {
    const { event, phase } = record;
    if (!GOVERNANCE_SECTIONS.has(event.section)) return;
    found.push({
      block: blockNumber,
      blockHash: blockHash.toString(),
      timestamp: Number(timestamp.toString()),
      eventIndex,
      extrinsicIndex: phase.isApplyExtrinsic ? phase.asApplyExtrinsic.toNumber() : null,
      section: event.section,
      method: event.method,
      docs: (event.meta?.docs || []).map((d) => d.toString()),
      data: toPlain(event.toHuman().data),
    });
  });
  return found;
}

/**
 * Best-effort historical scan of every block from BACKFILL_FROM_BLOCK up to
 * the block height the chain was at when this run started, looking for
 * governance events. This is a full RPC round-trip per block, so it is
 * intentionally slow and resumable: progress is checkpointed after every
 * batch to data/backfill-checkpoint.json, and it runs entirely in the
 * background without blocking the live indexer or the HTTP API.
 */
export async function runBackfill(api) {
  if (!config.backfillFromBlock || config.backfillFromBlock <= 0) {
    console.log("[backfill] disabled (set BACKFILL_FROM_BLOCK to enable)");
    return;
  }

  const head = await api.rpc.chain.getHeader();
  const targetBlock = head.number.toNumber();

  const checkpoint = await readJson("backfill-checkpoint", {
    data: { nextBlock: config.backfillFromBlock, targetBlock },
  });
  let nextBlock = checkpoint.data.nextBlock || config.backfillFromBlock;

  if (nextBlock >= targetBlock) {
    console.log("[backfill] already caught up to", targetBlock);
    return;
  }

  console.log(
    `[backfill] starting historical scan: block ${nextBlock} -> ${targetBlock} (this can take a long time; safe to leave running)`
  );

  const concurrency = Math.max(1, config.backfillConcurrency);
  const batchSize = concurrency * 20;

  while (nextBlock < targetBlock) {
    const batchEnd = Math.min(nextBlock + batchSize, targetBlock);
    const blockNumbers = [];
    for (let b = nextBlock; b < batchEnd; b++) blockNumbers.push(b);

    const results = new Array(blockNumbers.length);
    let cursor = 0;
    async function worker() {
      while (cursor < blockNumbers.length) {
        const idx = cursor++;
        try {
          results[idx] = await scanBlock(api, blockNumbers[idx]);
        } catch (err) {
          console.error(
            `[backfill] failed at block ${blockNumbers[idx]}: ${err?.message || err}`
          );
          results[idx] = [];
        }
      }
    }
    await Promise.all(Array.from({ length: concurrency }, worker));

    for (const found of results) {
      for (const rec of found) {
        await appendToFeed("activity-history", rec, 200000);
        console.log(`[backfill] block ${rec.block}: ${rec.section}.${rec.method}`);
      }
    }

    nextBlock = batchEnd;
    await writeJson("backfill-checkpoint", { nextBlock, targetBlock });
  }

  console.log(`[backfill] caught up to block ${targetBlock}`);
}
