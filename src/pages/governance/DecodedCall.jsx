import React, { useState } from "react";

function isHex(v) {
  return typeof v === "string" && /^0x[0-9a-fA-F]*$/.test(v);
}

function isNestedCall(v) {
  return (
    v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    typeof v.section === "string" &&
    typeof v.method === "string" &&
    "args" in v
  );
}

function ArgValue({ value }) {
  if (value === null || value === undefined) {
    return <span className="gov-null">null</span>;
  }
  if (isNestedCall(value)) {
    return <NestedCallBlock call={value} />;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="gov-null">[]</span>;
    return (
      <div className="gov-array">
        {value.map((item, i) => (
          <div className="gov-array-item" key={i}>
            <span className="gov-array-index">[{i}]</span>
            <ArgValue value={item} />
          </div>
        ))}
      </div>
    );
  }
  if (typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length === 0) return <span className="gov-null">{"{}"}</span>;
    return (
      <div className="gov-object">
        {keys.map((k) => (
          <div className="gov-kv" key={k}>
            <span className="gov-key">{k}</span>
            <ArgValue value={value[k]} />
          </div>
        ))}
      </div>
    );
  }
  const str = String(value);
  return <span className={isHex(str) ? "gov-hex" : "gov-scalar"}>{str}</span>;
}

function NestedCallBlock({ call }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="gov-nested-call">
      <button className="gov-nested-call-header" onClick={() => setOpen((o) => !o)}>
        <span className="gov-call-badge">
          {call.section}.{call.method}
        </span>
        <span className="gov-toggle">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="gov-nested-call-body">
          <ArgValue value={call.args} />
        </div>
      )}
    </div>
  );
}

/**
 * Renders the output of the server's generic call decoder:
 * { ok, section, method, callIndex, docs, args, raw, byteLength } on
 * success, or { ok: false, error, raw } on failure.
 */
export default function DecodedCall({ decoded, decodeError }) {
  const [showRaw, setShowRaw] = useState(false);

  if (!decoded) {
    return (
      <div className="gov-decode-failed">
        {decodeError || "Not decoded (no preimage bytes available on-chain)."}
      </div>
    );
  }

  if (!decoded.ok) {
    return (
      <div className="gov-decode-failed">
        Failed to decode: {decoded.error}
        <div className="gov-raw-fallback">{decoded.raw}</div>
      </div>
    );
  }

  return (
    <div className="gov-decoded-call">
      <div className="gov-call-header">
        <span className="gov-call-badge gov-call-badge-top">
          {decoded.section}.{decoded.method}
        </span>
        <button className="gov-link-btn" onClick={() => setShowRaw((s) => !s)}>
          {showRaw ? "hide raw" : "show raw"}
        </button>
      </div>
      {decoded.docs && decoded.docs.length > 0 && (
        <div className="gov-docs">{decoded.docs.join(" ")}</div>
      )}
      {showRaw && (
        <div className="gov-raw-block">
          <div>callIndex: {decoded.callIndex}</div>
          <div>bytes ({decoded.byteLength}): {decoded.raw}</div>
        </div>
      )}
      <ArgValue value={decoded.args} />
    </div>
  );
}
