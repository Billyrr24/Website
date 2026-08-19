import { u8aToHex, hexToU8a, u8aToU8a } from "@polkadot/util";

const ZERO_HASH =
  "0x0000000000000000000000000000000000000000000000000000000000000000".slice(
    0,
    66
  );

/**
 * Decode raw call bytes (as noted in a Preimage, or embedded inline in a
 * Bounded<Call>) into a structured, human-readable description using the
 * chain's own on-chain metadata. Works for any pallet/call, including
 * arbitrarily nested calls (utility.batch, sudo.sudo, scheduler.schedule,
 * proxy.proxy, ...) because polkadot-js resolves those recursively from
 * the runtime's type registry.
 */
export function decodeCallBytes(api, bytesLike) {
  const bytes = u8aToU8a(bytesLike);
  const raw = u8aToHex(bytes);
  try {
    const call = api.registry.createType("Call", bytes);
    // createType does not throw on trailing/garbage bytes for some codecs,
    // so cross-check the re-encoded length to catch bad decodes.
    const reEncoded = call.toU8a();
    if (reEncoded.length !== bytes.length) {
      throw new Error(
        `decoded call re-encodes to ${reEncoded.length} bytes, expected ${bytes.length} (likely not a valid Call)`
      );
    }
    const human = call.toHuman();
    return {
      ok: true,
      section: call.section,
      method: call.method,
      callIndex: u8aToHex(call.callIndex),
      docs: (call.meta?.docs || []).map((d) => d.toString()),
      args: human.args,
      raw,
      byteLength: bytes.length,
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || String(err),
      raw,
      byteLength: bytes.length,
    };
  }
}

/**
 * Look up the raw bytes for a noted preimage, trying the modern
 * Preimage.PreimageFor map first and falling back to whatever length was
 * recorded in status, since the storage key is keyed by (hash, len).
 */
export async function fetchPreimageBytes(api, hash, len) {
  const hashHex = hash.toString();
  if (hashHex === ZERO_HASH) return null;

  const tryLens = [];
  if (len !== undefined && len !== null) tryLens.push(Number(len));

  for (const l of tryLens) {
    try {
      const opt = await api.query.preimage.preimageFor([hashHex, l]);
      if (opt.isSome) return opt.unwrap().toU8a(true);
    } catch {
      // fall through to next strategy
    }
  }
  return null;
}

/**
 * Normalize a Preimage RequestStatus (Unrequested/Requested) value, whether
 * it came from the legacy `statusFor` map or the current
 * `requestStatusFor` map, into a flat, front-end-friendly shape.
 */
export function normalizePreimageStatus(statusHuman) {
  if (!statusHuman) return { state: "Unknown" };
  if (statusHuman.Unrequested) {
    const u = statusHuman.Unrequested;
    const ticket = u.ticket || u.deposit;
    return {
      state: "Unrequested",
      depositor: ticket ? ticket[0] : null,
      deposit: ticket ? String(ticket[1]).replace(/,/g, "") : null,
      length: u.len != null ? Number(String(u.len).replace(/,/g, "")) : null,
    };
  }
  if (statusHuman.Requested) {
    const r = statusHuman.Requested;
    const ticket = r.maybeTicket || r.deposit;
    return {
      state: "Requested",
      depositor: ticket ? ticket[0] : null,
      deposit: ticket ? String(ticket[1]).replace(/,/g, "") : null,
      count: r.count != null ? Number(String(r.count).replace(/,/g, "")) : null,
      length:
        r.maybeLen != null && r.maybeLen !== null
          ? Number(String(r.maybeLen).replace(/,/g, ""))
          : null,
    };
  }
  return { state: Object.keys(statusHuman)[0] || "Unknown" };
}

/**
 * Decode a `FrameSupportPreimagesBounded<Call>` value (used by
 * Democracy referenda/external proposals) into a fully resolved call,
 * fetching the underlying preimage bytes from chain storage when the
 * call isn't inlined.
 */
export async function decodeBoundedCall(api, bounded) {
  if (!bounded) return null;
  const variant = bounded.type; // 'Inline' | 'Legacy' | 'Lookup'
  const value = bounded.value;

  if (variant === "Inline") {
    const bytes = value.toU8a(true);
    return { means: "Inline", hash: null, length: bytes.length, decoded: decodeCallBytes(api, bytes) };
  }

  if (variant === "Legacy") {
    const hash = value.toHex ? value.toHex() : value.hash?.toHex();
    const bytes = await fetchPreimageBytes(api, hash);
    if (!bytes) {
      return {
        means: "Legacy",
        hash,
        length: null,
        decoded: null,
        decodeError: "preimage not available on-chain (already cleared, or not yet noted)",
      };
    }
    return {
      means: "Legacy",
      hash,
      length: bytes.length,
      decoded: decodeCallBytes(api, bytes),
    };
  }

  if (variant === "Lookup") {
    const hash = value.hash.toHex();
    const len = Number(value.len.toString());
    const bytes = await fetchPreimageBytes(api, hash, len);
    if (!bytes) {
      return {
        means: "Lookup",
        hash,
        length: len,
        decoded: null,
        decodeError: "preimage not available on-chain (already cleared, or not yet noted)",
      };
    }
    return {
      means: "Lookup",
      hash,
      length: bytes.length,
      decoded: decodeCallBytes(api, bytes),
    };
  }

  return { means: variant || "Unknown", hash: null, length: null, decoded: null };
}

export function hexPreview(hex, max = 8) {
  if (!hex) return hex;
  const clean = hex.replace(/^0x/, "");
  if (clean.length <= max * 2) return hex;
  return `0x${clean.slice(0, max)}…${clean.slice(-max)}`;
}
