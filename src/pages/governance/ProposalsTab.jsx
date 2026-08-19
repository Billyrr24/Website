import React from "react";
import Row from "./Row";
import BoundedCallView from "./BoundedCallView";
import { formatAmount, shortAddress } from "./helpers";

export default function ProposalsTab({ proposals }) {
  return (
    <div>
      <p className="gov-tab-intro">
        Public proposals waiting to be tabled into a referendum (Democracy.publicProps), newest
        first.
      </p>
      <div className="gov-count">{proposals.length} public proposals</div>
      {proposals.length === 0 && (
        <div className="gov-empty">No public proposals are currently pending.</div>
      )}
      <div className="gov-list">
        {proposals.map((p) => (
          <Row
            key={p.index}
            summary={
              <div className="gov-row-summary-grid">
                <span className="gov-call-badge">#{p.index}</span>
                <span>{shortAddress(p.proposer)}</span>
                <span>
                  {p.deposit ? `${formatAmount(p.deposit.amount)} (${p.deposit.seconders.length} seconds)` : "-"}
                </span>
              </div>
            }
          >
            <div className="gov-field">
              <span className="gov-field-label">Proposer</span>
              <span className="gov-mono">{p.proposer}</span>
            </div>
            {p.deposit && (
              <div className="gov-field">
                <span className="gov-field-label">Seconders</span>
                <span>{p.deposit.seconders.join(", ") || "none"}</span>
              </div>
            )}
            <BoundedCallView bounded={p.proposal} />
          </Row>
        ))}
      </div>
    </div>
  );
}
