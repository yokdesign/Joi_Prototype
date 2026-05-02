import { startWebSocketServer } from "./websocket/server.js";
import { resolvePhase1Mode } from "./config/phase1.js";

const port = Number(process.env.PORT ?? 8891);
const mode = resolvePhase1Mode(process.env.MODE);
process.env.MODE = mode;

console.log(`[Joi Phase1] booting in ${mode} mode on port ${port}`);
startWebSocketServer(port);
