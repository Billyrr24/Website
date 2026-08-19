import React from "react";
import DecodedCall from "./DecodedCall";
import { shortHash } from "./helpers";

/** Renders a decoded FrameSupportPreimagesBounded<Call> (Inline/Legacy/Lookup). */
export default function BoundedCallView({ bounded }) {
  if (!bounded) return <div className="gov-decode-failed">No proposal data.</div>;
  return (
    <div>
      <div className="gov-field">
        <span className="gov-field-label">Encoding</span>
        <span className={`gov-pill gov-pill-${bounded.means?.toLowerCase()}`}>
          {bounded.means}
        </span>
        {bounded.hash && <span className="gov-mono">{shortHash(bounded.hash)}</span>}
      </div>
      <DecodedCall decoded={bounded.decoded} decodeError={bounded.decodeError} />
    </div>
  );
}
