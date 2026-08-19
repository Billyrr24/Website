# Vitreus governance indexer

A standalone Node.js service that connects to a Vitreus (VTRS) node over
JSON-RPC/WebSocket, indexes everything related to on-chain governance
(Democracy, Preimage, Council, Technical Committee, Treasury, Technical
Committee Treasury, Elections, Bounties), **decodes every call/preimage
using the chain's own metadata**, and writes the results to JSON files that
a small Express API serves. The `vscango.com` governance page
(`/governance`) only ever talks to this API — it never connects to the
chain directly.

## Why a separate server

Decoding preimages requires the chain's SCALE type registry (from
`state_getMetadata`), fetching preimage bytes from storage, and — for
nested calls like `utility.batchAll` or `sudo.sudo` — recursively resolving
inner calls. That's `@polkadot/api` work that belongs server-side, running
continuously, not something a static site can do per page load. This
service does that once, keeps it live, and hands the frontend plain JSON.

## What it does

1. **On startup**, builds a full current-state snapshot: every preimage
   still known to the chain (decoded), every public proposal, every
   referendum (including full history of outcomes — Democracy keeps
   `Finished{approved, end}` for every past referendum index), every open
   Council/Technical Committee motion, treasury proposals/spends,
   elections membership, and bounties.
2. **Live**, it subscribes to finalized blocks and captures every event
   emitted by a governance pallet, decoding it and appending it to an
   activity feed. Any such event also triggers a full snapshot rebuild a
   few seconds later, so derived views (e.g. the preimages list) stay in
   sync.
3. **Optionally**, it can walk the chain block-by-block from a configured
   starting block, looking for historical governance events. This is
   plain RPC (no archive/indexing service assumed) so it's slow — expect
   single-digit-to-low-tens of blocks/sec — but it's resumable
   (checkpointed to `data/backfill-checkpoint.json`) and runs entirely in
   the background without blocking the API. Disabled by default; see
   `BACKFILL_FROM_BLOCK` below. Because old, already-enacted proposals
   typically have their preimage bytes cleared from state, this recovers
   *events* (what happened, when) even for history the live indexer never
   saw — it generally cannot recover the original call bytes for
   proposals whose preimages are already gone.

## Running it

```bash
cd server
cp .env.example .env   # defaults already point at wss://rpc-mainnet.vtrs.io:443
npm install
npm start
```

The API listens on `http://localhost:4000` by default (`PORT` in `.env`).
Point the frontend at it by setting `REACT_APP_GOVERNANCE_API_URL` when
building the site (see the root `README`/`.env` — defaults to
`http://localhost:4000/api`).

This needs to run as a long-lived process somewhere (a small VPS,
Railway/Fly.io/Render, a systemd unit, etc.) — it is not something that
runs on static hosting (Vercel/Netlify/GitHub Pages) alongside the React
build. `npm start` under a process manager (systemd, pm2) is enough; it
reconnects automatically if the RPC connection drops.

## HTTP API

All responses are `{ updatedAt, data }` unless noted.

- `GET /api/status` — chain name, spec version, current block, connection state.
- `GET /api/all` — the full combined snapshot (everything below, in one call).
- `GET /api/preimages` / `GET /api/preimages/:hash`
- `GET /api/public-proposals`
- `GET /api/referenda` / `GET /api/referenda/:index`
- `GET /api/council`
- `GET /api/technical-committee`
- `GET /api/treasury`
- `GET /api/technical-committee-treasury`
- `GET /api/bounties`
- `GET /api/members` — Council/Technical Committee/Elections membership.
- `GET /api/activity?limit=200` — live event feed, newest first, since the
  server started.
- `GET /api/activity-history?limit=200&before=<blockNumber>` — the
  background backfill's event feed, if enabled.

## Configuration (`.env`)

See `.env.example` for the full list with comments — RPC URL, port, CORS,
data directory, and the historical backfill toggle/concurrency.

## Data files

Everything is written to `data/*.json` as `{ updatedAt, data }`, using
atomic write-then-rename so the API/frontend never reads a half-written
file. That directory is safe to delete at any time — it's fully rebuilt
from chain state on the next startup (aside from the backfill checkpoint
and history, which will just resume/re-scan).
