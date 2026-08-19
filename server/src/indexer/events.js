import { appendToFeed } from "../store.js";
import { buildFullSnapshot } from "./snapshot.js";

// Every pallet that is part of on-chain governance on Vitreus. Any event
// emitted by one of these sections is captured in the live activity feed.
export const GOVERNANCE_SECTIONS = new Set([
  "democracy",
  "democracyExtension",
  "preimage",
  "council",
  "technicalCommittee",
  "technicalMembership",
  "treasury",
  "technicalCommitteeTreasury",
  "elections",
  "bounties",
]);

function toPlain(value) {
  return JSON.parse(
    JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? v.toString() : v))
  );
}

let refreshTimer = null;
function scheduleSnapshotRefresh(api, delayMs = 3000) {
  if (refreshTimer) return;
  refreshTimer = setTimeout(async () => {
    refreshTimer = null;
    try {
      await buildFullSnapshot(api);
      console.log("[indexer] snapshot refreshed after governance event");
    } catch (err) {
      console.error("[indexer] snapshot refresh failed:", err?.message || err);
    }
  }, delayMs);
}

export async function startLiveIndexer(api) {
  console.log("[indexer] subscribing to finalized heads");
  await api.rpc.chain.subscribeFinalizedHeads(async (header) => {
    try {
      await processBlock(api, header.hash);
    } catch (err) {
      console.error(
        `[indexer] failed to process block ${header.number}:`,
        err?.message || err
      );
    }
  });
}

async function processBlock(api, blockHash) {
  const [events, block, timestamp] = await Promise.all([
    api.query.system.events.at(blockHash),
    api.rpc.chain.getBlock(blockHash),
    api.query.timestamp.now.at(blockHash),
  ]);

  const blockNumber = block.block.header.number.toNumber();
  let relevant = [];

  events.forEach((record, eventIndex) => {
    const { event, phase } = record;
    if (!GOVERNANCE_SECTIONS.has(event.section)) return;

    const extrinsicIndex = phase.isApplyExtrinsic
      ? phase.asApplyExtrinsic.toNumber()
      : null;

    relevant.push({
      block: blockNumber,
      blockHash: blockHash.toString(),
      timestamp: Number(timestamp.toString()),
      eventIndex,
      extrinsicIndex,
      section: event.section,
      method: event.method,
      docs: (event.meta?.docs || []).map((d) => d.toString()),
      data: toPlain(event.toHuman().data),
    });
  });

  if (relevant.length === 0) return;

  for (const rec of relevant) {
    await appendToFeed("activity", rec);
    console.log(`[indexer] block ${blockNumber}: ${rec.section}.${rec.method}`);
  }

  scheduleSnapshotRefresh(api);
}
