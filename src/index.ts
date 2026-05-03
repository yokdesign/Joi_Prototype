import { startWebSocketServer } from "./websocket/server.js";
import { resolvePhase1Mode } from "./config/phase1.js";
import { resolveProviderMode, resolveProviders } from "./providers/providerFactory.js";

const port = Number(process.env.PORT ?? 8891);
const mode = resolvePhase1Mode(process.env.MODE);
process.env.MODE = mode;

const providerMode = resolveProviderMode();
const providers = resolveProviders(providerMode);

console.log(`[Joi] booting in ${mode} mode, providers=${providerMode}, port=${port}`);
startWebSocketServer({ port, providers });
