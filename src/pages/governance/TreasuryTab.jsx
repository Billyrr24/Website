import React from "react";
import Row from "./Row";
import { formatAmount, shortAddress } from "./helpers";

export default function TreasuryTab({ title, treasury }) {
  if (!treasury) return null;
  return (
    <div>
      <div className="gov-subheading">{title} proposals</div>
      <div className="gov-count">{treasury.proposals.length} proposals</div>
      <div className="gov-list">
        {treasury.proposals.map((p) => (
          <Row
            key={p.id}
            summary={
              <div className="gov-row-summary-grid">
                <span className="gov-call-badge">#{p.id}</span>
                <span>{shortAddress(p.beneficiary)}</span>
                <span>{formatAmount(p.value)}</span>
                <span className={`gov-pill ${treasury.approvals.includes(p.id) ? "gov-pill-approved" : ""}`}>
                  {treasury.approvals.includes(p.id) ? "Approved" : "Pending"}
                </span>
              </div>
            }
          >
            <div className="gov-field">
              <span className="gov-field-label">Proposer</span>
              <span className="gov-mono">{p.proposer}</span>
            </div>
            <div className="gov-field">
              <span className="gov-field-label">Beneficiary</span>
              <span className="gov-mono">{p.beneficiary}</span>
            </div>
            <div className="gov-field">
              <span className="gov-field-label">Value</span>
              <span>{formatAmount(p.value)}</span>
            </div>
            <div className="gov-field">
              <span className="gov-field-label">Bond</span>
              <span>{formatAmount(p.bond)}</span>
            </div>
          </Row>
        ))}
      </div>

      <div className="gov-subheading">{title} spends</div>
      <div className="gov-count">{treasury.spends.length} spends</div>
      <div className="gov-list">
        {treasury.spends.map((s) => (
          <Row
            key={s.id}
            summary={
              <div className="gov-row-summary-grid">
                <span className="gov-call-badge">#{s.id}</span>
                <span>{s.status || ""}</span>
              </div>
            }
          >
            <pre className="gov-raw-block">{JSON.stringify(s, null, 2)}</pre>
          </Row>
        ))}
      </div>
    </div>
  );
}
