import { ApiPromise, WsProvider } from "@polkadot/api";
import { config } from "./config.js";

let apiPromise = null;

export function getApi() {
  if (!apiPromise) {
    const provider = new WsProvider(config.rpcUrl, 2500);
    provider.on("error", (err) => {
      console.error(`[chain] provider error: ${err?.message || err}`);
    });
    provider.on("disconnected", () => {
      console.warn("[chain] disconnected, WsProvider will auto-reconnect");
    });
    apiPromise = ApiPromise.create({ provider, throwOnConnect: true });
  }
  return apiPromise;
}

export async function waitReady() {
  const api = await getApi();
  await api.isReady;
  return api;
}
