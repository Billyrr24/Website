import React from "react";
import Row from "./Row";
import { formatAmount } from "./helpers";

export default function BountiesTab({ bounties }) {
  return (
    <div>
      <p className="gov-tab-intro">Treasury bounties, newest first.</p>
      <div className="gov-count">{bounties.length} bounties</div>
      {bounties.length === 0 && <div className="gov-empty">No active bounties.</div>}
      <div className="gov-list">
        {bounties.map((b) => (
          <Row
            key={b.id}
            summary={
              <div className="gov-row-summary-grid">
                <span className="gov-call-badge">#{b.id}</span>
                <span>{b.description || "(no description)"}</span>
                <span className="gov-pill">{b.status ? Object.keys(b.status)[0] : "-"}</span>
                <span>{formatAmount(b.value)}</span>
              </div>
            }
          >
            <pre className="gov-raw-block">{JSON.stringify(b, null, 2)}</pre>
          </Row>
        ))}
      </div>
    </div>
  );
}
