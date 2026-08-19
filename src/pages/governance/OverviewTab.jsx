import React from "react";
import { formatBlock } from "./helpers";

function Stat({ label, value }) {
  return (
    <div className="gov-stat">
      <div className="gov-stat-value">{value}</div>
      <div className="gov-stat-label">{label}</div>
    </div>
  );
}

export default function OverviewTab({ snapshot, status }) {
  if (!snapshot) return null;
  const ongoingReferenda = snapshot.referenda.filter((r) => r.state === "Ongoing").length;
  const decodedPreimages = snapshot.preimages.filter((p) => p.decoded?.ok).length;

  return (
    <div>
      <div className="gov-stats-grid">
        <Stat label="Chain" value={snapshot.chain.name} />
        <Stat label="Runtime spec" value={`${snapshot.chain.specName} v${snapshot.chain.specVersion}`} />
        <Stat label="Latest indexed block" value={formatBlock(snapshot.chain.blockNumber)} />
        <Stat label="Preimages decoded" value={`${decodedPreimages} / ${snapshot.preimages.length}`} />
        <Stat label="Ongoing referenda" value={ongoingReferenda} />
        <Stat label="Total referenda" value={snapshot.referenda.length} />
        <Stat label="Public proposals" value={snapshot.publicProposals.length} />
        <Stat label="Council proposals" value={snapshot.council.length} />
        <Stat label="Technical committee proposals" value={snapshot.technicalCommittee.length} />
        <Stat label="Bounties" value={snapshot.bounties.length} />
      </div>
      {status && (
        <p className="gov-tab-intro">
          Data is served by a dedicated indexer connected to {status.rpcUrl}. It listens for new
          governance activity on every finalized block, decodes every call using the chain's own
          metadata (including nested calls inside utility.batch, sudo.sudo, etc.), and persists
          everything to disk so this page never talks to the chain directly.
        </p>
      )}
    </div>
  );
}
