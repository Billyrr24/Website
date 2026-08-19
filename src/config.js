// Base URL of the governance indexer/API server (see /server). Override at
// build time with REACT_APP_GOVERNANCE_API_URL, e.g. when the API is
// deployed separately from the static site.
export const GOVERNANCE_API_URL =
  process.env.REACT_APP_GOVERNANCE_API_URL || "http://localhost:4000/api";
