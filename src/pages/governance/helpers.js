export const TOKEN_DECIMALS = 18;
export const TOKEN_SYMBOL = "VTRS";

export function shortHash(hash, lead = 8, tail = 6) {
  if (!hash) return "";
  if (hash.length <= lead + tail + 3) return hash;
  return `${hash.slice(0, lead)}…${hash.slice(-tail)}`;
}

export function shortAddress(addr) {
  return shortHash(addr, 6, 4);
}

export function formatAmount(raw) {
  if (raw === null || raw === undefined) return "-";
  const digits = String(raw).replace(/,/g, "");
  if (!/^\d+$/.test(digits)) return String(raw);
  try {
    const value = BigInt(digits);
    const base = 10n ** BigInt(TOKEN_DECIMALS);
    const whole = value / base;
    const frac = value % base;
    // Small amounts (e.g. preimage deposits) round to 0.0000 at 4dp, so show
    // more precision whenever the whole part is zero.
    const precision = whole === 0n && value > 0n ? 8 : 4;
    const fracStr = frac.toString().padStart(TOKEN_DECIMALS, "0").slice(0, precision);
    const wholeStr = whole.toLocaleString("en-US");
    return `${wholeStr}.${fracStr} ${TOKEN_SYMBOL}`;
  } catch {
    return digits;
  }
}

export function formatBlock(n) {
  if (n === null || n === undefined) return "-";
  return Number(n).toLocaleString("en-US");
}

export function formatTimestamp(ms) {
  if (!ms) return "-";
  try {
    return new Date(Number(ms)).toLocaleString();
  } catch {
    return String(ms);
  }
}
