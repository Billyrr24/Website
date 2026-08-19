import React, { useEffect, useState } from "react";
import { GOVERNANCE_API_URL } from "../../config";
import { formatBlock, formatTimestamp } from "./helpers";

export default function ActivityTab() {
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`${GOVERNANCE_API_URL}/activity?limit=300`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) setActivity(json.data || []);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    }
    load();
    const interval = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div>
      <p className="gov-tab-intro">
        Live feed of governance events observed by the indexer since it started running,
        newest first. This is populated in real time as the server subscribes to finalized
        blocks - it is not a full history back to genesis (see the server's optional
        background backfill for that).
      </p>
      {error && <div className="gov-decode-failed">Failed to load activity feed: {error}</div>}
      <div className="gov-count">{activity.length} recent events</div>
      <div className="gov-list">
        {activity.map((e, i) => (
          <div className="gov-activity-row" key={`${e.blockHash}-${e.eventIndex}-${i}`}>
            <span className="gov-call-badge">
              {e.section}.{e.method}
            </span>
            <span>block {formatBlock(e.block)}</span>
            <span>{formatTimestamp(e.timestamp)}</span>
            <span className="gov-mono">{JSON.stringify(e.data)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
