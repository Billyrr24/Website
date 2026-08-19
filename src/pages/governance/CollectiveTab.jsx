import React from "react";
import Row from "./Row";
import DecodedCall from "./DecodedCall";
import { shortAddress, shortHash, formatBlock } from "./helpers";

export default function CollectiveTab({ title, description, proposals }) {
  return (
    <div>
      <p className="gov-tab-intro">{description}</p>
      <div className="gov-count">{proposals.length} open {title} proposals</div>
      {proposals.length === 0 && <div className="gov-empty">No open proposals.</div>}
      <div className="gov-list">
        {proposals.map((p) => {
          const callLabel = p.decoded?.ok ? `${p.decoded.section}.${p.decoded.method}` : "undecoded";
          return (
            <Row
              key={p.hash}
              summary={
                <div className="gov-row-summary-grid">
                  <span className="gov-call-badge">{callLabel}</span>
                  <span className="gov-mono">{shortHash(p.hash)}</span>
                  {p.voting && (
                    <span>
                      aye {p.voting.ayes.length} / nay {p.voting.nays.length} (of{" "}
                      {p.voting.threshold})
                    </span>
                  )}
                </div>
              }
            >
              <div className="gov-field">
                <span className="gov-field-label">Proposal hash</span>
                <span className="gov-mono">{p.hash}</span>
              </div>
              {p.voting && (
                <>
                  <div className="gov-field">
                    <span className="gov-field-label">Voting closes</span>
                    <span>block {formatBlock(p.voting.end)}</span>
                  </div>
                  <div className="gov-field">
                    <span className="gov-field-label">Ayes</span>
                    <span>{p.voting.ayes.map(shortAddress).join(", ") || "none"}</span>
                  </div>
                  <div className="gov-field">
                    <span className="gov-field-label">Nays</span>
                    <span>{p.voting.nays.map(shortAddress).join(", ") || "none"}</span>
                  </div>
                </>
              )}
              <DecodedCall decoded={p.decoded} />
            </Row>
          );
        })}
      </div>
    </div>
  );
}
