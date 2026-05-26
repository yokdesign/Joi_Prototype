# Apple Bridge Minimal Emitter

> Demo-only Node.js CLI for emitting `RoadshowSignal v1` envelopes from a
> MacBook Pro to the Joi VPS via the DEC-063 HTTP ingest bridge.
>
> Status: **demo-only**. No production claim. No real sensor surface.

---

## 1. Purpose

This tool exists for one reason: during the scripted roadshow demo, the
operator (running a laptop next to the audience) needs to push a small
number of *manually chosen, structured, low-dimensional* multimodal signals
into the live Joi runtime running on the VPS, so that the Debug Console
visibly reacts. It is a "specified consumer" of the DEC-063 HTTP ingest
bridge defined in [Doc 43 v0.2 §9.A](../../Docs/43_Roadshow_Multimodal_Signal_Contract.md).

It is **not** a sensor, not a capture pipeline, not a perception stack,
not an inference runtime. It just types five fixed JSON payloads at the
existing `POST /api/dev/roadshow/signal` endpoint.

The five scenarios are byte-frozen against the simulator presets in
[`public/roadshow-simulator.js`](../../public/roadshow-simulator.js)
(`SCENARIO_PRESETS`), so the Mac and the in-browser simulator emit
identical structured envelopes for the same scenario name.

---

## 2. Non-goals

This tool is intentionally *not* any of the following:

- A real-time perception system.
- A camera client. The CLI never opens a camera surface.
- A microphone client. The CLI never opens a microphone surface.
- An Apple-platform native integration. No native sensor framework, no
  on-device inference framework, no peripheral framework, no health-data
  framework. No native Swift / Objective-C component. No Xcode build.
- An LLM client. No vendor SDK is loaded. No model API endpoint is
  contacted. The CLI cannot generate text.
- A protocol extension. It does not alter the WebSocket envelope,
  `ServerMessage`, `ClientMessage`, the Unity-facing contract, or the
  `RoadshowSignal v1` schema. It only POSTs JSON that already conforms
  to that schema.
- A persistence layer. The CLI writes nothing to disk other than stdout
  log lines.

If a future feature needs any of the above, it requires its own DEC and
its own implementation. **This tool stays minimal on purpose.**

---

## 3. Files

```
tools/apple-bridge/
├── apple_bridge_emitter.mjs    # Node.js ESM single-file emitter (zero deps)
├── scenarios.json               # Static snapshot of the 5 Doc 43 §8 scenarios
└── README.md                    # This file
```

The emitter is zero-dependency: it only uses Node built-ins
(`node:http`, `node:https`, `node:fs`, `node:readline`, `node:path`,
`node:url`, `node:buffer`). No `npm install` step. No `package.json`
modification. Tested against Node 18 LTS and Node 20 LTS.

---

## 4. Network setup

The DEC-063 ingest bridge is **local-only by default**. The Origin policy
accepts only `localhost`, `127.0.0.1`, and `::1` (and missing Origin).
A direct hit from the laptop to the VPS public hostname is rejected with
`403 origin not allowed (DEC-063 v1 default-deny)`.

The expected topology is an SSH tunnel:

```
+-------------------+        SSH tunnel        +-------------------+
|   MacBook Pro     |                          |       VPS         |
|                   |  ssh -N -L 7777:         |                   |
|  apple_bridge_    |    127.0.0.1:<vps-port>  |  Joi server       |
|  emitter.mjs      |    <user>@<vps-host>     |  (HIMO Core +     |
|                   |                          |   Debug Console)  |
|  POST 127.0.0.1:  | <----------------------> |  127.0.0.1:       |
|       7777        |                          |  <vps-port>       |
+-------------------+                          +-------------------+
```

### 4.1 Bring the tunnel up

On the Mac, run (in one terminal):

```bash
ssh -N -L 7777:127.0.0.1:<vps-port> <user>@<vps-host>
```

Replace `<vps-port>` with the port the Joi server is listening on inside
the VPS (typically the same port chosen in your VPS systemd unit /
process manager). Replace `<user>` and `<vps-host>` with your VPS login.

Keep this terminal open for the entire demo. If the SSH session drops,
the tunnel drops, and the emitter will see `ECONNREFUSED`.

### 4.2 Enable the server-side feature flag

On the VPS, before starting the Joi server:

```bash
export JOI_ROADSHOW_INGEST_ENABLED=true
```

Only the literal string `"true"` enables the bridge (DEC-063). Restart the
Joi server after exporting the variable.

### 4.3 Browser side (optional, for visual verification)

In the same SSH tunnel session, you can also forward the Debug Console:

```bash
ssh -N -L 7777:127.0.0.1:<vps-port> <user>@<vps-host>
# then open http://127.0.0.1:7777/debug.html in Safari / Chrome on the Mac
```

In the Debug Console, switch the signal-source selector to `apple_bridge`
and enable the Roadshow Panel (via the existing flag toggle). The Mac
emitter does not need the browser to be open; it is only used for
visual confirmation during the demo.

---

## 5. Preflight

Before showing the demo to anyone, run:

```bash
node tools/apple-bridge/apple_bridge_emitter.mjs preflight
```

This command is **not read-only**: it performs GET checks, sends a
malformed `POST {}` feature-flag probe, and sends an `approach_screen`
canary signal. Use `validate <scenario>` or `send <scenario> --dry-run`
when you need a zero-network local check.

The preflight runs seven sequential checks against the local tunnel end
(`127.0.0.1:7777` by default):

| Step | What it checks                          | Pass criterion                                                |
| :--: | :-------------------------------------- | :------------------------------------------------------------ |
| 1/7  | Tunnel reachable                        | `GET /api/dev/roadshow/latest` returns 200 or 403             |
| 2/7  | Feature flag is on                      | `POST {}` returns 400 (schema), not 403 (flag off)            |
| 3/7  | Origin policy is local-only             | No Origin header sent; tunnel terminates at `127.0.0.1`       |
| 4/7  | End-to-end schema accepted              | `POST approach_screen` returns 202                            |
| 5/7  | History ringbuf observed the canary     | `GET /history` lists a `source = apple_bridge` signal         |
| 6/7  | Body cap                                | Canary serialized size < 8 KiB                                |
| 7/7  | Console reminder                        | Manual: open Debug Console, switch source, enable Roadshow    |

If any step fails, the script prints a one-line diagnosis followed by a
remediation hint. Common failures:

- **Step 1 ECONNREFUSED** — the SSH tunnel is not up; re-run the `ssh -N -L`
  command in section 4.1.
- **Step 2 403 flag off** — `JOI_ROADSHOW_INGEST_ENABLED` is not exported
  on the VPS or the Joi server was started before the variable was set;
  see section 4.2.
- **Step 4 400 schema** — the server has a stricter validator than this
  build of the emitter; check that `scenarios.json` matches the current
  `RoadshowSignal v1` enums.

A green preflight does **not** prove that the live demo will work; it only
proves that the wire path and contract are sound. Always rehearse the
demo end-to-end before showing it.

---

## 6. Send commands

### 6.0 Local validate / dry-run (no network)

Before sending a live signal, validate the payload locally:

```bash
node tools/apple-bridge/apple_bridge_emitter.mjs validate approach_screen
node tools/apple-bridge/apple_bridge_emitter.mjs send approach_screen --dry-run \
  --host 127.0.0.1 --port 7777 --timeout-ms 5000
```

Both forms build the same `RoadshowSignal v1` envelope, run client-side
validation, print a sanitized preview, target URL, endpoint, scenario
name, and payload byte size, then exit before any HTTP request is made.
They do not require the SSH tunnel or the VPS runtime to be up.

### 6.1 Single scenario

```bash
node tools/apple-bridge/apple_bridge_emitter.mjs send approach_screen
node tools/apple-bridge/apple_bridge_emitter.mjs send long_silence
node tools/apple-bridge/apple_bridge_emitter.mjs send fast_speech
node tools/apple-bridge/apple_bridge_emitter.mjs send fragile_memory
node tools/apple-bridge/apple_bridge_emitter.mjs send leaving_frame
```

Each call POSTs one envelope. On success the emitter prints something
like:

```
[ok 202] approach_screen · proximity=near · interactionState=seeking_closeness · confidence=1 · 198B
```

### 6.2 Burst all five

```bash
node tools/apple-bridge/apple_bridge_emitter.mjs burst
```

The five scenarios are POSTed in fixed order with ~250 ms spacing. Use
this during the demo as a quick "show every state" cue.

### 6.3 Interactive menu

```bash
node tools/apple-bridge/apple_bridge_emitter.mjs menu
```

This opens a small numbered picker:

```
  [1] approach_screen    · 走近屏幕
  [2] long_silence       · 长沉默
  [3] fast_speech        · 快速说话
  [4] fragile_memory     · 脆弱记忆
  [5] leaving_frame      · 离开画面
  [a] burst all 5
  [p] preflight check
  [q] quit
```

After each accepted send, the menu briefly queries `/latest` and prints
the signal it observed, so the operator can confirm the round-trip
without alt-tabbing to the browser.

### 6.4 Overriding the target

Network-targeted commands accept these target flags; `--dry-run` is only
valid with `send <scenario>`:

| Flag             | Default       | Meaning                                       |
| :--------------- | :------------ | :-------------------------------------------- |
| `--host <h>`     | `127.0.0.1`   | Tunnel-side hostname                          |
| `--port <p>`     | `7777`        | Tunnel-side port                              |
| `--scheme <s>`   | `http`        | `http` or `https`                             |
| `--session <id>` | (none)        | Opaque `sessionId` echoed on every send       |
| `--turn <id>`    | (none)        | Opaque `turnId` echoed on every send          |
| `--timeout-ms <n>` | `5000`      | Per-request timeout                           |
| `--dry-run`      | `false`       | With `send`: validate and preview locally; no network |

Example:

```bash
node tools/apple-bridge/apple_bridge_emitter.mjs preflight \
  --host 127.0.0.1 --port 7777 --timeout-ms 3000
```

---

## 7. Troubleshooting

| Symptom                              | Likely cause                                   | Action                                                          |
| :----------------------------------- | :--------------------------------------------- | :-------------------------------------------------------------- |
| `[err ECONNREFUSED]`                 | SSH tunnel not up                              | Re-run `ssh -N -L 7777:127.0.0.1:<vps-port> <user>@<vps-host>`  |
| `[err timeout]`                      | Tunnel pointing at the wrong remote port, or VPS process is hung | Verify `<vps-port>` matches the Joi server listen port; restart the Joi server on the VPS |
| `[err 403] feature flag off`         | `JOI_ROADSHOW_INGEST_ENABLED` not `"true"`     | `export JOI_ROADSHOW_INGEST_ENABLED=true`, restart Joi server   |
| `[err 403] origin rejected`          | Direct hit at the public VPS hostname          | Always go through the tunnel so the request hits `127.0.0.1`    |
| `[err 404]`                          | VPS is running an older build without DEC-063  | Deploy a build that includes `src/roadshow/roadshowHttpHandlers.ts` |
| `[err 405]`                          | Wrong HTTP method (very unlikely from the CLI) | File a bug; the CLI hard-codes `POST` for `/signal`             |
| `[err 413]`                          | Custom `--session` / `--turn` strings too long | Use shorter opaque IDs; combined body must stay under 8 KiB     |
| `[err 415]`                          | Some proxy stripped `Content-Type`             | Avoid running through a transformative proxy; tunnel directly   |
| `[err 400] schema violation`         | Server enum tightened, or stale `scenarios.json` | Re-pull from `main`; ensure the emitter and server are on the same baseline |
| `[err pre-send] ...`                 | Local validation rejected the payload          | Re-read the printed reasons; usually a stale `scenarios.json`   |
| `[startup self-test FAIL]`           | `scenarios.json` got out of sync               | Restore `scenarios.json` from git, or re-run preflight after pull |

If a failure is not in this table, capture the exact line and check the
VPS server logs around the same timestamp. The DEC-063 handlers log the
rejection reason at the same level as the response body.

---

## 8. What this tool will *not* do

The following are out of scope and must remain out of scope unless a new
DEC explicitly authorises them:

- **Forbidden raw multimodal content.** The DEC-062 / Doc 43 §4 forbidden
  raw-key set is enforced server-side at the validator. This emitter also
  enforces a **positive allowlist** on the client side as defence in
  depth: only the 12 keys declared in the `RoadshowSignal v1` interface
  can ever appear in a payload. Anything else is rejected before bytes
  hit the wire.
- **No camera capture.** The CLI never invokes browser, Node, or Apple
  capture surfaces.
- **No microphone capture.** Same as above.
- **No physiological capture.** No heart rate, no galvanic skin response,
  no respiration, no eye-tracking signal. The `RoadshowSignal v1` schema
  only carries closed enums and a bounded confidence number.
- **No vendor SDK.** No model API endpoint is contacted. The CLI cannot
  generate, summarise, or label anything.
- **No production claim.** This tool exists for the scripted demo only.
  Do not depend on it from any production code path.

If any of the above changes, please reopen a DEC discussion before
modifying the emitter.

---

## 9. Cross-references

- [Doc 43 — Roadshow Multimodal Signal Contract](../../Docs/43_Roadshow_Multimodal_Signal_Contract.md) — schema, forbidden keys, scenario presets, HTTP ingest bridge.
- [Doc 44 — Roadshow Demo Runbook + Apple Bridge Preflight Checklist](../../Docs/44_Roadshow_Demo_Runbook_and_Apple_Bridge_Preflight.md) — full operator runbook.
- [DECISION_LOG.md](../../DECISION_LOG.md) — DEC-062 (signal contract), DEC-063 (HTTP ingest bridge).
- [`public/roadshow-simulator.js`](../../public/roadshow-simulator.js) — the in-browser simulator that `scenarios.json` mirrors.
- [`.cursor/rules/dashboard-design-skill.mdc`](../../.cursor/rules/dashboard-design-skill.mdc) — Presence Console dashboard design rule.
