import React from "react";
import Row from "./Row";
import BoundedCallView from "./BoundedCallView";
import { formatAmount, formatBlock } from "./helpers";

export default function ReferendaTab({ referenda }) {
  return (
    <div>
      <p className="gov-tab-intro">
        All Democracy referenda, newest first. Ongoing referenda show the live tally and the
        fully decoded proposal call; finished referenda show the outcome (the underlying call is
        only shown if its preimage is still on-chain).
      </p>
      <div className="gov-count">{referenda.length} referenda</div>
      <div className="gov-list">
        {referenda.map((r) => (
          <Row
            key={r.index}
            summary={
              <div className="gov-row-summary-grid">
                <span className="gov-call-badge">#{r.index}</span>
                <span
                  className={`gov-pill gov-pill-${
                    r.state === "Ongoing" ? "ongoing" : r.approved ? "approved" : "rejected"
                  }`}
                >
                  {r.state === "Ongoing" ? "Ongoing" : r.approved ? "Approved" : "Not passed"}
                </span>
                <span>ends block {formatBlock(r.end)}</span>
                {r.state === "Ongoing" && (
                  <span>
                    aye {formatAmount(r.tally.ayes)} / nay {formatAmount(r.tally.nays)}
                  </span>
                )}
              </div>
            }
          >
            {r.state === "Ongoing" ? (
              <>
                <div className="gov-field">
                  <span className="gov-field-label">Threshold</span>
                  <span>{r.threshold}</span>
                </div>
                <div className="gov-field">
                  <span className="gov-field-label">Turnout</span>
                  <span>{formatAmount(r.tally.turnout)}</span>
                </div>
                <div className="gov-field">
                  <span className="gov-field-label">Enactment delay</span>
                  <span>{formatBlock(r.delay)} blocks</span>
                </div>
                <BoundedCallView bounded={r.proposal} />
              </>
            ) : (
              <div className="gov-decode-failed">
                This referendum has finished; its proposal preimage has typically already been
                cleared from chain state and can no longer be decoded here.
              </div>
            )}
          </Row>
        ))}
      </div>
    </div>
  );
}
