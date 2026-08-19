import React from "react";
import { shortAddress } from "./helpers";

function AddressList({ addresses }) {
  if (!addresses || addresses.length === 0) return <div className="gov-empty">none</div>;
  return (
    <div className="gov-address-list">
      {addresses.map((a) => (
        <span key={a} className="gov-mono gov-address-chip" title={a}>
          {shortAddress(a)}
        </span>
      ))}
    </div>
  );
}

export default function MembersTab({ members }) {
  if (!members) return null;
  return (
    <div>
      <div className="gov-subheading">Council</div>
      <AddressList addresses={members.council} />

      <div className="gov-subheading">Technical Committee</div>
      <AddressList addresses={members.technicalCommittee} />

      <div className="gov-subheading">Technical Membership</div>
      <AddressList addresses={members.technicalMembership} />

      <div className="gov-subheading">Elections — seated council members</div>
      <pre className="gov-raw-block">{JSON.stringify(members.electionsCouncil, null, 2)}</pre>

      <div className="gov-subheading">Elections — runners up</div>
      <pre className="gov-raw-block">{JSON.stringify(members.electionsRunnersUp, null, 2)}</pre>

      <div className="gov-subheading">Elections — candidates</div>
      <pre className="gov-raw-block">{JSON.stringify(members.electionsCandidates, null, 2)}</pre>
    </div>
  );
}
