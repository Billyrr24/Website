import {
  decodeBoundedCall,
  decodeCallBytes,
  fetchPreimageBytes,
  normalizePreimageStatus,
} from "../decode.js";
import { writeJson } from "../store.js";

const ZERO_HASH =
  "0x0000000000000000000000000000000000000000000000000000000000000000".slice(
    0,
    66
  );

async function buildPreimages(api) {
  const [requestEntries, legacyEntries] = await Promise.all([
    api.query.preimage.requestStatusFor.entries(),
    api.query.preimage.statusFor.entries(),
  ]);

  const byHash = new Map();
  for (const [key, val] of requestEntries) {
    byHash.set(key.args[0].toString(), val.toHuman());
  }
  for (const [key, val] of legacyEntries) {
    const hash = key.args[0].toString();
    if (!byHash.has(hash)) byHash.set(hash, val.toHuman());
  }

  const results = [];
  for (const [hash, statusHuman] of byHash.entries()) {
    if (hash === ZERO_HASH) continue;
    const status = normalizePreimageStatus(statusHuman);
    let decoded = null;
    let decodeError = null;
    const bytes = await fetchPreimageBytes(api, hash, status.length);
    if (bytes) {
      decoded = decodeCallBytes(api, bytes);
    } else {
      decodeError = "preimage bytes not stored on-chain (unrequested/unnoted, or already cleared after enactment)";
    }
    results.push({ hash, status, decoded, decodeError });
  }

  results.sort((a, b) => a.hash.localeCompare(b.hash));
  return results;
}

async function buildPublicProposals(api) {
  const props = await api.query.democracy.publicProps();
  const out = [];
  for (const entry of props) {
    const [index, bounded, proposer] = entry;
    const depositOpt = await api.query.democracy.depositOf(index);
    let deposit = null;
    if (depositOpt.isSome) {
      const [seconds, amount] = depositOpt.unwrap();
      deposit = {
        amount: amount.toString(),
        seconders: seconds.map((s) => s.toString()),
      };
    }
    const proposal = await decodeBoundedCall(api, bounded);
    out.push({
      index: Number(index.toString()),
      proposer: proposer.toString(),
      proposal,
      deposit,
    });
  }
  return out.sort((a, b) => b.index - a.index);
}

async function buildReferenda(api) {
  const count = Number((await api.query.democracy.referendumCount()).toString());
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const info = await api.query.democracy.referendumInfoOf(i);
    if (info.isNone) continue;
    const inner = info.unwrap();
    if (inner.isOngoing) {
      const status = inner.asOngoing;
      const proposal = await decodeBoundedCall(api, status.proposal);
      out.push({
        index: i,
        state: "Ongoing",
        end: Number(status.end.toString()),
        threshold: status.threshold.type,
        delay: Number(status.delay.toString()),
        tally: {
          ayes: status.tally.ayes.toString(),
          nays: status.tally.nays.toString(),
          turnout: status.tally.turnout.toString(),
        },
        proposal,
      });
    } else if (inner.isFinished) {
      const status = inner.asFinished;
      out.push({
        index: i,
        state: "Finished",
        approved: status.approved.isTrue,
        end: Number(status.end.toString()),
        proposal: null,
      });
    }
  }
  return out;
}

async function buildCollective(api, section) {
  const hashes = await api.query[section].proposals();
  const out = [];
  for (const hash of hashes) {
    const [callOpt, votingOpt] = await Promise.all([
      api.query[section].proposalOf(hash),
      api.query[section].voting(hash),
    ]);
    let decoded = null;
    if (callOpt.isSome) {
      const call = callOpt.unwrap();
      decoded = decodeCallBytes(api, call.toU8a());
    }
    let voting = null;
    if (votingOpt.isSome) {
      const v = votingOpt.unwrap();
      voting = {
        index: Number(v.index.toString()),
        threshold: Number(v.threshold.toString()),
        ayes: v.ayes.map((a) => a.toString()),
        nays: v.nays.map((a) => a.toString()),
        end: Number(v.end.toString()),
      };
    }
    out.push({ hash: hash.toString(), decoded, voting });
  }
  return out;
}

async function buildMembers(api) {
  const [council, technicalCommittee, technicalMembership, elections] = await Promise.all([
    api.query.council.members(),
    api.query.technicalCommittee.members(),
    api.query.technicalMembership.members(),
    api.query.elections.members(),
  ]);
  const [runnersUp, candidates] = await Promise.all([
    api.query.elections.runnersUp(),
    api.query.elections.candidates(),
  ]);
  return {
    council: council.map((a) => a.toString()),
    technicalCommittee: technicalCommittee.map((a) => a.toString()),
    technicalMembership: technicalMembership.map((a) => a.toString()),
    electionsCouncil: elections.toHuman(),
    electionsRunnersUp: runnersUp.toHuman(),
    electionsCandidates: candidates.toHuman(),
  };
}

async function buildTreasury(api, section) {
  const [proposalEntries, approvalsRaw, spendEntries, spendCount] = await Promise.all([
    api.query[section].proposals.entries(),
    api.query[section].approvals(),
    api.query[section].spends.entries(),
    api.query[section].spendCount(),
  ]);

  const proposals = proposalEntries.map(([key, val]) => {
    const id = Number(key.args[0].toString());
    const p = val.unwrap();
    return {
      id,
      proposer: p.proposer.toString(),
      value: p.value.toString(),
      beneficiary: p.beneficiary.toString(),
      bond: p.bond.toString(),
    };
  });
  proposals.sort((a, b) => b.id - a.id);

  const spends = spendEntries.map(([key, val]) => {
    const id = Number(key.args[0].toString());
    return { id, ...val.unwrap().toHuman() };
  });
  spends.sort((a, b) => b.id - a.id);

  return {
    approvals: approvalsRaw.map((a) => Number(a.toString())),
    spendCount: Number(spendCount.toString()),
    proposals,
    spends,
  };
}

async function buildBounties(api) {
  const [entries, descriptions] = await Promise.all([
    api.query.bounties.bounties.entries(),
    api.query.bounties.bountyDescriptions.entries(),
  ]);
  const descByIndex = new Map();
  for (const [key, val] of descriptions) {
    const id = Number(key.args[0].toString());
    descByIndex.set(id, Buffer.from(val.unwrap().toU8a(true)).toString("utf8"));
  }
  const bounties = entries.map(([key, val]) => {
    const id = Number(key.args[0].toString());
    return { id, description: descByIndex.get(id) || null, ...val.unwrap().toHuman() };
  });
  bounties.sort((a, b) => b.id - a.id);
  return bounties;
}

export async function buildFullSnapshot(api) {
  const [
    preimages,
    publicProposals,
    referenda,
    council,
    technicalCommittee,
    members,
    treasury,
    technicalCommitteeTreasury,
    bounties,
    chainHead,
  ] = await Promise.all([
    buildPreimages(api),
    buildPublicProposals(api),
    buildReferenda(api),
    buildCollective(api, "council"),
    buildCollective(api, "technicalCommittee"),
    buildMembers(api),
    buildTreasury(api, "treasury"),
    buildTreasury(api, "technicalCommitteeTreasury"),
    buildBounties(api),
    api.rpc.chain.getHeader(),
  ]);

  const snapshot = {
    chain: {
      name: (await api.rpc.system.chain()).toString(),
      specName: api.runtimeVersion.specName.toString(),
      specVersion: api.runtimeVersion.specVersion.toNumber(),
      blockNumber: Number(chainHead.number.toString()),
    },
    preimages,
    publicProposals,
    referenda,
    council,
    technicalCommittee,
    members,
    treasury,
    technicalCommitteeTreasury,
    bounties,
  };

  await Promise.all([
    writeJson("preimages", preimages),
    writeJson("public-proposals", publicProposals),
    writeJson("referenda", referenda),
    writeJson("council", council),
    writeJson("technical-committee", technicalCommittee),
    writeJson("members", members),
    writeJson("treasury", treasury),
    writeJson("technical-committee-treasury", technicalCommitteeTreasury),
    writeJson("bounties", bounties),
    writeJson("snapshot", snapshot),
  ]);

  return snapshot;
}
