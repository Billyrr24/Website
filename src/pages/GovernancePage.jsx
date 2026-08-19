import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GOVERNANCE_API_URL } from "../config";
import OverviewTab from "./governance/OverviewTab";
import PreimagesTab from "./governance/PreimagesTab";
import ProposalsTab from "./governance/ProposalsTab";
import ReferendaTab from "./governance/ReferendaTab";
import CollectiveTab from "./governance/CollectiveTab";
import TreasuryTab from "./governance/TreasuryTab";
import BountiesTab from "./governance/BountiesTab";
import MembersTab from "./governance/MembersTab";
import ActivityTab from "./governance/ActivityTab";
import "./GovernancePage.css";

const TABS = [
  "Overview",
  "Preimages",
  "Public Proposals",
  "Referenda",
  "Council",
  "Technical Committee",
  "Treasury",
  "Bounties",
  "Members",
  "Activity",
];

export default function GovernancePage() {
  const [snapshot, setSnapshot] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [lastFetchedAt, setLastFetchedAt] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [snapRes, statusRes] = await Promise.all([
          fetch(`${GOVERNANCE_API_URL}/all`),
          fetch(`${GOVERNANCE_API_URL}/status`),
        ]);
        if (!snapRes.ok) throw new Error(`snapshot HTTP ${snapRes.status}`);
        if (!statusRes.ok) throw new Error(`status HTTP ${statusRes.status}`);
        const snap = await snapRes.json();
        const st = await statusRes.json();
        if (!cancelled) {
          setSnapshot(snap);
          setStatus(st);
          setError(null);
          setLastFetchedAt(new Date());
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    }
    load();
    const interval = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="gov-page">
      <header className="gov-header">
        <div>
          <h1>Vitreus Governance</h1>
          <p className="gov-subtitle">
            Live on-chain governance data for VTRS, decoded and indexed directly from{" "}
            {status?.rpcUrl || "the Vitreus mainnet RPC"}.
          </p>
        </div>
        <Link to="/" className="gov-home-link">
          ← Home
        </Link>
      </header>

      {error && (
        <div className="gov-decode-failed gov-connection-error">
          Couldn't reach the governance API at {GOVERNANCE_API_URL}: {error}. Make sure the
          indexer server (see /server) is running and reachable.
        </div>
      )}

      <nav className="gov-tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`gov-tab-btn ${tab === t ? "gov-tab-btn-active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </nav>

      <main className="gov-content">
        {!snapshot && !error && <div className="gov-loading">Loading governance data…</div>}
        {snapshot && tab === "Overview" && <OverviewTab snapshot={snapshot} status={status} />}
        {snapshot && tab === "Preimages" && <PreimagesTab preimages={snapshot.preimages} />}
        {snapshot && tab === "Public Proposals" && (
          <ProposalsTab proposals={snapshot.publicProposals} />
        )}
        {snapshot && tab === "Referenda" && <ReferendaTab referenda={snapshot.referenda} />}
        {snapshot && tab === "Council" && (
          <CollectiveTab
            title="Council"
            description="Open Council motions awaiting a vote, with the full call each motion would execute."
            proposals={snapshot.council}
          />
        )}
        {snapshot && tab === "Technical Committee" && (
          <CollectiveTab
            title="Technical Committee"
            description="Open Technical Committee motions (fast-tracking, emergency cancellation, etc.)."
            proposals={snapshot.technicalCommittee}
          />
        )}
        {snapshot && tab === "Treasury" && (
          <>
            <TreasuryTab title="Treasury" treasury={snapshot.treasury} />
            <TreasuryTab
              title="Technical Committee Treasury"
              treasury={snapshot.technicalCommitteeTreasury}
            />
          </>
        )}
        {snapshot && tab === "Bounties" && <BountiesTab bounties={snapshot.bounties} />}
        {snapshot && tab === "Members" && <MembersTab members={snapshot.members} />}
        {tab === "Activity" && <ActivityTab />}
      </main>

      {snapshot && (
        <footer className="gov-footer">
          Snapshot last refreshed {lastFetchedAt ? lastFetchedAt.toLocaleString() : "-"} at block{" "}
          {snapshot.chain.blockNumber.toLocaleString()}.
        </footer>
      )}
    </div>
  );
}
