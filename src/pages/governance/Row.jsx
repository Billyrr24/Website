import React, { useState } from "react";

export default function Row({ summary, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="gov-row">
      <button className="gov-row-summary" onClick={() => setOpen((o) => !o)}>
        {summary}
        <span className="gov-toggle">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="gov-row-body">{children}</div>}
    </div>
  );
}
