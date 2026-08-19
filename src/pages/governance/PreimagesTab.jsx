import React, { useMemo, useState } from "react";
import Row from "./Row";
import DecodedCall from "./DecodedCall";
import { formatAmount, shortAddress, shortHash } from "./helpers";

export default function PreimagesTab({ preimages }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return preimages;
    return preimages.filter((p) => {
      const callName = p.decoded?.ok ? `${p.decoded.section}.${p.decoded.method}` : "";
      return (
        p.hash.toLowerCase().includes(q) ||
        callName.toLowerCase().includes(q) ||
        (p.status?.depositor || "").toLowerCase().includes(q)
      );
    });
  }, [preimages, search]);

  return (
    <div>
      <p className="gov-tab-intro">
        Every preimage the Preimage pallet currently knows about on Vitreus mainnet, with its
        bytes decoded into a readable call using the chain's own metadata. Preimages whose bytes
        have already been cleared from state (executed long ago, or never requested) show as
        undecoded — their hash and deposit info are still shown.
      </p>
      <input
        className="gov-search"
        placeholder="Search by hash, call (e.g. treasury.spendLocal), or depositor..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="gov-count">
        {filtered.length} of {preimages.length} preimages
      </div>
      <div className="gov-list">
        {filtered.map((p) => {
          const callLabel = p.decoded?.ok
            ? `${p.decoded.section}.${p.decoded.method}`
            : "undecoded";
          return (
            <Row
              key={p.hash}
              summary={
                <div className="gov-row-summary-grid">
                  <span className="gov-call-badge">{callLabel}</span>
                  <span className="gov-mono">{shortHash(p.hash)}</span>
                  <span className={`gov-pill gov-pill-${p.status?.state?.toLowerCase()}`}>
                    {p.status?.state}
                  </span>
                  <span>{p.status?.depositor ? shortAddress(p.status.depositor) : "-"}</span>
                  <span>{p.status?.deposit ? formatAmount(p.status.deposit) : "-"}</span>
                  <span>{p.status?.length ?? "-"} bytes</span>
                </div>
              }
            >
              <div className="gov-field">
                <span className="gov-field-label">Hash</span>
                <span className="gov-mono">{p.hash}</span>
              </div>
              {p.status?.count !== undefined && p.status.count !== null && (
                <div className="gov-field">
                  <span className="gov-field-label">Reference count</span>
                  <span>{p.status.count}</span>
                </div>
              )}
              <DecodedCall decoded={p.decoded} decodeError={p.decodeError} />
            </Row>
          );
        })}
      </div>
    </div>
  );
}
