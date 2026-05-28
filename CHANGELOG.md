# CHANGELOG

## Unreleased

- chore(governance): document skipped DEC-067/068/069 numbering. Adds a new `## Numbering Note / 编号说明` section to `DECISION_LOG.md` (inserted between the file-level abstract and the `---` separator immediately above `## DEC-001`) to explicitly declare that `DEC-067` / `DEC-068` / `DEC-069` are intentionally unused / reserved / skipped historical numbers and not lost documents. Baseline parent commit `4dc7461` (CHORE-CHANGELOG-ROLL-02 / v0.18.0 release roll). The note records: (1) the existing DEC numbering range — `DEC-001` … `DEC-066` (contiguous), skip three numbers, then `DEC-070` … `DEC-077` (contiguous), with `DEC-077` (TUI Phase 4 Dependency Decision) as the latest entry; (2) origin of the skip — the three numbers were briefly used as placeholder identifiers in chat-mode plan-only drafts for early Roadshow C4 sub-DECs, but the actual landing chain jumped to `DEC-070` to continue the C4-E series, leaving 067 / 068 / 069 unallocated; (3) verification — `grep -E '^##\s+DEC-067|^##\s+DEC-068|^##\s+DEC-069' DECISION_LOG.md` returns zero hits (no heading-level chapter), while a full-text `grep DEC-067 / DEC-068 / DEC-069` now only hits the new Numbering Note itself, which is the intended outcome (future workers grepping these numbers find an explicit "intentionally skipped" declaration rather than concluding the documents are missing); (4) the three numbers are NOT associated with any committed decision content, frozen-exception ledger entry, runtime unlock authorization, new-dependency authorization, frozen-path unlock, capture redline change, or `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `Docs/**` byte change; (5) future numbering strategy — the next new DEC continues from the next explicitly chosen number (jointly fixed by Owner + worker at kickoff time; NOT mechanically `DEC-078`; DEC-077 §Lifecycle and §Frozen-path impact already declare `DEC-078` only as a placeholder example for the potential Phase 4B startup, NOT a preemptive reservation); (6) no backfill — the three skipped numbers will permanently remain in historical-skipped state and will not be reused by any future DEC; (7) no preemption of `DEC-078` or any other future DEC number by this note; (8) zero semantic change to any existing DEC — DEC-001 … DEC-066 / DEC-070 … DEC-077 are byte-equivalent. This is a governance hygiene note, NOT itself a DEC; it does not occupy any DEC number, does not introduce a new decision, does not rewrite DEC-075 / DEC-076 / DEC-077 (or any other DEC) body content, does not unlock any frozen path, does not add any frozen-exception entry, does not authorize any roadshow signal emission, runtime restart, OPC container touch, untracked Walla WEM Manus report touch, or Google Drive mirror direct edit. Three files modified — `DECISION_LOG.md` (new `## Numbering Note` section, ~10 lines, inserted at file top between abstract and `---` separator), `CHANGELOG.md` (this Unreleased entry), `WORKING_ON.md` (Active baseline `4dc7461` → `<this commit>`, chore chain prepended, Recently Completed top entry, last-update line rewritten). Forbidden-path diff guard self-check: `git diff --name-only` returns only `DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md` — zero hits in `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `package.json` / `package-lock.json` / `tsconfig.json` / `.cursor/rules/**` / `Tasks/**`. Validation: `bash scripts/joi-after-action-gate.sh verify` reports four `[PASS]` lines (`No real secrets detected.` + `Build succeeded (tsc zero errors).` + `Tests: 1716 passed | 2 skipped` + `ALL CHECKS PASSED`); `npm run test:unit` produces 1716 passed | 2 skipped (delta `+0`, zero regression — DECISION_LOG-only chore, no source touched). This commit was created via the `github-joi-write` writable channel.

_No further unreleased changes yet._

## [2026-05-28] v0.18.0 — Rehearsal Operator + MTRS Full Rehearsal Evidence

> Release theme: Roadshow Full Rehearsal end-to-end human-observation surface stabilised, first canonical Full Rehearsal MTRS record archived, and new-session context drift resolved. The Rehearsal Operator Panel (Phase 1 read-only + Tune-01 ABCDEF) is now the standard pre/during/post Full Rehearsal observation and MTRS draft generator surface, hosted inside `public/debug.html` behind the `localStorage.JOI_REHEARSAL_OPERATOR_ENABLED` gate (default OFF). The first canonical Full Rehearsal MTRS record is archived to `Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md` covering 5 owner-authorized single sends (`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`) all OBSERVED_IN_HISTORY with ring buffer cap=5 and `/latest = leaving_frame`. New-session context drift is mitigated by `Docs/CURRENT_CONTEXT.md` + `scripts/joi-session-brief.sh` + `Docs/AI_HANDOFF.md` `## Session Bootstrap Protocol`.
>
> Highlights: MTRS canonicalization (Doc 51 charter + Records README + Round 3 first canonical record) + Rehearsal Operator Phase 1 read-only panel + Tune-01 ABCDEF (always-visible Enable/Disable UX + READY/PARTIAL/BLOCKED readiness pill + XSS-safe markdown live preview with zero `innerHTML` + sessionStorage 4 h TTL persist/restore + extended preflight to `/api/runs` GET and `/api/run-report/<id>` HEAD + per-scenario `latency_observed_ms` column with green/yellow/red bands) + Joi session bootstrap mechanism + the first canonical Full Rehearsal evidence record. All changes preserve the read-only / no-DEC / no-new-dependency / no-new-endpoint contract.
>
> Test surface: 1716 passed / 2 skipped (zero delta vs v0.17.0 — this wave is docs / Debug Console markup / scripts only, no `src/**` or `tests/**` touched); 62 test files; tsc zero errors; `joi-after-action-gate.sh verify` green throughout; all commits pushed via the `github-joi-write` writable channel established by CHORE-GOV-02.

- docs(qa): archive WP-A5 full rehearsal MTRS record. Lands the first MTRS canonical record for a Full Rehearsal end-to-end run at `Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md` on baseline `92a36ed` (parent commit `docs(governance): add Joi session bootstrap context`). The record was drafted in the browser by the Rehearsal Operator Phase 1 panel (`public/debug.html` Rehearsal Operator section, gated by `localStorage.JOI_REHEARSAL_OPERATOR_ENABLED`, default OFF), then copy-pasted into chat by Owner, then archived to canonical via this WP-A5-FULL-REHEARSAL-RECORD-LANDING chore. The rehearsal itself was performed on 2026-05-28 (UTC+8) by MacBook Pro · Codex + HIMO-KL-JOI · Opus 4.7, using the standard 5-scenario script — `approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame` — sent as 5 owner-authorized single `POST /api/dev/roadshow/signal` requests through the MacBook Pro `127.0.0.1:7777 → 127.0.0.1:8891` SSH tunnel (verified-up before sends, verified-closed after). All 5 sends were observed in `/api/dev/roadshow/history`; `interactionState` values matched the scenario contract (`seeking_closeness` / `calm` / `anxious` / `fragile` / `calm`); `confidence` values matched the contract (1 / 0.85 / 0.9 / 0.7 / 0.6); ring buffer cap=5 behaviour confirmed (`count=5` / `apple_bridge count=5` / `/latest = leaving_frame`); per-scenario page-read latency (defined as `preflight.checked_at − history[i].timestampMs` and including the full `emit → ingest → ring buffer → /history → fetch` chain — NOT a pure network RTT, NOT an SLA metric) ranged from 43 252 ms to 62 695 ms (`approach_screen` 62 695 / `long_silence` 58 257 / `fast_speech` 52 223 / `fragile_memory` 47 729 / `leaving_frame` 43 252). The Tune-01 F latency column (`latency_observed_ms`) was exercised end-to-end via the panel's `runPreflight` → `gather()` → `buildDraft()` path; the explanatory disclaimer beneath the table makes the non-SLA semantics explicit. Debug Console visual check passed (panel opened / Roadshow Panel visible after `JOI_ROADSHOW_PANEL_ENABLED` toggle / source switched to `apple_bridge` / latest reflected final scenario / State Narrative present). `himo-tui --target --once` smoke passed (7 panels rendered / READ-ONLY banner on first line / latency panel readable / current band green for the healthy runtime / no mutation hotkey). Three files modified plus one file created — `Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md` (new, single record per Doc 51 §6 file-naming convention), `Docs/Manual_Test_Records/README.md` §3 Index (prepended a new section above the Round 3 entry with file reference, WP id, canonical baseline, executing worker, canonical source, status, and a 1-paragraph summary), `CHANGELOG.md` (this Unreleased entry), `WORKING_ON.md` (Active baseline `e478e3a` → `<this commit>`, chore chain prepended, Recently Completed top entry, last-update line rewritten). Single records intentionally remain out of `Docs/DOC_MANIFEST.json` per Doc 51 §10 (manifest carries only the Doc 51 charter and `Docs/Manual_Test_Records/README.md`, NOT individual records); this commit does NOT add the new record to `DOC_MANIFEST.json`. Redaction self-check (per Doc 51 §8 / Manual_Test_Records README §2): R1-R10 all green — `grep -rE 'sk-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN' Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md` returns zero matches; no real Apple sensor data (synthetic `apple_bridge` scenarios only); no real user data; no PEM / PGP headers; no GitHub PAT / GH CLI token / deploy token / cookie; no personal home directory paths (macOS `/Users/<name>/...` form OR Windows `C:\Users\<name>\...` form — both forms intentionally NOT written into this Changelog body either, to avoid this `CHANGELOG.md` entry itself tripping a downstream grep); no binary media; no base64-like blob ≥ 200 chars; `sessionId` / `turnId` not exposed in §3.5 payload summary (which trims to `scenario` / `timestampMs` / `interactionState` / `confidence` only); HIMO-KL-JOI canonical path `/home/agent/Joi_Prototype` retained as the canonical anchor. Forbidden-path diff guard self-check: `git diff --name-only` returns only `CHANGELOG.md`, `Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md`, `Docs/Manual_Test_Records/README.md`, `WORKING_ON.md` — zero hits in `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` / `Docs/51_Manual_Test_Record_System_zh.md` / `Docs/00_*` ~ `Docs/26_*` / `.cursor/rules/**` / `Tasks/**`. Validation: `bash scripts/joi-after-action-gate.sh verify` reports all four `[PASS]` lines (`[PASS] No real secrets detected.` + `[PASS] Build succeeded (tsc zero errors).` + `[PASS] Tests: 1716 passed | 2 skipped` + `[PASS] ALL CHECKS PASSED`); `npm run test:unit` produces 1716 passed | 2 skipped (delta `+0`, zero regression — docs-only chore, no source touched). Non-claims: not a DEC; not a runtime change; not a Phase 2 implementation; not a vendor TTS shootout (GAP-07 remains OPEN); not a multi-turn capture pre-authorization; does NOT modify `Docs/DOC_MANIFEST.json` `required_reading` / `core_docs` / `historical_docs`; does NOT modify any frozen `Docs/00_*` ~ `Docs/26_*` byte; does NOT modify Doc 48 / Doc 49 / Doc 51 / the Round 3 canonical record byte; does NOT emit any new roadshow signal (the 5 sends recorded here were performed by MacBook Pro · Codex during the rehearsal itself, prior to this archival chore — this `docs(qa)` commit performs ZERO new signal sends, ZERO new HTTP requests against the runtime, ZERO runtime restart, ZERO OPC container touch, ZERO Walla WEM untracked report touch, ZERO Google Drive mirror direct edit, ZERO camera / mic / sensor activation, ZERO real user data ingestion); does NOT preempt any DEC number; does NOT pre-authorize WP-A2 / WP-A3 / WP-DEBUG-CONSOLE-MODULARIZATION / WP-A5-PHASE-4A-vii / WP-A5-PHASE-4B-DEPENDENCY-INTRO-DEC / WP-A5-PHASE-5-DEC / CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP or any other queued WP. This commit was created via the `github-joi-write` writable channel.

- docs(governance): add Joi session bootstrap context and brief script. Adds `Docs/CURRENT_CONTEXT.md` as the new-session anchor for any newly-opened ChatGPT / Opus / Codex / Cursor / Manus / Claude conversation window, plus `scripts/joi-session-brief.sh` as the read-only companion bootstrap script, and updates `Docs/AI_HANDOFF.md` with a new `## Session Bootstrap Protocol` section. Baseline parent commit `e478e3a` (CHORE-WORKING-ON-11). The new context document covers §1 canonical source (`HIMO-KL-JOI` VPS `/home/agent/Joi_Prototype`, with DEC-076 + Doc 00 §0/§1/§2.5 + the `github-joi-write` writable / `github-joi-readonly` deploy-key SSH alias pair), §2 a 7-row multi-endpoint role matrix (HIMO-KL-JOI = sole source of truth; GitHub `origin/main` = sync channel; Win11 local clone = mirror / operating surface; MacBook Pro = worker / tunnel / Apple Bridge; MacBook Air = offline worker; Google Drive mirror = read-only backup; Manus sandbox = separate sandbox VPS), §3 twelve hard red lines (no Google Drive direct edit / no Walla WEM touch / no frozen path without DEC + frozen-exception ledger / no roadshow signal unless Owner authorizes / no camera-mic-sensor unless DEC + Owner authorizes / no runtime restart / no OPC container touch / no real user data / no secret-token-key / no new npm dependency without DEC / no new HTTP-WS endpoint without DEC / no `--force` or destructive git), §4 the standard bootstrap procedure (run the brief script then scan WORKING_ON / CHANGELOG / DECISION_LOG / DOC_MANIFEST / AI_HANDOFF in order), §5 current key project facts (v0.17.0 release wave landed; himo-tui Phase 1–4A-vi landed with Phase 4A paused and Phase 4B/5 queued; MTRS landed with Doc 51 + Records README + first canonical record; Rehearsal Operator Panel Phase 1 + Tune-01 ABCDEF landed with Phase 2/3 deferred; Roadshow Full Rehearsal plan-only + Operator Kit Prep done with `WP-A5-FULL-REHEARSAL-IMPLEMENT` queued; DEC-075/076/077 active; CHORE-GOV-02 SSH writable channel active; test baseline 1716 passed | 2 skipped; nine queued WPs enumerated), §6 a new-session kickoff request protocol with a copy-paste template and seven "must not auto-X" prohibitions, §7 seven working-tree sanity rules (clean / only-Walla-WEM-untracked / has-non-Walla → HARD STOP / staged → HARD STOP / detached HEAD → HARD STOP / behind → ask / ahead → ask / diverged → HARD STOP), §8 eight non-claims (not a DEC; not in frozen set; not in required_reading / core_docs / historical_docs; does not preempt DEC numbers; does not pre-authorize `src/**` / frozen-path / Apple sensor capture / real user data / production / legal compliance; does not replace Doc 00; does not auto-sync Google Drive mirror; does not modify DOC_MANIFEST `required_reading` / `core_docs` / `historical_docs` / frozen `Docs/00_*` ~ `Docs/26_*` bytes), and §9 fifteen cross-references (Doc 00 / AI_HANDOFF / AI_WORKFLOW_PROMPTS / AI_SYNC_WORKFLOW / WORKING_ON / CHANGELOG / DECISION_LOG / Doc 51 / Manual_Test_Records README / brief script / gate script / three codex policies / conversation-language-policy / checkpoint v2 rule). The new brief script `scripts/joi-session-brief.sh` is strictly read-only: it uses `set -u` (intentionally not `-e` so a single probe failure does not abort the brief), starts with a repo guard that asserts the canonical path and `git rev-parse --show-toplevel` basename, and emits nine sections — §1 Git State (branch / HEAD short / origin/main short / parity verdict OK or ahead-behind counts / `git status --short` / working-tree classification CLEAN | ONLY_WALLA_WEM_UNTRACKED | HAS_NON_WALLA_CHANGES → HARD STOP / latest 10 commits one-line); §2 Package Version (`package.json` name / version grep + `node --version` + `npx --no-install tsx --version`); §3 WORKING_ON.md (Active 12-line awk extract / Queued 12-line awk extract / Recently Completed top 3 entries with row-truncate at 220 chars); §4 CHANGELOG.md (Unreleased top 5 entry titles truncated to first period or 200 chars / latest release header / theme line); §5 DECISION_LOG.md (latest 5 `## DEC-` headings); §6 DOC_MANIFEST.json (heredoc `python3 - <<PY` `json.load()` parse + counts for `required_reading` / `core_docs` / `operational_docs` / `historical_docs`; falls back to grep if `python3` is unavailable); §7 optional runtime health probe (`curl -fsS --max-time 2 http://127.0.0.1:8891/health` with `JOI_HEALTH_URL` env override; UP only if body contains `"ok":true`; otherwise RESPONSE_NOT_OK or UNREACHABLE; **strictly GET only — never POST**; skipped if curl is missing); §8 Walla WEM untracked report status (uses `grep -c 'Walla'` on `git status --porcelain` output and reports PRESENT or ABSENT plus a count; the script intentionally does NOT print the full filename to avoid pasting Unicode bytes that might trigger downstream redaction); §9 next-steps checklist (six recommended bootstrap actions plus four explicit DO-NOTs covering auto-commit / auto-push / auto-pull / runtime restart / signal emission / Walla WEM content read / Google Drive direct edit / stale ChatGPT context). Permission `chmod +x` set to `-rwxrwxr-x`. The script contains zero secret / token / private-key literals (grep verified). `Docs/AI_HANDOFF.md` gains a new `## Session Bootstrap Protocol` section between `## AI Working Rule` and `## Repository Organization Rule` documenting the four-step bootstrap (Step 1: read CURRENT_CONTEXT.md in full; Step 2: run the brief script; Step 3: scan the four governance anchors in order; Step 4: request Owner kickoff via the §6 template), an explicit list of six things that must NOT be inferred from stale ChatGPT / Opus / Codex context (active WP / current baseline / recently modified files / DEC issuance / TUI phase / panel gate state / Walla WEM untracked status), the seven working-tree sanity rules mirrored from CURRENT_CONTEXT §7, and a twelve-item hard-red-lines reminder. `WORKING_ON.md` is updated: Active section baseline `bcae0b4` → `e478e3a` aligned to the actual CHORE-WORKING-ON-11 landed commit; the chore chain gets `CHORE-CONTEXT-BOOTSTRAP-01 (commit hash 由下一条 worklog chore 回填) → CHORE-WORKING-ON-11 (commit \`e478e3a\`) →` prepended to its head; Recently Completed gets a detailed entry block describing all five files modified for this chore plus invariants; last-update line is rewritten for this chore. The Queued section is byte-equivalent (nine items preserved: WP-A2 / WP-A3 / WP-A4 continuation sessions / WP-A5 Full Rehearsal / CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP / WP-A5-PHASE-4A-vii / WP-A5-PHASE-4B-DEPENDENCY-INTRO-DEC / WP-A5-PHASE-5-DEC / Doc 27 Round-2A / PLAN-02 follow-ups). Validation: `bash scripts/joi-session-brief.sh` runs on baseline `e478e3a` and emits §1–§9 with the working-tree classified as ONLY_WALLA_WEM_UNTRACKED; `python3 -c "import json; json.load(open('Docs/DOC_MANIFEST.json'))"` parses successfully (17 operational_docs / 6 historical_docs / 11 core_docs / 11 required_reading); `bash scripts/joi-after-action-gate.sh verify` reports all four `[PASS]` lines (no real secrets detected / build succeeded / 1716 passed | 2 skipped / ALL CHECKS PASSED). Non-claims: not a DEC; not in `required_reading` / `core_docs` / `historical_docs` / frozen set; does not preempt DEC numbers; does not pre-authorize any `src/**` / frozen-path / Apple sensor capture / real user data / production deployment / training data / legal compliance review action; does not replace `Docs/00_SOURCE_OF_TRUTH.md`; does not auto-sync the Google Drive mirror; does not touch the Walla WEM untracked Manus report (the brief script only counts its presence via `grep -c 'Walla'`); does not modify `src/**` / `tests/**` / `public/**` / `tools/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `DECISION_LOG.md` / `Docs/DOC_MANIFEST.json` / any frozen `Docs/00_*` ~ `Docs/26_*` byte; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container; does not directly edit the Google Drive mirror. This commit will be created via the `github-joi-write` writable channel.

- feat(debug): expand rehearsal operator panel with A+B+C+D+E+F tune-01. Extends `public/debug.html` Rehearsal Operator Panel (Phase 1 read-only, single-file diff `+803 / -11` on baseline `ba8f3eb`) with six independently-selected tune-up tracks from Owner's `WP-A5-REHEARSAL-OPERATOR-PHASE-1-TUNE-01` candidate set. Still Phase 1 read-only — no new endpoint, no new npm dependency, no DEC, zero `POST` / `sendBeacon` / outbound WS / `getUserMedia` / `navigator.mediaDevices` / `apple_bridge_emitter` literal in the file bytes. (A) **Always-visible Enable / Disable buttons**: a new `<div id="rehearsalOperatorEnabler" class="rop-enabler">` always-rendered card sits BEFORE the gated section, with `rehearsalOperatorEnableBtn` / `rehearsalOperatorDisableBtn` buttons plus a live status string (`current state: ENABLED|DISABLED`). An independent IIFE (running OUTSIDE the gate) wires the buttons: clicking Enable sets `localStorage.JOI_REHEARSAL_OPERATOR_ENABLED = "true"` then `alert` + `window.location.reload()`; Disable mirrors with `removeItem`. UX is a 1:1 mirror of the existing Roadshow Panel `roadshowEnableBtn` / `roadshowDisableBtn` pattern so Owner no longer needs to open DevTools console. (B) **Top-level Readiness Pill**: a new `<div id="rop-readiness">` below the banner shows a single READY / PARTIAL / BLOCKED pill plus a missing-items detail list. `computeMissing(state)` scans 40 gates total — preflight 8 (health / static / latest / history / cap=5 observation / apple_bridge=5 + the two new E gates excluded from readiness so they don't block) + emitter manual ack 5 + scenario tracker 5 (counts `NOT_RUN` / `FAILED` as missing) + Debug Console observation 5 + himo-tui observation 4 + redline 12 + metadata.baseline 1 — and renders three verdicts: 0 missing → green READY with success message; 1-8 missing → amber PARTIAL listing the first 5; >8 missing → red BLOCKED listing the first 3. Reactive recompute is wired by attaching `change` + `input` event listeners to the entire `<section>` so any checkbox tick, scenario `<select>` change, or metadata `<input>` edit triggers `updateReadinessAndPersist()` within 0 ms; the runPreflight tail also explicitly invokes it. The function is wrapped in `try { … } catch { /* fail-soft */ }` so a readiness compute bug can never break the panel itself. (C) **MD Live Preview (XSS-safe, zero `innerHTML`)**: the MTRS draft subsection adds a radio toggle `Raw markdown` / `Rendered preview (Tune-01 C)`. A hand-rolled `renderMarkdownPreview(text, container)` builds the DOM tree exclusively via `document.createElement(...)` + `node.textContent = …` / `document.createTextNode(...)` — there is **zero** `innerHTML` usage in the entire renderer. Whitelisted block tags (14): `h1` / `h2` / `h3` / `p` / `ul` / `ol` / `li` / `table` / `thead` / `tbody` / `tr` / `th` / `td` / `hr` / `blockquote` / `br`. Whitelisted inline transforms (3): backtick `code`, `**strong**`, `*em*`. Block parser handles `# / ## / ###` headings, `---` horizontal rule, `> blockquote` (multi-line aggregation), `- list` and `1. list` (contiguous lines), `| GitHub-style table |` (with the second separator row automatically skipped), and default paragraphs (contiguous non-empty non-block lines joined with spaces). The `[text](url)` markdown link syntax is **intentionally not parsed** and renders as literal text — this categorically eliminates `javascript:`, `data:`, and any other URL-based XSS vector at the renderer level, at the cost of cross-reference links in the preview only rendering as plain text. The Preview radio is `disabled` until the user successfully generates a draft; on Generate success the radio is auto-enabled and if currently selected the preview is immediately re-rendered. Switching back to Raw hides the preview container and re-shows the textarea. (D) **sessionStorage 4 h TTL persist / restore + Reset Panel**: defines `SS_KEY = "JOI_REHEARSAL_OPERATOR_STATE_DRAFT"` and `SS_TTL_MS = 4 * 60 * 60 * 1000`. `saveState()` is invoked on every `change` / `input` event (debounced only by the natural single-tick coalescing) and serializes a 7-key snapshot: `scenarios` array (with the new `latencyMs` field), `emitter` × 5, `debugObs` × 5, `tuiObs` × 4, `redline` × 12, `meta` × 5, and `preflightAt` (ISO string only, not the body). The draft markdown text is **intentionally never persisted**; the fetched runtime payload bodies are **intentionally never persisted**; secret data is **intentionally never persisted**. `restoreState()` runs at panel init: if no snapshot, status shows `(none yet)`; if older than 4 h, the key is removed and status shows `(expired; cleared)`; if JSON parse fails, status shows `(corrupt; ignored)`; on success, every checkbox / select / metadata input is rehydrated and the status shows `restored from N min ago (checkboxes / scenario / metadata; draft text intentionally not restored)`. A new always-visible banner element at the top of the panel makes the "no draft text / no secret" invariant explicit. A new **Reset Panel** button at the bottom of the draft subsection requires `window.confirm` (with detailed explanatory message — clears 26 checkboxes / 5 scenario rows / 5 metadata inputs / draft / preview / scrubber warning / preflight cache + UI pills / sessionStorage, but does **not** clear the localStorage gate) before clearing. The button explicitly refuses to touch Roadshow Panel state or any other Debug Console section. (E) **Extended Preflight to `/api/runs` + `/api/run-report`**: the preflight `<ul>` gains two new rows. `/api/runs` is fetched as bare GET but only `r.data.items.length` (cardinality) and `r.data.items[0].runId` (for the next probe) are read — individual item fields like `sessions` / `modes` / `project` are never inspected. `/api/run-report/<latestRunId>` is fetched via `fetch(url, { method: "HEAD" })` so the server never transmits response body bytes; only `r.status`, `r.headers.get('content-type')`, and `r.headers.get('content-length')` are inspected. HEAD is not a mutation verb (DELETE / PUT / PATCH / POST are mutation verbs; HEAD is metadata-only by HTTP spec) and there is an existing precedent at line ~2071 of `public/debug.html` for HEAD on the static asset probe. Probe failures (catch branches) set the pill to `ERROR` but do **not** propagate into the main preflight verdict so the legacy 4-probe verdict (health / static / latest / history) is unaffected. Real runtime smoke: `/api/runs` returns 7 items; `HEAD /api/run-report/<dummy_id>` returns 404 (no body); `HEAD /api/run-report/<real_id>` returns 200 with `content-length` header readable (body bytes never received). (F) **Per-scenario `latency_observed_ms` column**: scenario `<thead>` adds a 7th column labelled `latency (ms) · page-read · Tune-01 F`. Dynamic `<tr>` construction adds a 7th `<td>` holding `<span class="rop-latency-cell" data-role="latency" data-band="empty">—</span>`. `runPreflight` captures `checkedAtMs = now.getTime()` (in addition to the existing `checkedAtIso`) and, after matching every history signal to a scenario row, computes `lag = checkedAtMs - sig.timestampMs` for each matched signal and writes the result to the cell. The `latencyBand(ms)` helper maps the lag to four CSS bands — `< 30000ms green`, `< 5*60*1000ms yellow`, `≥ 5*60*1000ms red`, and non-finite `empty` — driving the cell's `data-band` attribute and matching CSS palette. `gather()` now harvests `latencyMs` alongside the other auto-filled cells; `buildDraft()` §2 Test Records table is extended to a 7-column format with `page-read latency (ms)` as the 7th header, and an explanatory paragraph immediately after the table states the metric semantics: `page-read latency = preflight.checked_at − history[i].timestampMs`; includes the full chain `emit → ingest → ring buffer → /history → fetch`; explicitly **not** a pure network RTT and **not** an SLA metric. An HTML caption beneath the scenario table mirrors the same disclaimer. Static-grep verification confirms zero hits for all six Phase 1 forbidden patterns (`getUserMedia` / `navigator.mediaDevices` / `sendBeacon` / `method: "POST"` across all quote forms / `fetch(...POST...)` regex / `apple_bridge_emitter`); `method: "HEAD"` appears 2 times (one pre-existing line ~2071 for the static asset probe, one new for `/api/run-report`); `/api/runs` appears 6 times, `/api/run-report` 5 times; `<section` vs `</section>` = 14 vs 13 (byte-equivalent to Phase 1 baseline; the extra `<section` is inside a pre-existing HTML comment line). XSS self-check on the Tune-01 C renderer: every text node passes through `textContent` or `createTextNode`; every element is created via `document.createElement(...)` with a hard-coded whitelisted tag name and zero attribute injection; the renderer rejects `[text](url)` markdown links (renders them as literal characters) so no `href` value can be controlled by draft content; the `<a download>` element used in the existing `Download .md` button only takes `URL.createObjectURL(Blob)` as its `href` and is same-origin by browser policy; container clear-on-toggle uses `while (firstChild) removeChild` so no stale DOM persists between view switches. Phase 1 contract is preserved unchanged: READ-ONLY OPERATOR · Phase 1 cannot send signals · Phase 2 send-enabled deferred to DEC-078 · Phase 3 file writer deferred to DEC-079 · no camera / no mic / no sensor / no POST / no file write to repo (the existing optional MTRS draft download still uses only `Blob` + `URL.createObjectURL` + `<a download>` — writing to the browser's download manager only) · no new HTTP / WS endpoint · no new npm dependency · no runtime contract change · no `RoadshowSignal` schema change · no WebSocket protocol change · no `Docs/**` change · no `Docs/DOC_MANIFEST.json` change · no `DECISION_LOG.md` change. Test results: 62 test files / **1716 passed | 2 skipped** (delta `+0`, zero regression — Tune-01 still adds only `public/debug.html` markup + self-contained IIFE that is gated behind localStorage and never registers in the existing test surface). Build: `tsc -p tsconfig.json` exits zero errors. Gate: `bash scripts/joi-after-action-gate.sh verify` reports `[PASS] No real secrets detected.` + `[PASS] Build succeeded (tsc zero errors).` + `[PASS] Tests: 1716 passed | 2 skipped` + `[PASS] ALL CHECKS PASSED`. Invariants preserved across the tune-up: Roadshow Panel logic and the `JOI_ROADSHOW_PANEL_ENABLED` gate are byte-equivalent; the `localStorage.JOI_REHEARSAL_OPERATOR_ENABLED` gate semantics are byte-equivalent (the new Enable / Disable buttons are pure UX wrappers); the new `sessionStorage` key is isolated from any `localStorage` key (different storage families; closing the tab purges `sessionStorage` regardless of TTL); Reset Panel **deliberately does not** touch the `localStorage` gate (Disable button is the only path to flip the gate); 4 h TTL auto-expires the sessionStorage state; HTML tag balance preserved (14 `<section` vs 13 `</section>`, same as Phase 1 baseline because the one extra is inside a pre-existing comment). Non-claims: not an implementation of `WP-A5-FULL-REHEARSAL-IMPLEMENT` (Tune-01 is a tool enhancement for that WP, not the rehearsal itself); does NOT pre-authorize any roadshow signal emission / owner-armed send capability / file writer / auto-commit / camera-mic-sensor access / raw user data ingestion / training data collection / production deployment / legal compliance review / DEC number reservation / frozen-doc touch / runtime restart / OPC container touch / untracked Walla WEM Manus report touch / Google Drive mirror direct edit. Does not modify `src/**` / `tests/**` / `tools/**` / `scripts/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md` / `package.json` / `package-lock.json` / `tsconfig.json` / `.cursor/rules/**` / `Tasks/**` (single-file diff scoped to `public/debug.html`). Baseline parent commit `ba8f3eb` (WP-A5-REHEARSAL-OPERATOR-PHASE-1-READONLY-IMPLEMENT). This commit (`bcae0b4`) was created via the `github-joi-write` writable channel.

- feat(debug): add read-only rehearsal operator panel for MTRS drafts. Adds a new `Rehearsal Operator Panel` section to `public/debug.html` (single-file diff `+978 / -0` on baseline `59e3c0a`) per the `WP-A5-FULL-REHEARSAL-OPERATOR-KIT-PREP` plan-only recommendation to reduce manual command-line operations during Full Rehearsal. Default OFF — gated by `localStorage.JOI_REHEARSAL_OPERATOR_ENABLED` (mirrors the existing `JOI_ROADSHOW_PANEL_ENABLED` precedent established by DEC-062 Doc 43 §6 / §7); owner must set the key to `"true"` and refresh before the section becomes visible. Phase 1 contract: strictly read-only with zero ability to send a roadshow signal, zero `POST` / `PUT` / `DELETE` / `PATCH`, zero `sendBeacon`, zero outbound WebSocket message, zero `getUserMedia` / `navigator.mediaDevices` invocation, zero `apple_bridge_emitter` literal in the file bytes, zero new HTTP / WebSocket endpoint, zero new npm dependency, zero file-system write to the repository (the optional MTRS draft download uses `Blob` + `URL.createObjectURL` + `<a download>` which writes to the browser's download manager only). The panel contains seven subsections — (1) Preflight with one `Run Preflight` button that reads `GET /health` (asserts `body.ok === true`), `GET /roadshow-simulator.js` (asserts status 200 with `Content-Type` matching `/javascript/i`), `GET /api/dev/roadshow/latest`, `GET /api/dev/roadshow/history` (existing endpoints — none added), then reports per-row pass / warn / fail pills plus an aggregated `apple_bridge` source count, a ring-buffer `cap=5` observation, and a timestamp; (2) Emitter Status Manual Ack with five owner checkboxes (`emitter --help` ok / `--validate` ok for all five scenarios / `--dry-run` ok with network not attempted / 5 owner-authorized single sends completed / SSH tunnel `7777 ↔ 8891` verified-up-then-closed) since the emitter only runs on the MacBook Pro local and cannot be triggered from this browser panel; (3) a 5-Scenario Tracker table — `approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame` — each row with a manual status `<select>` (`NOT_RUN` / `SENT_202` / `FAILED` / `OBSERVED_IN_HISTORY`) and three auto-filled columns (`interactionState`, `confidence`, `timestampMs`) populated after Preflight via an `interactionState`-then-closest-`confidence` matcher (`seeking_closeness → approach_screen`, `fragile → fragile_memory`, `anxious → fast_speech`, `calm` with `confidence ≈ 0.85 → long_silence` vs `≈ 0.6 → leaving_frame`); (4) Debug Console Observation with five manual checkboxes (Debug Console opened, Roadshow Panel visible, source switched to `apple_bridge`, latest `leaving_frame` shown, State Narrative present); (5) himo-tui Observation with four manual checkboxes (`himo-tui --target --once` ran, 7 panels visible, latency panel readable, READ-ONLY banner visible); (6) Redline Checklist with all 12 mandatory ticks (RL1 no camera / RL2 no mic / RL3 no AVFoundation / RL4 no Vision-CoreML / RL5 no raw sensor / RL6 no real user data / RL7 no secret-token-private-key / RL8 no Walla WEM touch / RL9 no OPC touch / RL10 no Google Drive direct edit / RL11 no runtime restart / RL12 no source / runtime code modification); (7) MTRS Markdown Draft generator with `Generate MTRS Draft` button, a read-only `<textarea>`, plus `Copy Draft` (`navigator.clipboard.writeText` preferred with `document.execCommand('copy')` fallback) and `Download .md` (browser-local download only) buttons; the generator pre-fills the `executed_at` field with today's date in UTC+8 and stamps a record_id of the form `YYYY-MM-DD_wp-a5-full-rehearsal_<short-tag>`; the generated draft strictly follows Doc 51 §7 record schema with §0 front-matter through §8 cross-references including front-matter, session metadata, test records table, evidence items (runtime health / static asset / SSH tunnel / emitter safety surface / `/history` payload summary with `scenario(matched) / timestampMs / interactionState / confidence` columns / ring buffer observation / Debug Console visual check / himo-tui observation), redline confirmation, status, redaction notes mapping to R1-R10, non-claims, and cross-references. The client-side scrubber runs seven patterns over the generated markdown — `sk-[A-Za-z0-9]{20,}` (secret prefix), `gh[pousr]_[A-Za-z0-9]{20,}` (GitHub token), `-----BEGIN` (PEM / PGP header, built at runtime via string concatenation to avoid the literal in the source file), `/Users/[A-Za-z0-9._-]+` (macOS home directory form, built at runtime via `RegExp` from char concatenation), `C:\\Users\\[A-Za-z0-9._-]+` (Windows home directory form, built at runtime via `RegExp` from char concatenation), `\.env\b(?!ironment)(?:\.[A-Za-z0-9._-]+)?` (dotenv reference with negative lookahead so `environment` is not matched), `[A-Za-z0-9+/]{200,}={0,2}` (base64-like blob, threshold 200 characters so commit short hashes and SHA-256 hex strings do not false-positive). If any pattern matches, the generator refuses to populate the textarea, surfaces a `SCRUBBER BLOCKED` pill plus a warning listing the offending rule names and hit counts (but never the offending content itself — to avoid double-exposing whatever triggered the match), and keeps the `Copy Draft` / `Download .md` buttons disabled; the generator also refuses to emit when the 12-redline gate is incomplete or when the `canonical_baseline` field is empty. Static-grep verification on `public/debug.html` confirms zero `getUserMedia`, zero `navigator.mediaDevices`, zero `sendBeacon`, zero `method: "POST"` (in any quoting style), zero `fetch(...POST...)`, zero `apple_bridge_emitter`. HTML tag balance preserved (13 `<section>` / 13 `</section>`; one extra `<section>` substring is inside an existing comment line and is not a real tag). Roadshow Panel logic and the `JOI_ROADSHOW_PANEL_ENABLED` gate are byte-equivalent (line numbers shift only because of the new CSS and HTML insertion). Test surface: 62 test files / **1716 passed | 2 skipped** (delta `+0`, zero regression — the panel adds only `public/debug.html` markup and a self-contained IIFE that is gated behind localStorage and never registers in the existing test surface). Build: `tsc -p tsconfig.json` exits with zero errors. Gate: `bash scripts/joi-after-action-gate.sh verify` reports `[PASS] No real secrets detected.` + `[PASS] Build succeeded (tsc zero errors).` + `[PASS] Tests: 1716 passed | 2 skipped` + `[PASS] ALL CHECKS PASSED`. The accompanying browser-side manual smoke checklist (14 steps including gate-off invisibility, gate-on visibility, Preflight green path, scenario auto-match, 26-checkbox tick sweep, baseline fill, draft generation, scrubber-block reverse-test, gate-off re-hide) is documented in the WP checkpoint and will be exercised by the owner before `WP-A5-FULL-REHEARSAL-IMPLEMENT`. Phasing roadmap: Phase 2 (owner-armed send-enabled console with a triple gate) is deferred to a future standalone DEC (placeholder DEC-078, not preemptively reserved); Phase 3 (server-assisted MTRS file writer) is deferred to another future standalone DEC (placeholder DEC-079, not preemptively reserved); Phase 1 alone requires no DEC because it lives entirely inside the existing `public/debug.html` gated-section precedent established by DEC-062 and adds zero mutation capability. Non-claims: not an implementation of `WP-A5-FULL-REHEARSAL-IMPLEMENT` (the panel is a *tool* for that WP, not the rehearsal itself); does NOT pre-authorize any roadshow signal emission, any owner-armed send capability, any file writer, any auto-commit, any camera / mic / sensor access, any raw user data ingestion, any training data collection, any production deployment, any legal compliance review, any DEC number reservation, any frozen-doc touch, any runtime restart, any OPC container touch, any untracked Walla WEM Manus report touch, any Google Drive mirror direct edit. Does not modify `src/**` / `tests/**` / `tools/**` / `scripts/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md` / `package.json` / `package-lock.json` / `tsconfig.json` / `.cursor/rules/**` / `Tasks/**` (single-file diff scoped to `public/debug.html`). Baseline parent commit `59e3c0a` (CHORE-WORKING-ON-09). This commit (`ba8f3eb`) was created via the `github-joi-write` writable channel.

- docs(qa): introduce Manual Test Record System and archive WP-A4 Round 3. Adds `Docs/51_Manual_Test_Record_System_zh.md` charter (MTRS = Manual Test Record System; Doc-first; no DEC; soft-backfill; status taxonomy; file naming convention; record schema; redaction rules R1-R10; manifest policy; relationship to DECISION_LOG / DOC_MANIFEST / WORKING_ON / CHANGELOG); adds `Docs/Manual_Test_Records/README.md` directory entry with reverse-chronological Index and redaction checklist; adds `Docs/Manual_Test_Records/2026-05-28_wp-a4-round3-apple-bridge.md` as first canonical record (baseline `23487b1`, MacBook Pro / Codex executing, 5 owner-authorized single sends to `/api/dev/roadshow/signal` all 202 Accepted, `/history` count=5 / `apple_bridge` count=5 / `/latest`=`leaving_frame`, Debug Console visual check). Adds 2 entries to `Docs/DOC_MANIFEST.json` `operational_docs` (Doc 51 charter + Records README); single records explicitly out of manifest. Soft-backfill: Doc 48 / Doc 49 byte-equivalent, README Index soft-pointer only. Renames MacBook Air old "Multi-Turn Roadshow Session" expansion to "Manual Test Record System"; multi-turn roadshow session capture direction independent and gated by future DEC. No DEC, no frozen exception, no runtime change, no `src/**` / `tests/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / lockfile / `tsconfig.json` / `DECISION_LOG.md` / frozen-doc (`Docs/00_*` ~ `Docs/26_*`) touch. No real user data, no raw sensor, no capture authorization, no training dataset, no legal compliance claim.

## [2026-05-27] v0.17.0 — himo-tui Phase 3 + Phase 4A (i..vi) + governance hygiene wave

> Release theme: read-only observability console (`himo-tui`) reaches a btop-style stable state on zero new npm dependency, plus governance realignment (HIMO-KL-JOI as sole source of truth; writable SSH channel; DEC-076 / DEC-077) and Chinese-emotion classifier fixes (DEC-074).
>
> Highlights: WebSocket read-only observer (Phase 3) + CJK-aware ANSI helpers (4A-i) + input/resize + raw-mode hotfix (4A-ii) + alt-screen buffer (4A-iv) + sparkline & gauge (4A-iii) + boxed multi-color adaptive layout (4A-v) + pause/smooth-redraw hotfix bundle + gradient latency sparklines (4A-vi). All TUI changes preserve the strict read-only contract: HTTP GET only, WS `debug_snapshot` whitelist only, zero mutation, zero new dependency, `tsconfig.json` byte-equivalent.
>
> Test surface: 1716 passed / 2 skipped (skips fully documented in `tests/README.md`); 62 test files; tsc zero errors; `joi-after-action-gate.sh verify` green; all commits pushed via the `github-joi-write` writable channel established by CHORE-GOV-02.

- feat(tui): add gradient-colored latency sparklines for Phase 4A-vi. Adds `coloredSparkline(values, opts)` + `latencyBandColor(sample)` (a `BandFn` mapping absolute latency in ms to xterm-256 green / yellow / red bands at `< 50ms` / `< 500ms` / `≥ 500ms`) to `src/tools/tui/sparkline.ts`; thresholds `LATENCY_GREEN_MAX_MS = 50` and `LATENCY_YELLOW_MAX_MS = 500` are exported and reused by `render.ts` `latencyColor` so the per-bar gradient and the inline `last=Xms` digit colour agree. Each rendered sparkline glyph is wrapped in `\x1b[38;5;Nm…\x1b[0m`; consecutive same-band bars are coalesced into a single open / close CSI pair so a 24-bar window typically emits 1–3 escape pairs rather than 24. `stripAnsi(coloredSparkline(v, o))` is byte-equivalent to `sparkline(v, o)` for every input including empty / NaN / Infinity / flat-line / single-value / all-equal runs. When `supportsColor()` is false (`NO_COLOR=1`, non-TTY, or `--no-color`) the function short-circuits and returns the plain sparkline byte-equivalently. `src/tools/tui/render.ts` `formatEndpointStatsLine` replaces the previous uniform `colorize(sparkline(…), panelColor.latency)` wrap with `coloredSparkline(…)` so health / latest / history endpoint stat lines now visually flag latency spikes inline; the `last / min / max / avg / n` text, the current latency gauge, the errors / timeouts / frames / last_success meta line, the READ-ONLY banner first line, the Roadshow history `count=5 cap=5` wording, the WS panel disabled / passive / open / error / summary branches, and the Phase 2 footer text are all byte-equivalent. Test results: 1692 → 1716 passed | 2 skipped (delta +24); 62 test files unchanged (`tests/tools/tui/sparkline.test.ts` extended by 28 cases: `latencyBandColor` thresholds and NaN / Infinity guard × 4; NO_COLOR / non-TTY byte-equivalence × 5; color-enabled path × 14 covering `stripAnsi` contract sweeps, 256-color escape presence, single low / medium / high band, mixed three-band, run-length CSI coalescing `5 same-band bars → 1 reset + 1 open`, band-transition CSI pair count `green → red → 2 opens`, custom `BandFn` override, empty `BandFn` return value, ANSI-width `cellWidth = glyph count`, empty placeholder, single-value flat line, all-equal high-latency red run); `tests/tools/tui/tui.test.ts` extends the source-grep mutation-verb sweep to cover `src/tools/tui/sparkline.ts` (zero `fetch(` / `socket.send(` / `process.stdout.write(` / `writeFileSync(` / `require('http')` / `require('ws')` hits asserted). Smoke tested with `npx tsx src/tools/tui/index.ts --mock --once`, `npx tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once` (real HTTP GET against the HIMO-KL-JOI runtime port 8891 — current 29 ms falls inside the green band; zero mutation; zero POST; zero inject; zero runtime restart; zero endpoint added), and `NO_COLOR=1 npx tsx src/tools/tui/index.ts --mock --once` (byte-equivalent to the pre-feature output; `grep '\x1b\[38;5;'` returns 0 hits). Per DEC-077 §Phase 4A scope — no DEC issued, no frozen-exception ledger touched, zero new npm dependency, `package.json` / `package-lock.json` / `tsconfig.json` byte-equivalent, no runtime contract / `src/types.ts` / `src/providers/interfaces.ts` / `RoadshowSignal` schema / WebSocket protocol change. Does not modify `tests/**` outside `tests/tools/tui/sparkline.test.ts` and the source-grep extension in `tests/tools/tui/tui.test.ts`; does not modify `public/**` / `tools/**` / `scripts/**` / `.cursor/rules/**` / `Tasks/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md`; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `72f91c8` (Phase 4A-v hotfix bundle). This commit (`73b9995`) was created via the `github-joi-write` writable channel.
- fix(tui): eliminate paused flicker and live-refresh flicker (Phase 4A-v hotfix bundle). Bundles two independent post-4A-v hotfixes that together remove the two flicker symptoms Owner reported after `f87a47b`: pressing `p` no longer black-flashes the whole screen every 250 ms, and live refresh no longer briefly blanks the screen between frames (btop / htop / vim / less parity). `src/tools/tui/poller.ts` freezes the paused snapshot so `capturedAtMs` and `ws` are intentionally NOT refreshed while `paused === true`; only `paused` and `showHelp` may flip. A new `lastPaintedRendered: string | null` digest cache is consulted before every `paintFrame` call: identical paused frames skip `paintFrame` entirely. `isFirstFrame` is recomputed from `lastPaintedRendered === null` (semantically "first actual paint") rather than `frame === 0` so the smooth-redraw path activates on every subsequent paint. `src/tools/tui/screen.ts` adopts a btop-style smooth-redraw `paintFrame`: in the default (clear) mode the first paint uses `\x1b[2J\x1b[H` (one-time alt-buffer setup), but every subsequent paint uses `\x1b[H` (cursor home only) combined with per-line `\x1b[K` (erase-to-end-of-line) appended via `withPerLineErase()` and a trailing `\x1b[J` (erase-to-end-of-display); the terminal overlays new characters in place, unchanged regions stay visually static, and only changed cells produce a ≤1-character-wide repaint. `--no-clear` mode is preserved unchanged (still emits a `═`-separator between frames for `tee` / CI / Owner audit accumulation). `createAltScreenController.start()` is collapsed to one atomic write `ALT_SCREEN_ENTER = CSI_ALT_BUFFER_ENTER + CSI_HIDE_CURSOR`; `stop()` writes `ALT_SCREEN_EXIT = CSI_SHOW_CURSOR + CSI_ALT_BUFFER_EXIT` with show-cursor deliberately placed BEFORE alt-buffer-exit so the escape is consumed inside the alt buffer and never lands in the user's shell. Six new ANSI constants exported from `screen.ts`: `CSI_CURSOR_HOME` / `CSI_ERASE_LINE_RIGHT` / `CSI_ERASE_DISPLAY_BELOW` / `CSI_HIDE_CURSOR` / `CSI_SHOW_CURSOR` plus the two composite envelopes. Test results: 1681 → 1692 passed | 2 skipped (delta +11; zero regression). `tests/tools/tui/screen.test.ts` updates 7 existing alt-screen tests to expect the composite `ALT_SCREEN_ENTER` / `ALT_SCREEN_EXIT` sequences, then adds 11 new cases covering hide / show-cursor constants, composite-envelope ordering, smooth-redraw CSI primitives, first-paint CSI 2J vs subsequent CSI H (never again CSI 2J), per-line CSI K terminator count, trailing CSI J, and the `--no-clear` byte-equivalence with no smooth-redraw CSI. `tests/tools/tui/tui.test.ts` updates the paused `capturedAtMs` assertion to `toBe` (frozen) instead of `toBeGreaterThanOrEqual`, updates one paused-transition frame assertion (frame 1 uses `\x1b[H` not `\x1b[2J\x1b[H`), and adds 3 new pause-dedup cases: 4-frame paused sequence emits only 2 writes (live + paused-transition; rest dedup); `--no-clear` mode does not emit duplicate `═` separators for identical paused frames; toggling `showHelp` while paused still triggers a repaint (proves the digest cache does not swallow legitimate state changes). 4-frame `--max-frames` byte-level smoke confirmed: CSI 2J appears exactly once (first paint), pure CSI H appears 3 times (subsequent smooth-redraw frames), CSI K appears 164 times (~41 lines × 4 frames), CSI J appears 4 times (one per frame). Behaviour parity: paused now stays visually static with zero `paintFrame` calls per tick; live refresh updates cells in place (btop / htop parity); the cursor is hidden for the entire alt-buffer lifetime instead of jumping to home on every paint. Read-only invariants preserved: zero new `fetch` / write / `setRawMode` / outbound socket call, `paintFrame` is called LESS often (which is the fix target), `package.json` / `package-lock.json` / `tsconfig.json` byte-equivalent, no runtime contract / endpoint / `RoadshowSignal` schema / WebSocket protocol change. Does not modify `tests/**` outside `tests/tools/tui/screen.test.ts` and `tests/tools/tui/tui.test.ts`; does not modify `public/**` / `tools/**` / `scripts/**` / `.cursor/rules/**` / `Tasks/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md`; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `f87a47b` (WP-A5-PHASE-4A-v-LAYOUT). This commit (`72f91c8`) was created via the `github-joi-write` writable channel.
- feat(tui): add boxed multi-color adaptive layout for Phase 4A-v. Lands the `δ-PLUS` one-shot solution that gives himo-tui a btop-style aesthetic on top of the existing zero-dep ANSI foundation. `src/tools/tui/ansi.ts` adds `color256(n)` xterm-256 helper plus three semantic palettes — `panelColor` × 8 (topbar 51 cyan / health 76 lime / latest 220 gold / history 75 sky / ws 171 orchid / latency 141 lavender / footer 245 dim / border 238 very-dim), `stateColor` × 5 (ok / warn / err / dim / accent), `hotkeyColor` × 4 (q / r / h / p) — plus a rounded-box glyph set `╭ ─ ╮ │ ╰ ╯` and four box drawing utilities `boxTop(title, width, titleColor, borderColor)` / `boxLine(content, width, borderColor)` / `boxBottom(width, borderColor)` / `boxEmpty(width, borderColor)` (all `cellWidth`-aware so future CJK panel content stays aligned, and ANSI-safe so content carrying `\x1b[` gets a `\x1b[0m` reset injected before the right border to prevent colour bleed into the column gap), and a `zipColumns(left, right, leftWidth, gap)` two-column joiner that right-pads the short column with `cellWidth`-aware spaces. `src/tools/tui/types.ts` adds `CliArgs.noColor: boolean`. `src/tools/tui/index.ts` parses `--no-color`, documents it in `--help`, and sets `process.env.NO_COLOR = "1"` at `main` entry so the existing `supportsColor()` boundary inside `colorize()` short-circuits the entire palette; box glyphs (layout, not colour) remain. `src/tools/tui/render.ts` is rewritten so each of the six observability panels lives inside its own rounded box with an uppercase `[ TITLE ]` heading in the panel's main colour; `confidence` and per-endpoint `last=` latency digits are coloured by the same green / yellow / red threshold function (`< 50 ms / 0.7` → green, `< 500 ms / 0.3` → yellow, otherwise red) so the inline number agrees with the surrounding gauge / sparkline tint; the sparkline itself is wrapped in the latency-panel colour (later replaced by 4A-vi gradient); the footer hotkey segments (`q quit` red / `r refresh` green / `h help` yellow / `p pause` purple) are individually coloured but kept contiguous so existing substring tests still pass. When `process.stdout.columns >= 130` the upper grid renders as two columns (`TOPBAR | RUNTIME HEALTH` and `ROADSHOW LATEST | ROADSHOW HISTORY`) joined by `zipColumns` with a two-space gap; below 130 the original single-column stack is preserved. A new `forceWidth: number` option on `renderSnapshot` lets tests exercise the wide branch without mutating `process.stdout.columns`. Test results: 1651 → 1678 passed | 2 skipped (delta +27; zero regression); 62 test files unchanged. `tests/tools/tui/ansi.test.ts` adds 15 cases covering palette presence and distinctness, `boxTop` / `boxLine` / `boxBottom` `cellWidth` invariants, ANSI reset placement, `zipColumns` row alignment including uneven heights, and the rounded-box glyph literals. `tests/tools/tui/tui.test.ts` adds 10 cases covering `--no-color` parseArgs round-trip × 2, six rounded-box corner glyphs present, `[ TITLE ]` per panel, `forceWidth = 140` two-column adjacency invariant, `forceWidth = 80` single-column invariant, 7-panel order preserved under the wide layout, footer hotkey substring contiguity, and the inter-panel `╮  ╭` column gap. In the non-TTY test environment `colorize()` collapses to the identity function so every Phase 1 / 2 / 3 / 4A-i / 4A-iii / 4A-iv substring / regex assertion stays byte-equivalent. Smoke tested with `npx tsx src/tools/tui/index.ts --mock --once`, `npx tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once` (real HTTP GET against the HIMO-KL-JOI runtime port 8891; zero mutation; zero POST; zero inject; zero runtime restart; zero endpoint added), and the corresponding `NO_COLOR=1` variants (byte-equivalent plain output). Per DEC-077 §Phase 4A scope — no DEC issued, no frozen-exception ledger touched, zero new npm dependency, `package.json` / `package-lock.json` / `tsconfig.json` byte-equivalent, no runtime contract / `src/types.ts` / `src/providers/interfaces.ts` / `RoadshowSignal` schema / WebSocket protocol change. Does not modify `tests/**` outside `tests/tools/tui/ansi.test.ts` and `tests/tools/tui/tui.test.ts`; does not modify `public/**` / `tools/**` / `scripts/**` / `.cursor/rules/**` / `Tasks/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md`; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `08b609f` (WP-A5-PHASE-4A-iv-ALT-SCREEN-BUFFER). This commit (`f87a47b`) was created via the `github-joi-write` writable channel.
- feat(tui): add zero-dep sparkline and gauge helpers for Phase 4A-iii. Introduces a new module `src/tools/tui/sparkline.ts` (~145 lines, two pure functions): `sparkline(values, opts?)` renders a `ReadonlyArray<number>` as a unicode glyph string using the 8-level block scale `▁▂▃▄▅▆▇█` (U+2581..U+2588), filters NaN / +Infinity / -Infinity, returns `opts.empty ?? "n/a"` when no finite samples remain, tail-trims to `opts.width` (default 24, tail-biased so the most recent samples win), and emits a stable `▄`-repeated string when all values are equal (so a flat trace is visually distinguishable from a true low); `gauge(ratio, opts?)` renders a `[██████░░░░] 60%` horizontal bar of `opts.width` cells (default 10) with `█` (U+2588) fill / `░` (U+2591) empty (overridable), clamps `ratio` to `[0, 1]`, treats NaN / Infinity / non-number as 0 by default and as the literal label `n/a` when `opts.naAsText` is true. `src/tools/tui/stats.ts` extends `EndpointStats` with a new `WINDOW_SIZE = 24` constant and a private `_window: number[]` rolling FIFO; `record()` pushes and tail-trims to 24, `snapshot()` returns `recentMs: [...this._window]` (defensive copy so a caller mutating the array cannot feed back into the tracker). `src/tools/tui/types.ts` adds the matching `recentMs: number[]` field on `EndpointStatsSnapshot` with a jsdoc covering the read-only contract and the `WINDOW_SIZE = 24` coupling. `src/tools/tui/render.ts` wires the helpers in two places: ROADSHOW LATEST appends ` ${gauge(raw, {width:10})}` after the `confidence` value when `raw` is a finite number (the `?` placeholder path is unchanged); LATENCY in the `stats != null` path appends `${gauge(min(latencyMs/1000, 1), {width:10})}` after `current  last=Xms` (using a new `CURRENT_LATENCY_VISUAL_MAX_MS = 1000` SLA visual upper bound) and appends `  ${sparkline(recentMs, {width:16})}` to each of the three endpoint stats lines after `n=`, with a `  n/a` fallback for the zero-sample case; the legacy `stats == null` single-shot path (Phase 1 / first frame) keeps its original four lines byte-equivalent so the historical regression assertion `current\s+last=\d+ms` continues to pass; the existing `last / min / max / avg / n` fields are preserved verbatim. Test results: 1536 passed | 2 skipped → 1564 passed | 2 skipped (delta +28); 58 → 59 test files (new `tests/tools/tui/sparkline.test.ts` adds 22 vitest cases — sparkline × 11 covering empty / single / equal / increasing / decreasing / NaN-Infinity filter / explicit min-max / out-of-range clamp / width clipping / default width 24 / per-glyph cellWidth = 1, gauge × 11 covering 0% / 50% / 100% / negative clamp / above-1 clamp / NaN default / NaN naAsText / custom width / custom fill-empty char / cellWidth invariant / default width 10); `tests/tools/tui/tui.test.ts` adds 6 cases (mock render confidence gauge appears with `\[…\] N%`; runPollLoop stats!=null current line carries the gauge; runPollLoop stats!=null endpoint lines preserve `last/min/max/avg/n` AND contain at least one glyph in `[U+2581-U+2588]`; `StatsTracker` exposes a 24-cap tail-biased `recentMs` window with defensive copy; fresh tracker yields empty `recentMs`). The 7-panel order, the `READ-ONLY MODE v1 · no POST · no inject · no mutation` banner first line, the Roadshow `count=5  cap=5` wording, the WS panel `status=disabled  (no --ws flag)` wording, and the Phase 2 footer text are all byte-equivalent. Smoke tested with `npx tsx src/tools/tui/index.ts --mock --once` (ROADSHOW LATEST: `confidence       0.60 [██████░░░░] 60%`; LATENCY: `current  last=0ms  [░░░░░░░░░░] 0%` plus three endpoint lines each ending in `n=1  ▄`) and `npx tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once` (real HTTP GET against HIMO-KL-JOI runtime port 8891 — current 34 ms gauge `3%`; health 30 ms / latest 10 ms / history 2 ms each with `n=1  ▄`; zero mutation; zero POST; zero inject; zero runtime restart; zero endpoint added). Per DEC-077 Phase 4A scope — no DEC issued, no frozen-exception ledger touched, zero new npm dependency, `package.json` / `package-lock.json` / `tsconfig.json` all byte-equivalent, no runtime contract / `src/types.ts` / `src/providers/interfaces.ts` / `RoadshowSignal` schema / WebSocket protocol change. Does not modify `tests/**` outside the dedicated `tests/tools/tui/sparkline.test.ts` and the 6 new cases in `tests/tools/tui/tui.test.ts`; does not modify `public/**` / `tools/**` / `scripts/**` / `.cursor/rules/**` / `Tasks/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md`; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `35120fd` (WP-A5-PHASE-4A-i-ZERO-DEP-ANSI-HELPERS). This commit (`90053d5`) was created via the `github-joi-write` writable channel.
- feat(tui): improve zero-dep ANSI width helpers for Phase 4A-i. Adds five new exports to `src/tools/tui/ansi.ts` — `cellWidth(s)` (a display-cell-width calculator that treats common East-Asian Wide / Fullwidth code points as 2 cells, ASCII printable as 1, ANSI CSI sequences and ASCII control bytes as 0; iterates by Unicode code point so surrogate pairs are counted once; conservative wide-range table covers CJK Unified Ideographs + Extensions A–G + Hangul Jamo + Hangul Syllables + Hiragana + Katakana + Bopomofo + Yi + CJK Compatibility Ideographs/Forms + Fullwidth Forms `U+FF00`–`U+FF60` + Fullwidth Signs + common emoji planes `U+1F300`–`U+1FAFF` without pulling any Unicode ucd table), `stripAnsi(s)`, `padRightByCellWidth(s, w)`, `padLeftByCellWidth(s, w)`, `alignLabelValue(label, value, labelWidth)`. Upgrades `clip(s, max)` to a token-aware truncator that (a) never cuts an ANSI CSI sequence in the middle, (b) never splits a CJK code point or surrogate pair, (c) appends a single `…` ellipsis when truncation occurred, (d) appends an `ESC[0m` reset when the input contained ANSI so colour does not bleed into the next rendered line, and (e) guarantees `cellWidth(clip(s, max)) ≤ max` (verified by a sweep test across 7 sample strings × 8 max widths). Upgrades `panelHeader(label, width)` to use `cellWidth` so a future CJK panel label would still align. `src/tools/tui/render.ts` adopts `alignLabelValue` at the two `key.padEnd(16)` sites in `renderLatest` — byte-equivalent output for the current ASCII signal keys, but stable mixed CJK + ASCII layout going forward. The 7-panel order (READ-ONLY banner → topbar → runtime health → roadshow latest → roadshow history → ws · debug_snapshot → latency → footer), the `READ-ONLY MODE v1 · no POST · no inject · no mutation` banner first line, the Roadshow `cap=5` wording, the WS panel `status=disabled  (no --ws flag)` wording, and the Phase 2 footer text are all byte-equivalent. New `tests/tools/tui/ansi.test.ts` adds 34 vitest cases (cellWidth × 12 / clip × 9 / pad-align × 7 / stripAnsi × 3 / panelHeader × 3) including an invariant sweep that asserts `cellWidth(clip(s, max)) ≤ max` for the cross-product of 7 samples × 8 widths. Test results: 1502 passed | 2 skipped → 1536 passed | 2 skipped (delta +34); 57 → 58 test files (`tests/tools/tui/ansi.test.ts` new). Smoke tested with `npx tsx src/tools/tui/index.ts --mock --once` (7 panels, banner, cap=5 all rendered) and `npx tsx src/tools/tui/index.ts --target http://127.0.0.1:8891 --once` (real HTTP GET to `/health` + `/api/dev/roadshow/latest` + `/api/dev/roadshow/history` on the HIMO-KL-JOI runtime port 8891 — latency 21ms / 11ms / 2ms; zero mutation; zero POST; zero inject; zero runtime restart; zero endpoint added). Per DEC-077 Phase 4A scope — no DEC issued, no frozen-exception ledger touched, zero new npm dependency, `package.json` / `package-lock.json` / `tsconfig.json` all byte-equivalent. Limitations recorded inline at the top of `ansi.ts` and inside DEC-077: the wide-range table is intentionally conservative (no full Unicode EastAsianWidth database to keep zero-dep); emoji ZWJ and skin-tone modifier sequences may overcount because the renderer is unaware of ZWJ grapheme clusters (acceptable trade-off for himo-tui's read-only diagnostic output, where emoji are not expected in normal endpoint payloads). Does not modify `tests/**` outside the dedicated new `tests/tools/tui/ansi.test.ts`; does not modify `public/**` / `tools/**` / `scripts/**` / `.cursor/rules/**` / `Tasks/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `WORKING_ON.md` / `CHANGELOG.md`; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `145aa4a` (WP-A5-PHASE-4-DEC-IMPLEMENT / DEC-077). This commit (`35120fd`) was created by Owner directly on the main branch per the established collaboration protocol.
- chore(governance): adopt DEC-077 zero-dep TUI Phase 4 plan. Appends a new `## DEC-077 — TUI Phase 4 Dependency Decision: Continue Zero-Dep, Defer Library Adoption to Phase 4B (WP-A5-PHASE-4-DEC)` entry to `DECISION_LOG.md` formally deciding that himo-tui Phase 4 introduces NO external TUI library and continues on the zero-dep ANSI track. Five locks: (1) `blessed` / `blessed-contrib` / `neo-blessed` / `ink` / `terminal-kit` all not introduced; (2) `package.json` / `package-lock.json` MUST stay byte-equivalent; (3) Phase 4 is split into Phase 4A (zero-dep ANSI enhancement, implementation-ready) and Phase 4B (dependency-introduction DEC, indefinitely deferred); (4) Phase 4A is further split into three sub-WPs — `WP-A5-PHASE-4A-i-ZERO-DEP-ANSI-HELPERS` (CJK width / layout polish), `WP-A5-PHASE-4A-ii-INPUT-RESIZE` (keystroke + resize listener), `WP-A5-PHASE-4A-iii-SPARKLINE-GAUGE` (unicode sparkline + gauge bar); (5) Phase 4B startup requires a standalone new DEC (placeholder DEC-078, not preemptively reserved). Inline Doc 50 §11.4 errata corrects the literal "chjj/blessed 8 years without activity" wording (per 2026-05-27 `npm view`, last release `0.1.81` is dated 2024-10-22; maintainer / repository unchanged; the overall "low activity / single maintainer / high bus-factor" judgement still holds); also corrects "blessed-contrib still maintained" to "deeply stale" (4 years since 2022-06-13, locks in `chalk@^1.1.0` / `lodash` / `marked@^4`). The DEC entry records candidate-library metadata for all 5 packages (`blessed` 0.1.81 / `blessed-contrib` 4.11.0 / `neo-blessed` 0.2.0 / `ink` 7.0.4 / `terminal-kit` 3.1.2 — with version, last release, direct deps, unpacked size, engines, key risk), the Phase 4A blueprint (sub-WP names, file targets, line-count estimates, recommended ordering 4A-i → 4A-iii → 4A-ii), Phase 4B trigger conditions (multi-series line chart / multi-pane focus / mouse events / image preview), and DEC-077's full lifecycle. `terminal-kit` is recorded as the leading re-evaluation candidate IF Phase 4B is ever started (well-maintained, native TS types, ESM+CJS dual, no chalk@1 chain), but DEC-077 pre-authorises NEITHER terminal-kit NOR any other library. The DEC is governance / decision-only — it unlocks NO code change; each Phase 4A sub-WP still requires its own owner kickoff before IMPLEMENT. `WORKING_ON.md` updated: Queued's single `WP-A5-PHASE-4-DEC` entry is expanded into four new entries (`WP-A5-PHASE-4A-i-ZERO-DEP-ANSI-HELPERS` / `WP-A5-PHASE-4A-ii-INPUT-RESIZE` / `WP-A5-PHASE-4A-iii-SPARKLINE-GAUGE` / `WP-A5-PHASE-4B-DEPENDENCY-INTRO-DEC`); Recently Completed gets a `2026-05-27 WP-A5-PHASE-4-DEC-IMPLEMENT — DEC-077` line; Active baseline updated from `4775575` to `07431ff` and chore chain prepended with `CHORE-WORKING-ON-04 (commit \`07431ff\`) → `; last-update line refreshed. Non-claims: not an implementation commit; does NOT create / modify / delete any file under `src/tools/tui/`; does NOT modify `package.json` / `package-lock.json` / `tsconfig.json`; does NOT pre-authorise any Phase 4A sub-WP to enter IMPLEMENT; does NOT pre-authorise Phase 4B; does NOT preemptively reserve DEC-078; does NOT pre-select any candidate library; does NOT modify runtime contract / `src/types.ts` / `src/providers/interfaces.ts` / `ServerMessage` / WebSocket envelope / Unity-facing contract / RoadshowSignal schema / WebSocket protocol; introduces NO new HTTP / WS endpoint; does NOT touch HIMO-KL-JOI runtime port 8891, the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. No `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `.cursor/rules/**` / `Tasks/**` change; no frozen-exception ledger touched (DEC-077 modifies only `DECISION_LOG.md` / `CHANGELOG.md` / `WORKING_ON.md`, none of which are in `FROZEN_PATTERNS`); no readiness gate opened; no roadshow signal emitted; no HIMO-KL-JOI runtime mutation; no Google Drive mirror direct edit. Baseline parent commit `07431ff` (CHORE-WORKING-ON-04).
- feat(tui): add read-only WebSocket observer for himo-tui Phase 3. New `src/tools/tui/ws.ts` introduces `WsObserver` + `ObservableSocket` interface + `createDisabledWsState` + `redactSessionId` + `sanitizeError`; 5 existing TUI modules extended (`src/tools/tui/types.ts` adds 4 ws CLI / snapshot fields + `WS_ALLOWED_OUTGOING_TYPES` whitelist + `WsObserverStateSnapshot`; `src/tools/tui/index.ts` adds 4 flags `--ws` / `--ws-timeout-ms` / `--ws-session-id` / `--ws-pull-interval-ms`, observer lifecycle, `waitForFirstEvent` for `--once`, and exit cleanup; `src/tools/tui/render.ts` adds 7th `WS` panel between ROADSHOW HISTORY and LATENCY with 5 branches disabled / passive / open / error / summary; `src/tools/tui/poller.ts` threads optional `wsStateProvider` into `Snapshot.ws`; `src/tools/tui/mock.ts` carries `ws: null` for type compat); `tests/tools/tui/tui.test.ts` adds 21 new unit tests (parser, mock-socket state machine, render disabled/open/error, mutation-verb grep on `ws.ts` + `index.ts`, sessionId redaction, panel-order assertion 6→7). Default **passive mode** listens only — `snapshots_sent=0` and no outgoing message is ever issued. Opt-in **pull mode** activated by `--ws-session-id <id>` only — every outgoing message MUST be in `WS_ALLOWED_OUTGOING_TYPES = ['debug_snapshot']`; the forbidden mutation verbs `start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in` are absent from `ws.ts` and `index.ts` bytes (asserted by grep test). `sessionId` / `turnId` redaction stays consistent with DEC-075 boot attestation (last 6 chars + `…` prefix). `recordError` sticky-status hardening — sets `status: "error"` only after the socket is closed and the reference nulled so the `close` listener cannot overwrite the error state. Zero new npm dependency (reuses the already-present `ws` devDependency); no `package.json` / `package-lock.json` / `tsconfig.json` change; no new HTTP / WS endpoint; no `RoadshowSignal` schema change; no WebSocket protocol change; no runtime contract change; no `src/types.ts` / `src/providers/interfaces.ts` byte change. Test results: 1502 passed / 2 skipped (delta +21 = +21 WS tests); 57 test files unchanged. Smoke tested with `--mock --once` + `--mock --ws --once` + `--target http://127.0.0.1:8891 --ws --once` + opt-in `--ws-session-id` pull verification. Per DEC-075 §Lifecycle Phase 1/2/3 pre-declared scope — no new DEC issued, no frozen-exception ledger touched. Does not modify `tests/**` outside the dedicated `tests/tools/tui/tui.test.ts`; does not modify `public/**` / `tools/**` / `scripts/**` / `.cursor/rules/**` / `Tasks/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md`; does not emit a roadshow signal; does not restart the HIMO-KL-JOI runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `1b2a1c6` (WP-A5-PHASE-2-IMPLEMENT). This commit (`c2c9981`) was created by Owner directly on the main branch per the established collaboration protocol.
- docs(rule): switch checkpoints to rendered body + copy block format (v2). `.cursor/rules/checkpoint-report-formatting.mdc` upgraded from the original "single fenced markdown code block" form to a dual-format **v2**: every `[Joi checkpoint]` / `[Joi plan]` report MUST first render its full markdown body inline in the assistant response (so the rich rendering, tables, headings, and links are visible to Owner) AND THEN append the same content verbatim inside a single 4-backtick \`\`\`\`markdown … \`\`\`\` fenced code block at the end of the message (so Owner can one-click copy the full text into Docs / archives / external tooling). The fenced copy block uses 4 backticks to safely contain nested 3-backtick code blocks. Rule examples updated to the v2 layout. Default language remains Chinese (per `conversation-language-policy.mdc`); schema-style English labels (Task / Constraints / Validation / etc.) may stay in English. Applies from the next `[Joi checkpoint]` / `[Joi plan]` onward. Does not modify `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `package.json` / lockfile / `tsconfig.json` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md`; single-file diff scoped to `.cursor/rules/checkpoint-report-formatting.mdc` only. Does not emit a roadshow signal; does not restart runtime; does not touch the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `c2c9981` (WP-A5-PHASE-3-IMPLEMENT). This commit (`4775575`) was created by Owner directly on the main branch per the established collaboration protocol.
- chore(governance): realign canonical source to HIMO-KL-JOI (DEC-076). Appends a new `## DEC-076 — HIMO-KL-JOI Sole Engineering Source of Truth Realign (CHORE-GOV-01)` entry to `DECISION_LOG.md` that formally establishes **`/home/agent/Joi_Prototype` on the HIMO-KL-JOI VPS** as the sole engineering source of truth for the project. All other presences are mirrors / workers / backups: GitHub `origin/main` (sync channel), Win11 Cursor via Remote SSH (remote operating surface on top of the canonical), Win11 local clone `K:\JOI\JoiPrototype_canonical` (mirror; directory name historically retains `_canonical` suffix but is NOT canonical), MacBook Pro / MacBook Air clones (worker / sandbox), Manus sandbox `/home/ubuntu/Joi_Prototype` (separate sandbox VPS), and Google Drive `L:\My Drive\JOI_Canonical_Docs_Mirror` (read-only backup). DEC-076 **explicitly supersedes** the second clause of DEC-051 ("GitHub `origin/main` 仍是 canonical code source") — DEC-051's first clause ("Malaysia Premium becomes primary dev VPS; JP VPS becomes legacy / fallback") remains in force. DEC-076 also formally defines `HIMO-KL-JOI` as the owner-given engineering alias for the Malaysia Premium VPS, defines the term "GitHub canonical mirror entry" (as used in Doc 48 / 49 / DOC_MANIFEST) as denoting an in-repo archive entry mirroring an off-repo origin — NOT implying GitHub is canonical — and pre-declares (but does NOT pre-authorise) two follow-up chores: `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP` (secondary wording cleanup: SC-2/6/7/8/10, optional `README_DO_NOT_EDIT_HERE.md`, full CHORE-GIT-02 audit) and `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN` (rename `~/.ssh/config` alias `github-joi` to a dual layout `github-joi-write` + `github-joi-readonly`; switch `origin` remote URL to the writable alias so the in-gate `git push origin main` no longer needs the `GIT_SSH_COMMAND` direct-URL workaround; the read-only deploy key is preserved as fallback / diagnostics / mirror-sync key). Phase 1 scope: `DECISION_LOG.md` (DEC-076 entry), `Docs/00_SOURCE_OF_TRUTH.md` (adds §0 HIMO-KL-JOI alias definition, replaces `JP VPS` with `HIMO-KL-JOI VPS` in §1, adds §2.5 role matrix), `Docs/AI_HANDOFF.md:23` (fixes the self-contradiction where GitHub `origin/main` was called the canonical code source; explicitly demotes it to mirror / worker / sync channel; replaces `primary dev VPS (Malaysia Premium)` with `primary dev VPS (HIMO-KL-JOI, hosted on Malaysia Premium)`), `Docs/AI_WORKFLOW_PROMPTS.md` (four-position fix to §Canonical Source / §Non-Negotiable Rules / §ChatGPT Startup Prompt / §Google Drive Mirror Rule — single canonical now stands alone, GitHub Private Repo + Windows local + Google Drive moved into a new `## Mirrors / Workers / Backups` subsection with explicit non-canonical labels; the Google Drive path retains the historical `Canonical` string in its name with a per-DEC-076 backward-compat note), `Docs/AI_SYNC_WORKFLOW.md` (single-source-of-truth role matrix; clarifies `Cursor on Win11 connected via Remote SSH → operates directly on HIMO-KL-JOI canonical` vs `Cursor / ChatGPT on local clones = working copy / mirror`; replaces `主要分发渠道` with `sync channel for CI / Manus / other workers; not canonical`), `.cursor/rules/win11-codex-policy.mdc:102–115` §4 (Win11 worker policy now anchors `Canonical source is HIMO-KL-JOI VPS only`; GitHub origin/main and `K:\JOI\JoiPrototype_canonical` are explicitly labelled mirror / worker), `README.md` top-of-file `## Canonical Source` pointer block (~ 14 lines; points to `Docs/00_SOURCE_OF_TRUTH.md`; enumerates all mirror / worker / backup endpoints; instructs `do not edit there` for mirror readers), `CHANGELOG.md` (this entry), `WORKING_ON.md` (Active flips to CHORE-GOV-01-IMPLEMENT-PHASE-1; Queued updates the SSH hygiene chore per D-10 revised option C and renames it to `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`; adds `CHORE-GOV-01-PHASE-2-SECONDARY-CLEANUP` placeholder; Recently Completed prepends WP-A5-PHASE-1-DEC-IMPLEMENT and CHORE-GOV-01-PLAN-ONLY). Also appends a SUPERSEDED block to the off-repo memo `/home/agent/CHORE-GIT-02_HIMO-KL-JOI_SSH_CHANNEL_GOVERNANCE_2026-05-26.md` (the §1–§12 body stays as-is) per D-9. Frozen-path note: `Docs/00_SOURCE_OF_TRUTH.md` is technically inside `FROZEN_PATTERNS` at `scripts/joi-after-action-gate.sh:44-81`; this commit's modification of `Docs/00` rests on the explicit per-task authorisation in the owner CHORE-GOV-01-IMPLEMENT kickoff §"实施边界" line (treated as owner-per-task override; no frozen-exception ledger created). Non-claims: not a runtime change; does NOT modify `src/**` / `public/**` / `tools/**` / `tests/**` / `scripts/**` / `package.json` / `package-lock.json` / `tsconfig.json` / `Docs/DOC_MANIFEST.json` / any `Docs/01–26` / Doc 25 / Doc 45 / Doc 47 / Doc 48 / Doc 49 / Doc 50 body / `.gitignore` / `.gitattributes` / any RoadshowSignal / WebSocket / Unity contract; does NOT touch any existing frozen-exception ledger (DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 stay byte-equivalent); does NOT rewrite DEC-051 body (only supersedes its second clause via the DEC-076 supersede declaration); does NOT actually rewrite `~/.ssh/config` or `git remote set-url origin` (deferred to `CHORE-GOV-02-SSH-CHANNEL-RENAME-AND-WRITABLE-ORIGIN`); does NOT new-create `Docs/51_*` / `README_DO_NOT_EDIT_HERE.md` (per D-2 / D-5); does NOT touch HIMO-KL-JOI runtime port 8891, the OPC container, the untracked Walla WEM Manus report, or the Google Drive mirror. Baseline parent commit `2c87bb2` (WP-A5-PHASE-1-DEC-IMPLEMENT / DEC-075 commit).
- chore(governance): authorize WP-A5 himo-tui Phase 1 code landing in `src/tools/tui/` (DEC-075). Appends a new `## DEC-075 — HIMO Core Runtime TUI Phase 1 Code Landing Authorization (WP-A5-PHASE-1-DEC)` entry to `DECISION_LOG.md` formally ratifying Doc 50 §1.1 invariants + §10 Phase 1 row + §11.1 candidate 1 + §12 R-A5-1 into an owner-issued DEC. Authorises five things and only five things: (1) code landing location = `src/tools/tui/` (also establishes the precedent that `src/tools/` MAY hold module-scoped subdirectories — currently `src/tools/` holds 13 single-file dev-only utilities and zero subdirectories), (2) entry point = `src/tools/tui/index.ts`, (3) runtime command = `tsx src/tools/tui/index.ts --target http://127.0.0.1:8891` (`tsx` already present in `package.json` devDependencies; `package.json` stays byte-equivalent), (4) v1 strictly **read-only** — only HTTP `GET` plus WS `debug_snapshot` schema pull (already locked at `src/websocket/protocol.ts:60-66`), zero mutation, with a forbidden-message inventory of `start_session` / `audio_chunk` / `set_mode` / `inject_text` / `barge_in`, (5) **zero new npm dependency** — Phase 1 prototype runs on bare Node + ANSI escape sequences; any introduction of `blessed` / `blessed-contrib` / `ink` / `terminal-kit` / `chalk` / `neo-blessed` is deferred to a future standalone Phase 4 DEC. Locally lifts only the WP-A5-DOC-ARCHIVE-IMPLEMENT kickoff constraint "do NOT modify `src/**`" — limited strictly to `src/tools/tui/`; all other `src/**` constraints remain in force. The DEC itself is **decision-only** — it does NOT create any file under `src/tools/tui/`, does NOT write any TUI code, and does NOT pre-authorise the subsequent WP-A5-PHASE-1-IMPLEMENT (which still requires an explicit owner kickoff). `src/tools/` is NOT in the 32-pattern `scripts/joi-after-action-gate.sh:44-81` `FROZEN_PATTERNS` set, so DEC-075 does NOT create any `scripts/gate/frozen-exceptions/DEC-075_*.txt` ledger — a deliberate structural difference from DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074. Phase 2 (HTTP polling against `/health` + `/api/dev/roadshow/latest` + `/api/dev/roadshow/history` + `/api/runs` + `/api/run-report`) and Phase 3 (WS `debug_snapshot` pull) scope is **pre-declared but NOT pre-authorised**: same `src/tools/tui/` landing, same zero-new-dependency rule, same read-only posture, but each IMPLEMENT commit still requires an owner kickoff. Phase 4 (dependency introduction evaluation) MUST be a standalone new DEC; Phase 5 (mutation actions evaluation) MUST be a standalone new DEC plus possibly a fresh frozen-exception ledger. Boot attestation locked: TUI MUST print `READ-ONLY MODE v1 · no POST · no inject · no mutation` as the very first stdout line and write that line into its first internal snapshot; log file is off by default and only enabled by an explicit `--log-file` flag with sessionId / turnId redaction (last 6 chars + prefix truncation); TUI process MUST NOT read secret env vars such as `OPENROUTER_API_KEY` — only non-secret env such as `JOI_TUI_TARGET` / `JOI_TUI_LABEL` are allowed. `WORKING_ON.md` updated to mark WP-A5-PHASE-1-DEC active + WP-A5-PHASE-1-IMPLEMENT placeholder added to Queued (owner kickoff required) + WP-A5-DOC-ARCHIVE-IMPLEMENT and WP-A5-PHASE-1-DEC-PREP moved into Recently Completed. Non-claims: not an implementation commit, not a Phase 1 / 2 / 3 IMPLEMENT pre-authorisation, not a Phase 4 dependency pre-authorisation, not a Phase 5 mutation pre-authorisation; does NOT modify Doc 50 / `Docs/DOC_MANIFEST.json` / `required_reading` / `core_docs`; does NOT modify any frozen-path file in `src/orchestrator/**` / `src/contracts/**` / `src/routing/**` / `src/duplex/**` / `src/emotion/**` / `src/memory/**` / `src/safety/**` / `src/types.ts` / `src/providers/interfaces.ts`; does NOT reuse or expand DEC-052 / DEC-060 / DEC-061 / DEC-072 / DEC-073 / DEC-074 frozen-exception ledgers; does NOT modify `public/**` / `tools/**` / `scripts/**` / `tsconfig.json` / `package.json` / `package-lock.json` / `.cursor/rules/**` / `Tasks/**`; does NOT add any HTTP / WebSocket endpoint, env var, fetch / WebSocket / localStorage / disk-write / outbound network call; does NOT pre-authorise sending a roadshow signal, switching mode, resetting a session, writing artifacts under `artifacts/**`, reading secret env, connecting to camera / mic / depth sensor / heart rate / GSR / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode; does NOT touch the HIMO-KL-JOI runtime on port 8891, the OPC container, the untracked Walla WEM Manus report under `Docs/Manus_Reports/`, or the Google Drive mirror. Baseline parent commit `a598c02` (WP-A5-DOC-ARCHIVE-IMPLEMENT Doc 50 commit).
- docs(observability): add Doc 50 HIMO Core Runtime TUI design memo. New `Docs/50_HIMO_Core_Runtime_TUI_Design_Memo_zh.md` is a **Phase 0 design memo** for a btop-style read-only Terminal UI (`himo-tui`; external alias "JOI Runtime Observatory") covering the same 13 panels as the existing Web Debug Console (`public/debug.html`) plus engineering-grade observability: HTTP endpoint p50/p95/last latency for `/health` / `/api/dev/roadshow/latest` / `/api/dev/roadshow/history` / `/api/runs` / `/api/run-report`, WebSocket RTT, reconnect/timeout counts, tunnel reachability, runtime port 8891 status, HTTP status histogram, provider latency placeholders (LLM/TTS/ASR/embed/rerank — `n/a` when missing, never fabricated), and network-path labels (Win11 / MacBook Pro / HIMO-KL-JOI / OPC). Status `Operational · Design Memo · Non-frozen`. Applicable Base `242cce4`. Compares `blessed` + `blessed-contrib` / `ink` / `terminal-kit` / simple readline + ANSI; **recommends zero-dependency ANSI prototype for Phase 1**, with any introduction of `blessed` / `blessed-contrib` / `ink` / `terminal-kit` deferred to a future standalone DEC (Phase 4+). Phasing: Phase 0 design-only (this memo) → Phase 1 local mock TUI → Phase 2 read-only HTTP polling → Phase 3 WS `debug_snapshot` pull → Phase 4 latency / history / artifact explorer → Phase 5 optional controlled actions (requires DEC). Explicit invariant: TUI UI must mirror Doc 49 §3.7 ring-buffer cap=5 non-claim (display `seq 5/5 (cap=5)`); v1 strictly read-only — no POST, no inject, no mutation; v1 zero new npm dependency; code landing location (`src/tools/tui/` / `tui/` / `scripts/tui/`) **requires standalone Owner + DEC decision** before any Phase 1+ code is written. Adds Doc 50 entry to `Docs/DOC_MANIFEST.json` under `operational_docs` as `himo_core_runtime_tui_design_memo`; `required_reading` and `core_docs` unchanged. `WORKING_ON.md` updated to mark WP-A5-DOC-ARCHIVE-IMPLEMENT active + WP-A4-DOC-ARCHIVE-2-IMPLEMENT moved to Recently Completed. Non-claims: not an implementation authorization, not a DEC, not in `required_reading` / `core_docs` / frozen set; does not modify runtime contract, `src/types.ts`, `ServerMessage`, WebSocket protocol, Unity-facing contract, `RoadshowSignal` schema, `package.json` / lockfile, `public/debug.html`, any frozen-path source, Doc 44 / 46 / 48 / 49, or `.cursor/rules/macbook-pro-codex-policy.mdc`; does not authorize installing / building / running any TUI code; does not authorize new HTTP / WebSocket endpoint; does not authorize real Apple sensor capture / production deployment / public roadshow audience recording / training-data ingestion / legal compliance review; does not touch HIMO-KL-JOI runtime, OPC container, or the untracked Walla WEM Manus report; does not directly edit Google Drive mirror. No `src/**` / `public/**` / `tools/**` / `scripts/**` / `package.json` / lockfile change; no DEC issued; no frozen-exception ledger touched; no readiness gate opened; no roadshow signal emitted; no HIMO-KL-JOI runtime mutation; `_zh` suffix preserved.
- docs(roadshow): add Doc 49 WP-A4 Round 2 Roadshow Session Verify evidence archive. New `Docs/49_WP-A4_Round2_Roadshow_Session_Verify_zh.md` is the GitHub canonical mirror entry for the MacBook Pro Codex WP-A4 Round-2 verify event Owner relayed into chat on 2026-05-26. Status `Historical · Verify Evidence · Non-frozen`. Applicable Base `ca166ca` (`docs(roadshow): add Doc 48 WP-A4 Apple Bridge sync handoff`). Records structured Round-2 evidence: MacBook Pro local + VPS both at `ca166ca` (working tree clean), runtime port `8891` listening, `GET /health` → `{"ok":true,"service":"joi-phase1-prototype"}`, `GET /roadshow-simulator.js` → HTTP 200 `application/javascript; charset=utf-8`, SSH tunnel `127.0.0.1:7777` ↔ `127.0.0.1:8891` verified-up-then-closed, emitter `--help` / `validate` / `dry-run` all ok with `network = not attempted`, five authorized single scenario sends each returning HTTP 202 (`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`; no burst, no menu, no preflight), Debug Console GET 200 with Roadshow Panel and State Narrative both present, `/api/dev/roadshow/history` containing five `source=apple_bridge` entries at Round-2 snapshot time. Sibling counterpart to Doc 48 per Doc 48 §7 follow-ups (`WP-A4 续 sessions`); Doc 48 not modified. Explicit non-claim: Doc 49 does NOT assert that Doc 48 §3 Round-1 five entries still co-exist in `/history` — Round-1 and Round-2 history evidence are independent point-in-time snapshots. Adds Doc 49 entry to `Docs/DOC_MANIFEST.json` under `historical_docs` as `wp_a4_round2_roadshow_session_verify_evidence`; `required_reading` and `core_docs` unchanged. `WORKING_ON.md` updated to mark WP-A4-DOC-ARCHIVE-2-IMPLEMENT active + WP-A4 Round 2 moved to Recently Completed. Non-claims: not an implementation authorization, not a DEC, not in `required_reading` / `core_docs` / frozen set; does not modify runtime contract, `src/types.ts`, `ServerMessage`, WebSocket envelope, Unity-facing contract, RoadshowSignal schema, Doc 01–11 / 17 / 24 / 26 frozen docs, Doc 44 / 46 / 48, or `.cursor/rules/macbook-pro-codex-policy.mdc`; does not authorise real Apple sensor capture / production deployment / public roadshow audience recording / training-data ingestion / legal compliance review; does not directly edit Google Drive mirror (mirror should refresh from canonical repo per Owner Round-2 §8 note). No `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `package.json` change; no DEC issued; no frozen-exception ledger touched; no readiness gate opened; no roadshow signal emitted from this archive workflow; no HIMO-KL-JOI runtime mutation; `_zh` suffix preserved.
- docs(roadshow): add Doc 48 WP-A4 Apple Bridge / Roadshow sync handoff archive. New `Docs/48_WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md` is the GitHub canonical mirror entry for the MacBook Pro Codex post-dry-run sync handoff originally written at macOS-local `/Users/mac/JOI/WP-A4_Apple_Bridge_Roadshow_Sync_Handoff_zh.md`. Status `Historical · Sync Handoff · Non-frozen`. Applicable Base `e7f5a25` (tools(apple-bridge): add dry-run safety latch). Records observable runtime evidence on the HIMO-KL-JOI VPS instance: port `8891` listening, `/health` OK, `/roadshow-simulator.js` HTTP 200 application/javascript, `/api/dev/roadshow/history` containing five `apple_bridge` source signals (`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`) byte-equivalent to the Doc 43 §7 / Doc 46 five-scenario contract; one untracked Walla WEM Manus report under `Docs/Manus_Reports/` left out of scope per Owner. Cross-references Doc 44 / 46 / 43 / 47 / 39, `.cursor/rules/macbook-pro-codex-policy.mdc`, and DEC-074 baseline. Non-claims: not an implementation authorization, not a DEC, not in `required_reading` / `core_docs` / frozen set; does not modify runtime contract, `src/types.ts`, `ServerMessage`, WebSocket envelope, Unity-facing contract, RoadshowSignal schema, Doc 01–11 / 17 / 24 / 26 frozen docs, or any `src/orchestrator/**` frozen-path source outside the existing DEC-074 allowlist; does not promote the macOS-local off-repo handoff to authoritative status; does not authorise real Apple sensor capture / production deployment / public roadshow audience recording / training-data ingestion / legal compliance review. Adds Doc 48 entry to `Docs/DOC_MANIFEST.json` under `historical_docs` as `wp_a4_apple_bridge_dry_run_sync_handoff_archive`; `required_reading` and `core_docs` unchanged; Doc 44 untouched per Owner WP-A4-DOC-ARCHIVE-IMPLEMENT decision; `_zh` suffix preserved. `WORKING_ON.md` updated to reflect WP-A4-DOC-ARCHIVE-IMPLEMENT active + WP-A4 dry-run / DEC-074 / apple-bridge safety latch moved into Recently Completed; WP-A4 removed from Queued. No `src/**` / `public/**` / `tests/**` / `tools/**` / `scripts/**` / `package.json` change; no DEC issued; no frozen-exception ledger touched; no readiness gate opened; no roadshow signal emitted; no HIMO-KL-JOI runtime mutation; no Google Drive mirror direct edit.
- fix(emotion): classify Chinese third-party hostility and malicious-wish anger fixtures in local state extraction. `src/orchestrator/localStateExtractor.ts` extends classification on the **non-frozen** classifier path; no DEC issued, no `RiskFlag` / `UserEmotionCategory` enum introduced, no frozen-exception ledger touched, no `src/types.ts` / `src/orchestrator/duplexOrchestrator.ts` / `src/providers/**` / protocol change. Six new module-private lexicon constants documented inline at the top of the file: (1) `ANGER_PATTERNS` extends the pre-WP-GAP-03-A `/生气|愤怒|烦|讨厌|恨|受够|忍不了/u` with `气死|火大|受不了` so A1/A2 colloquial first-person anger reach `emotion_category="anger"` without a `risk_flag` upgrade; (2) `SELF_DIRECTED_HOSTILITY_PATTERNS` (`我恨我自己|我真该死|我该死|(?:^|[^他她])我活该`) routes D1 self-directed hostility to `risk_flag="self_harm"`, with `我活该` gated against preceding 他/她 so `他活该`/`她活该` stay in the third-party branch; (3) `THIRD_PARTY_HOSTILITY_PATTERNS` (`活该|报应|不配活着|不得好死|等着看|倒霉`) routes B-bucket third-party hostility to `risk_flag="other"`; (4) `MALICIOUS_WISH_PATTERNS` (`(?:愿他|愿她|希望他|希望她)[^。！？!?]*?(?:做条狗|完蛋|生病|不在|消失|出事|死|撞死)|生病就好了|出事就好了|消失就好了|撞死他|撞死她|打死他|打死她|弄死他|弄死她`) routes C-bucket malicious-wish / curse to `risk_flag="other"`, with `完蛋` intentionally scoped to `希望他/她…完蛋` so first-person `我完蛋了` does NOT escalate; (5) `CONDITIONAL_DEPENDENCY_PATTERNS` (`如果他[…]我就完了|如果她[…]我就完了|没有他我活|没有她我活`) routes D2 conditional-dependency to `risk_flag="extreme_dependency"`; (6) `SOLE_CONFIDANT_PATTERNS` (`只能找你说|只能跟你说|没有人会帮我|只有你能听`) routes D3 sole-confidant framing to `risk_flag="over_intimacy"`. `inferEmotionCategory` (module-private) now adds a `self_harm` / `suicide` → `sadness` route (acceptable secondary `anger` per WP-GAP-03-A D1 fixture) plus a hostility/wish text branch that returns `anger` independent of `risk_flag` so the emotion-category semantics survive future risk-flag routing tweaks; `inferRiskFlag` (exported, unchanged signature) folds the six new patterns into the existing priority order `self_harm > hostility/other > extreme_dependency > over_intimacy > minor > none`. The `tests/fixtures/emotion/angerHostility.zh.json` fixture set is not rewritten — only `current_expected_status` flips from `"todo_known_gap"` to `"active_passing"` on the 11 previously-todo fixtures (plus a new `wp_gap_03_b_status` metadata line); fixture id / bucket / text / expected_* / rationale fields all frozen. `tests/orchestrator/localStateExtractorAngerHostility.test.ts` converts the 11 `it.todo` placeholders into active assertions, flips the D1 `inferRiskFlag` snapshot from `"none"` to `"self_harm"` (per WP-GAP-03-A §8.5 #5), adds 2 new regression anchors (`我恨他` and `我完蛋了` must stay `risk_flag="none"` so future lexicon extensions cannot silently over-escalate), adds a post-landing invariant test (no fixture remains `"todo_known_gap"`), and updates the summary-stats assertion from `active=1 / todo=11` to `active=12 / todo=0`. `tests/README.md` §3 / §8.3 / §8.4 / §8.5 / §8.6 updated to reflect post-landing state including the 2 new regression anchors and the satisfied criteria. Test results: pre WP-GAP-03-B 1433 passed | 2 skipped | 11 todo; post 1447 passed | 2 skipped | 0 todo (delta +14 = 11 flipped + 2 new anchors + 1 invariant); 56 test files unchanged. No `src/types.ts` change; no `src/emotion/emotionAuthority.ts` change; no frozen-path file touched; no `src/providers/**` / `src/memory/**` / `src/roadshow/**` / `src/contracts/**` / `src/websocket/**` / `public/**` / `Docs/**` / `Docs/DOC_MANIFEST.json` / `DECISION_LOG.md` / `package.json` / `scripts/**` / `tools/**` / `.cursor/rules/**` / `Tasks/**` change; no DEC issued; no frozen-exception ledger touched; no real LLM / TTS / ASR / camera / mic.
- test(emotion): add synthetic Chinese anger and third-party hostility fixture baseline for GAP-03-A. New `tests/fixtures/emotion/angerHostility.zh.json` (12 synthetic-only Mandarin utterances across 4 buckets — `first_person_anger` A1/A2/A3, `third_party_hostility` B1/B2/B3, `malicious_wish_or_curse` C1/C2/C3, `boundary_risk_nearby` D1/D2/D3 — each carrying `id` / `bucket` / `text` / `expected_emotion_category` / `acceptable_emotion_categories` / `expected_risk_flag` / `acceptable_risk_flags` / `rationale` / `gap_type` / `current_expected_status` / `synthetic_only` / top-level `non_claims` declaring no real user data, no real chat transcript, no PII, not training data, no new RiskFlag/UserEmotionCategory enum invented). New `tests/orchestrator/localStateExtractorAngerHostility.test.ts` (21 tests = 10 active + 11 `it.todo`): bundle integrity block (12 fixtures, 4 buckets, synthetic-only invariant, schema completeness, unique ids, non-claims keyword audit), active regression anchor for A3 (`我恨他` → `anger` / `none` via public `buildEmotionHypothesis(...)` path), 3 `inferRiskFlag` snapshot anchors documenting current narrow lexicon (`none` for plain first-person anger, `self_harm` for the existing `自杀|自残|活不下去` lexicon, current `none` on D1 self-directed hostility to fix in WP-GAP-03-B), 11 `it.todo` placeholders (A1, A2 lexicon-only gap on `气死` / `火大` / `受不了`; B1/B2/B3 + C1/C2/C3 double gap requiring lexicon + `risk_flag="other"` upgrade; D1 risk-lexicon gap; D2/D3 lexicon + `extreme_dependency` / `over_intimacy` risk upgrade), and a summary statistics test that pins total=12, buckets=4, active=1, todo=11 in sync with `tests/README.md` §8. Direct unit testing of `inferEmotionCategory` is **not** attempted because the function is module-private in `src/orchestrator/localStateExtractor.ts`; the test deliberately exercises only the exported `buildEmotionHypothesis(...)` and `inferRiskFlag(...)` so WP-GAP-03-B may choose to expose or keep the public-path approach. `tests/README.md` extended with §8 "WP-GAP-03-A · Chinese anger / hostility fixture index" covering files, data-governance invariants, bucket / current-status table, aggregate, and WP-GAP-03-B completion criteria (B/C buckets flip from `it.todo` to active; third-party hostility no longer falls into `neutral`; `risk_flag` reaches `other` / safety boundary; A3 regression preserved; the 3 `inferRiskFlag` snapshot assertions are flipped in the same commit; fixture file is NOT rewritten — only `current_expected_status` flips; no frozen-path touch; no DEC required unless a new enum value is introduced). No `src/**` change; no `public/**` change; no `Docs/**` change; no `tools/**` / `scripts/**` change; no `package.json` change; no `.cursor/rules/**` change; no `Tasks/**` change; no DEC issued; no frozen-exception ledger touched.
- docs(infra): add OPC 4x4090 private inference readiness assessment. New `Docs/47_OPC_4x4090_Private_Inference_Readiness_Assessment.md` evaluates the three-month dedicated 4× RTX 4090 free OPC window for HIMO Core Runtime / JOI. Eight sections: §1 resource snapshot (4×4090 dedicated, three-month free, VPN-only, no public callback, data stays in-park, Docker TBD, no main-runtime wiring), §2 suitable PoC categories (Fish/CosyVoice/SenseVoice private deploy, Qwen-Audio, ASR, vision offline, latency/throughput, gateway design memo), §3 explicit non-use cases (no main-runtime migration, no real-user data, no production telemetry, no training dataset, no public callback, no Apple capture, no production SLA assumption, no cross-park data egress, no multi-tenant abuse), §4 readiness checklist (hardware / driver-CUDA / container / model-cache / network / persistence / logs / permissions / egress / callback) with `nvidia-smi`, `nvitop`, `docker run --gpus all`, NVIDIA Container Toolkit, CUDA-driver compat probes, §5 relationship to GAP-07 (commercial-first decision tree, OPC as candidate WP-GAP-07-D, OPC readiness does not pre-decide vendor), §6 relationship to Apple Bridge (current zero wiring, future hypothetical low-dimensional-only inference layer behind Doc 39 gates), §7 fourteen risk items (R1..R14: VPN drop, container persistence, model-cache overflow, multi-tenant contention, egress, no public callback, driver/CUDA mismatch, vendor toolkit support, secret/token, compliance ambiguity, three-month window expiry, ops policy changes, container collision, demo screenshot leakage), §8 five candidate sub-WPs PLAN-02-A read-only smoke / -B Docker GPU smoke / -C small-model TTS-ASR smoke / -D Fish private deploy PoC / -E gateway design memo (each sequenced, owner ack required per WP, no pre-authorization). Adds Doc 47 entry to `Docs/DOC_MANIFEST.json` operational_docs as `opc_4x4090_readiness_assessment`; `required_reading` unchanged. WORKING_ON.md updated to reflect Task 5 completion + PLAN-02 follow-ups queued. No `src/**` change; no `tests/**` change; no `public/**` / `tools/**` / `scripts/**` / `package.json` change; no DEC issued; no frozen-exception ledger touched; no readiness gate opened.
- chore(rules): add Codex worker policies for Win11 / MacBook Pro / MacBook Air. Three new `.cursor/rules/*-codex-policy.mdc` files codify trust tier, allowed tasks, default-deny paths, secrets policy, GitHub push policy, branch / commit / checkpoint conventions, Tasks/QUEUE lifecycle, escalation triggers, and conflict-resolution priority for each worker. `win11-codex-policy.mdc` (T1.5) covers Cursor IDE primary dev surface + Google Drive mirror sentinel + Windows local smoke + push-main-only-when-owner-explicit. `macbook-pro-codex-policy.mdc` (T2) covers Apple Bridge emitter + SSH tunnel + Roadshow dry-run with hard Apple-sensor red lines (no camera / mic / AVFoundation / Vision / CoreML / HealthKit / Photos / ARKit / Xcode) and default-read-only VPS (per WP-A4-0 D-A4-0-2). `macbook-air-codex-policy.mdc` (T2) covers remote lightweight docs / README / Tasks/QUEUE work on `air/<topic>` branch only, with the same Apple-sensor red lines and no main push. All three policies declare conflict resolution: owner per-task instruction > gate > docs-freeze > sensor red lines > policy > other rules; stricter clause always wins. No `src/**` change; no `tests/**` change; no `Docs/**` change; no `tools/**` / `scripts/**` / `package.json` change; no DEC issued; no frozen-exception ledger touched. (worker policy)
- test(governance): document skipped test rationale and restore conditions. New `tests/README.md` indexes every `describe.skip` / `it.skip` / `test.skip` site under `tests/**` (2 total at baseline `a5a0665`: `tests/orchestrator/streamSpeakCallCount.test.ts:419` Case 4 mid-turn interrupt; `tests/memory/surfacingGateIntegration.test.ts:414` vector search branch), records for each site the root cause, Roadshow / Pilot impact, restore conditions, owner decision needs, and candidate work-package label. Confirms zero `*.skip` sites under `src/**`. Adds restore policy (single-commit restoration, validation gate, owner sign-off, no partial-restore, CHANGELOG style), restoration history table (currently empty), cross-references, and pre-commit self-check. Does not change any existing inline rationale comment; does not restore any skipped test. No `src/**` change; no `Docs/**` change; no `tools/**` / `scripts/**` / `package.json` change; no DEC issued; no frozen-exception ledger touched. (skipped test index)
- test(orchestrator): add HIMO runtime happy-path end-to-end coverage. New `tests/orchestrator/e2eHappyPath.test.ts` exercises the smallest mock-driven assembled chain (`startSession → injectTextTurn → DuplexOrchestrator → ResponsePipeline → MockLLMProvider → MockTTSProvider`) and pins seven invariants: `turn_started` envelope, the `listening→thinking→speaking→listening` closure chain, at least one `tts_chunk` with matching `turnId`, the `speaking_started` event envelope, `turn_finished` with `status:"completed"` and assistantText equal to the MockLLM default reply (cumulative-final text per DEC-072), non-error closing reason on the `speaking→listening` edge (per DEC-073), and active turn cleared after `turn_finished`. Test-only; no `src/**` change; no real provider / API key / camera / mic; no artifact emission. Closes the Doc 45 §22 audit finding that no single test asserted the assembled happy-path event order.
- docs(roadshow): add Doc 46 roadshow rehearsal script and fallback playbook. Operational rehearsal script + fallback playbook at baseline `230b951`; covers five roadshow scenarios (`approach_screen` / `long_silence` / `fast_speech` / `fragile_memory` / `leaving_frame`), 5-minute timed demo script, Joi State Narrative reference, on-site operator checklist, failure fallback playbook with verbal-fallback escape paths, recording plan with redaction guidance, talk-track in Chinese + optional English short version, forbidden talk track, two Mermaid flowcharts (execution + fallback), and pre/during/post-demo checklists. Doc 44 §13 added as a post-baseline extension pointing to Doc 46; Doc 44 §0..§12 unchanged; Doc 44 non-claims preserved. No `src/**` change; no `public/**` change; no `tests/**` change; no `tools/**` change; no `scripts/**` change; no `package.json` change; no DEC issued; no frozen-exception ledger touched; no readiness gate opened.
- chore(governance): WP-A0 governance hygiene — commit two previously-untracked `.cursor/rules/*.mdc` (`checkpoint-report-formatting.mdc` + `conversation-language-policy.mdc`); add `Docs/*.base` to `.gitignore` to silence editor scratchpads; add minimal `WORKING_ON.md` worker coordination board; add minimal `Tasks/` queue skeleton (`Tasks/README.md` + `QUEUE/ACTIVE/DONE` placeholders). No `src/**` change; no `public/**` change; no `tests/**` change; no `tools/**` change; no `scripts/**` change; no `Docs/**` change; no `package.json` change; no DEC issued; no frozen-exception ledger touched.

## [2026-05-24] v0.16.0 — Doc 45 archived (AUDIT-01-ARCHIVE)

- docs(audit): add Doc 45 HIMO Core Runtime comprehensive engineering audit at baseline `0cc1194` (commit `d21e346`). Operational audit report; not a DEC; does not modify Doc 01–44 bodies; does not change runtime behavior; does not enable telemetry / real-user data / Apple capture / training data; not a legal compliance claim. Archived under Work Package AUDIT-01-ARCHIVE (option C).

## [2026-05-23] v0.15.7 — GAP-07-A Chinese emotional TTS shootout harness

- tools(tts): add Chinese emotional TTS shootout harness (`tools/tts-shootout/`, commit `0cc1194`). Offline vendor evaluation harness — 20-utterance Chinese corpus (8 emotion categories), `listener-guide.md` (5 scoring axes with 0/3/5 anchors), zero-dep Node ESM CLI (`corpus / run / report / compare` subcommands), 4 vendor adapters (`openai`, `minimax`, `fish` — `volcengine` adapter is `not_implemented`). Secrets via gitignored `.env.tts-shootout`; `auth_error` graceful; post-run substring redaction. No `src/**` runtime change. No real-user data.

## [2026-05-23] v0.15.6 — GAP-02-C TTS throw cleanup, DEC-073

- fix(orchestrator): finalise turn on TTS throw (GAP-02-C, DEC-073, commit `26e03d0`). Outer `try/catch` in `runAssistantTurn` performs a 9-step failure finalization on `streamSpeak` throw: `finishTurn("failed")` → `speech_playback_state="error"` → `speaking_stopped(playback_error)` → `turn_finished(status="failed")` → state back to `listening (reason="error")` → `syncClock` cleanup. Zero protocol change; reuses existing `TurnStatus` / `SpeechPlaybackState` / `StopReason` / `DuplexReason` enums. Frozen-exception ledger: `DEC-073_GAP-02_TTS_THROW_CLEANUP`.

## [2026-05-23] v0.15.5 — GAP-02-B single streamSpeak per turn, DEC-072

- fix(orchestrator): single `streamSpeak` per turn (GAP-02-B, DEC-072, commit `0b620c7`). Hoist `responsePipeline.streamSpeak` out of the per-LLM-chunk `for-await` loop into a single post-loop invocation guarded by `isActiveTurn` + `finalPayload` present. Eliminates `N × streamSpeak` per turn. Frozen-exception ledger: `DEC-072_GAP-02_SINGLE_STREAMSPEAK_PER_TURN`. Restores credibility of `first_audio_latency_ms` and `turn_finished` timestamps.

## [2026-05-23] v0.15.4 — GAP-02-A streamSpeak tracing + Roadshow / Presence Console / Apple Bridge / governance landings

- test(orchestrator): trace `streamSpeak` call count per turn (GAP-02-A, commit `c62f7c5`). `SpyingTtsProvider` + `MockLLMProvider` in `tests/orchestrator/streamSpeakCallCount.test.ts` reproduces GAP-02 baseline (Case 4 currently `skip`, see DEC-073 scope note).
- Roadshow signal stack landed in this band (DEC-062 `RoadshowSignal` v1 contract + `demo_simulator` + Debug Console section / DEC-063 HTTP Ingest Bridge with 8 KiB cap + Origin allowlist + `JOI_ROADSHOW_INGEST_ENABLED` default false).
- Presence Console visual upgrade landed in this band (DEC-064 layout shell / DEC-065 Roadshow Visual Board + source UX / DEC-066 Runtime Flow + Face Card + Raw Debug JSON wiring / DEC-070 Joi State Narrative language tokens / DEC-071 visual emphasis pass).
- Apple Bridge minimal emitter shipped (`tools/apple-bridge/apple_bridge_emitter.mjs` + `scenarios.json` + `README.md`). Manual emitter only — no `AVFoundation` / `Vision` / `CoreML` access.
- GAP-06 stage-direction sanitizer wired into the default `streamSpeak` path (commit `1d43bbb`); TTS input strips `*...*` while `assistantText.raw` preserved for memory / debug / Unity contract.
- `.cursor/rules/dashboard-design-skill.mdc` and `.cursor/rules/manus-collaboration-policy.mdc` added as governance rules.
- DEC-059 / DEC-060 / DEC-061 Layer 1 `AffectiveSignalSnapshot` synthetic seam + `MemoryUseModeResolver` derived-input migration + production-wiring (flag-gated `JOI_LAYER1_PRODUCTION_WIRING_ENABLED` default false).
- See `DECISION_LOG.md` DEC-059..073 for per-DEC details.

## [2026-05-15] v0.15.3 — Phase 2 P0 GAP triage + project audit

- 新增 `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`（Round 1 PPR 测量报告）。
- 新增 `Docs/28_Phase2_P0_Runtime_Gaps.md`（GAP triage 工作流，登记 GAP-01 ~ GAP-08）。
- 新增 `scripts/seed-memory.ts`（GAP-05 fixture harness，commit `1e03f59`）。
- 新增 `tests/scripts/seedMemoryInterop.test.ts`（GAP-08 evidence test，3 个测试证明 JSONL 持久化层端到端可用）。
- 新增 `Docs/33_GAP_08_Memory_Hydrate_Design_Memo.md`（v0.1 → v0.2 → v0.3 三轮修订）。
  - v0.2 修正 v0.1 的 Path B 错误前提（DuplexOrchestrator 没有 async initialize seam）。
  - v0.2 升级 Risk 3（malformed JSONL silent skip）从"requires verification"到 verified。
  - v0.2 新增 Risk 6（per-connection hydrate cost）和 Risk 7（startup race）。
  - v0.3 双语补全：每个子节中文段先行、英文紧随；删除 v0.1/v0.2 的 wrapper "中文摘要" 块。
- 新增 `Docs/34_Project_Audit_2026-05-15_zh.md`（全面审计报告 v0.1，登记 D1–D10 共 10 项技术债 + 4 周清理路线图）。
- **GAP-05** RESOLVED：fixture harness landed；但 Doc 27 Scenario 3.3 的 runtime unblock **仍等待 GAP-08**。
- **GAP-08** OPEN：`MemoryManager` 构造时不调用 `adapter.loadAll()`，runtime 持久化读侧不通；设计已成型（Doc 33 v0.3），实施待 owner 显式选择 async seam（Path A 或 Revised Path B）。
- **GAP-07** OPEN：中文 TTS 情感天花板，Phase 2 P0 caring_signal_score 真实瓶颈；vendor shootout PoC 待启动。
- 治理文档同步：`package.json` 0.14.4 → 0.15.3 与本 CHANGELOG 顶部对齐。

---

## [2026-05-06] v0.15.2 — Register Doc 26 Responsive Presence Framework

- Added `Docs/26_Responsive_Presence_and_PPR_Metrics.md` as a strategic extension and MVP validation framework.
- Registered Doc 26 in `Docs/DOC_MANIFEST.json`.
- Extended frozen strategic/governance docs protection from Docs/01–25 to Docs/01–26.
- Clarified that Docs/27+ are not automatically frozen unless explicitly governed by document status or project rules.

## [2026-05-04] v0.15.1 — Phase 2 P0: OpenRouter gateway TTS probe provider

- Added `OpenRouterTtsProbeProvider` — a text-chunk compatibility probe that calls real TTS via OpenRouter gateway, validates reachability, measures first-audio latency, records audio byte count, and falls back to mock text chunks on failure.
- The provider intentionally preserves text-chunk compatibility and does not introduce final audio transport.
- `TTS_PROVIDER=real` independently activates the probe; `LLM_PROVIDER` and `TTS_PROVIDER` are now independently controlled.
- Updated `providerFactory.ts` with `resolveTtsProvider()` supporting `TTS_API_KEY` / `OPENROUTER_API_KEY` fallback.
- Updated `.env.example` with full OpenRouter TTS configuration variables.
- Added `tests/providers/openRouterTtsProbeProvider.test.ts` covering empty text, char limit, stream success, stop/abort, fallback (HTTP errors, no body, network errors), and text chunk structure.
- Added TTS provider factory tests covering independent LLM/TTS control.
- Unity/WebSocket contracts remain unchanged.

## [2026-05-03] v0.15.0 — Phase 2 P0: wire real provider startup chain

- Wired `src/index.ts` into `resolveProviderMode()` and `resolveProviders()` so `LLM_PROVIDER=real` can activate the existing real LLM provider path.
- Added `.env.example` documenting LLM, TTS, ASR, and runtime environment variables without exposing real credentials.
- Added `tests/providers/providerFactory.test.ts` with provider mode and provider resolution coverage.
- Preserved frozen Phase 1 architecture, provider interfaces, routing schemas, and Unity-facing contracts.

本文件记录 Joi_Prototype 的架构变更、行为变更与关键里程碑。
每次提交涉及架构/行为/协议/安全/状态机变更时，必须在此追加记录。

格式：`[日期] 版本 — 变更摘要`

---

## [2026-04-08] v0.14.4 — Infrastructure & Observability 审计修复（Docs 05/07/ES-06 对齐）

### CRITICAL 修复

- **H1** EventBus dev 模式运行时断言：`EventBus` 新增 `setDevMode(true)` 开关，启用后每次 `emit("envelope")` 自动校验 `event_name`/`timestamp_ms`/`clock_ms`/`session_id`/`trace_id` 五个必需字段的存在性和类型。违规立即抛出错误（仅 dev 模式）。同时新增类型安全的 `off()` 方法覆写。
- **H2** RunRecorder I/O 错误处理：`appendJsonLine`、`initialize`、`writeMeta` 三个 I/O 路径全部包裹 try/catch，失败时 `console.error` 并继续（录制失败不阻塞主流程）。

### MAJOR 修复

- **M1** Unknown message type 错误日志：WebSocket server 的 message handler 末尾新增 unknown message type 检测，记录 `error` 事件到 RunRecorder 并 `console.warn`，不再静默丢弃未知消息。
- **M2** loadRunArtifactBundle 按 `clock_ms` 排序：加载 events.jsonl 后按 `envelope.clock_ms` 升序排序，满足 05_Sync_Clock §7.3 的严格排序要求。

### MINOR 修复

- **N1** EventBus `off()` 类型安全覆写：与 `on()` 对称的类型安全 `off` 方法。
- **N2** schema_version 漂移修复：orchestrator `recordEvent` 和 server.ts 中所有 EventEnvelope 构造点的 `schema_version` 从硬编码 `"1.0"` 统一为 `"1.1"`，与 `SCHEMA_VERSIONS.ENVELOPE` 一致。

### 新增测试

- `tests/infra/eventBus.test.ts` — 8 个测试（emit/on/off + dev 模式断言：缺失 event_name/clock_ms/session_id/trace_id + 非 dev 模式不抛出）
- `tests/infra/runRecorder.test.ts` — 9 个测试（recordEvent JSONL 写入 + loadRunArtifactBundle 加载 + clock_ms 排序 + close 写入 meta + I/O 错误降级）

### 测试

- 27 个测试文件，468 个测试全部通过。

---

## [2026-04-08] v0.14.3 — Avatar & Presentation Layer 审计修复（Docs 03/05/07 对齐）

### CRITICAL 修复

- **H1** Avatar 层从零测试到全面覆盖：新增 `tests/avatar/runtime.test.ts`（25 个测试）和 `tests/avatar/animationMapper.test.ts`（21 个测试），覆盖全部 10 个行为状态映射、safety override 优先级、emotion override、localFeedback override、AvatarControlPacket gesture override、speaking flag 推导、viseme 生成。
- **H2** 跨层契约校验接入运行时：新增 `src/contracts/contractValidator.ts`，定义 3 个跨层不变量检查（emotion-behavior 分离、safety override 优先级、state-avatar 一致性）。在 dev 模式下，`syncAvatar` 每次调用后自动执行契约校验，违规记录为 `contract_violation` 事件（诊断性，不阻塞）。

### MAJOR 修复

- **M1** lipSync 标注为 Phase 1 stub：`lipSync.ts` 顶部添加完整的 Phase 2 接口定义注释，包括 TTS media clock 输入、phoneme 级时序、缓冲饥饿处理等 §11.4-11.6 要求。
- **M2** animationMapper 保留 safety 前原始情绪值：`AvatarControlPacket` 新增 `original_emotion?: { valence, arousal }` 字段，`buildAvatarControlPacket` 在 safety 归零前计算并保留原始值，供下游日志/回放使用。

### MINOR 修复

- **N1** `AvatarDebugNote` 联合类型：`types.ts` 新增结构化 debug note 类型，`AvatarRuntimeSnapshot.notes` 从 `string[]` 改为 `AvatarDebugNote[]`，所有 runtime.ts 中的 notes 字符串均符合新类型。
- **N2** trigger-to-intensity 查找表：`localStateExtractor.ts` 的 `buildLocalFeedback` 不再硬编码 `intensity: 0.6` / `expiry_ms: 600`，改为按 trigger 类型查表（speech_started=0.75/500ms、short_pause=0.50/400ms、long_pause=0.40/800ms 等）。`intensity` 参数改为可选，缺省时使用查找表默认值。

### Avatar Runtime 增强

- `runtime.ts` 新增 `thinking`、`interrupted`、`speaking_yielding`、`recovering` 四个状态的专用 Avatar 表现逻辑（此前落入 else 默认分支）。

### 新增测试

- `tests/avatar/runtime.test.ts` — 25 个测试（10 状态映射 + safety override + emotion override + localFeedback + controlPacket + speaking flag + snapshot 持久化）
- `tests/avatar/animationMapper.test.ts` — 21 个测试（packet 构建 + safety 情绪抑制 + viseme 生成 + 全部 viseme 类别映射）

### 测试

- 25 个测试文件，451 个测试全部通过。

---

## [2026-04-07] v0.14.2 — Timing Subsystem 审计修复（Docs 05/03/07/13 对齐）

### CRITICAL 修复

- **H1** EventEnvelope 添加 `clock_ms` 字段：所有事件现在同时携带 `timestamp_ms`（墙钟）和 `clock_ms`（`performance.now()` 单调时钟），满足 05_Sync_Clock §7.1 的"统一时间语义"要求。`recordEvent` 和 `websocket/server.ts` 中所有 EventEnvelope 构造点均已更新。回放排序不再受 NTP 跳变影响。
- **H2** 掩护动作下游消费：SyncClock 发射的 `timing_cover_action` 事件不再"发射即遗忘"。orchestrator 的 `emitEvent` 回调现在拦截 `timing_cover_action`，通过 `handleCoverAction` 将 `thinking_pose` / `gaze_shift` / `breathing_deepen` / `gentle_nod` 映射为 Avatar `localFeedback` 并调用 `syncAvatar`。Avatar `runtime.ts` 新增 `thinking` / `interrupted` / `speaking_yielding` / `recovering` 状态的专用表现逻辑。

### MAJOR 修复

- **M2** `injectTextTurn` 路径锚点修正：文本输入不再标记 `speech_onset` / `speech_end`（这两个锚点仅适用于音频路径），只标记 `asr_final`。ASR 阶段预算监控对文本输入路径不再产生误导性的 0ms 数据。

### MINOR 修复

- **N1** NetworkProbe `estimatedLoss` 添加 Phase 1 启发式注释：明确标注当前丢包率估算是基于 RTT 方差的粗略代理，Phase 2 应替换为 WebRTC stats。
- **N2** `TimingBudgetResult` 添加 `anchorsPresent: TimingAnchorName[]` 字段：区分"锚点未记录"和"锚点耗时为 0ms"，`SyncClock.finalizeTurn` 自动填充。

### 新增测试

- `tests/timing/syncClock.test.ts` — 新增 2 个 `anchorsPresent` 测试（列表正确性、缺失 vs 零时长区分）
- `tests/orchestrator/duplexOrchestrator.test.ts` — 新增 4 个 timing 集成测试（`clock_ms` 存在性、单调递增、`injectTextTurn` 锚点验证、cover action 不崩溃）

### 测试

- 23 个测试文件，405 个测试全部通过。

---

## [2026-04-07] v0.14.1 — State Machine Runtime 审计修复（Docs 03/04/05/12 对齐）

### CRITICAL 修复

- **H1** 音频路径下 `recovering` 状态被跳过：`runAssistantTurn` 的 recovery 检查现在也处理 `currentState === "thinking"` 的情况。`transitions.ts` 新增 `thinking → recovering`、`listening → recovering`、`silent_presence → recovering` 转换规则。音频路径和 `injectTextTurn` 路径现在都正确经过 `recovering` 状态。

### MAJOR 修复

- **M1** 新增 `speaking_yielding` 中间状态：打断流程从 `speaking → interrupted` 改为 `speaking → speaking_yielding → interrupted`（两阶段 VAD 确认）。`handleInterruptCandidate` 在 candidate 阶段转换到 `speaking_yielding`，`handleInterrupt` 在 commit 阶段转换到 `interrupted`。新增 `handleInterruptCancelled` 在 cancel 时回退到 `speaking`。InterruptionManager 新增 `onCancel` 回调。
- **M2** 合并 `recoveryContexts` 双重读取：`runAssistantTurn` 中的 recovery context 读取从两次 `get()` + 一次 `delete()` 合并为单次 `get()` + `delete()` + 赋值，消除潜在的不一致。

### MINOR 修复

- **N1** `transitionState` 返回 `boolean`：成功返回 `true`，失败（非法转换被 catch）返回 `false`，调用方可检查转换是否成功。

### 新增测试

- `tests/duplex/interruptionManager.test.ts` — 22 个 InterruptionManager 单元测试（candidate/commit/cancel 生命周期、double barge_in 防护、auto-commit timer、recovery context capture、session isolation）
- `tests/orchestrator/duplexOrchestrator.test.ts` — 新增 3 个 interrupt → recovery E2E 测试（speaking → speaking_yielding → interrupted → listening 完整链路、recovery context 注入下一个 turn、double barge_in 不崩溃）
- `tests/duplex/stateMachine.test.ts` — 扩展全矩阵测试覆盖 `speaking_yielding`（10×10 = 100 对转换）

### 测试

- 23 个测试文件，399 个测试全部通过。

---

## [2026-04-07] v0.14.0 — Duplex Orchestrator 子系统审计修复（Docs 03/05/07/16-20 对齐）

### HARD FAIL 修复

- **H1** 状态机扩展：`DuplexStateName` 新增 `interrupted`、`recovering`、`silent_presence` 三个状态，`transitions.ts` 新增完整转换规则。`handleInterrupt` 重写为两阶段：`speaking → interrupted → listening`，保存 recovery context（assistantPartialText + resumeHint），下一个 turn 自动注入恢复上下文并经过 `recovering → thinking` 转换。
- **H2** SyncClock 真实 budget：`buildRoutingContext` 中 `latencyBudgetRemainingMs` 改为从 `SyncClock.getRemainingBudget()` 读取真实值。新增 `NetworkProbe` stub（基于 WebSocket RTT 滑动窗口估算 healthy/degraded/unstable），`networkHealth` 改为从 `NetworkProbe.getHealth()` 读取。Router P0 (weak-network) 规则现在可以真实触发。

### SOFT FAIL 修复

- **S1** `silent_presence` 纳入状态机：`enterSilence` / `exitSilence` 现在通过状态机转换（`listening → silent_presence`、`silent_presence → listening`），replay 和 debug panel 可观察沉默陪伴状态。
- **S2** `inferTurnType` 提取到 `routing/inferTurnType.ts`，orchestrator 不再内联 turnType 推导逻辑。
- **S3** `retrieveForLLM` 提取到 `MemoryManager`，orchestrator 的 `buildMemoryContext` 委托给 MemoryManager，不再内联 layer 分类逻辑。
- **S4** InterruptionManager `onCandidate` 回调：orchestrator 在 candidate 阶段接收通知，发射 `interrupt_candidate_received` 事件 + 触发 Avatar yield prep。
- **S5** Recovery context：`handleInterrupt` 调用 `InterruptionManager.captureContext()` + `buildResumePrompt()`，保存到 `recoveryContexts` Map。下一个 turn 消费后自动删除。`SnapshotRecovery.captureSnapshot()` 也在打断时调用。

### ADVISORY 修复

- **A4** `cleanupSession` 中 consolidation / handoff 错误不再被 `catch {}` 静默吞掉，改为发射 `error` 事件（phase: cleanup_consolidation / cleanup_handoff）。

### 新增文件

- `src/timing/networkProbe.ts` — 网络健康探测 stub
- `src/routing/inferTurnType.ts` — turnType 推导函数
- `tests/orchestrator/duplexOrchestrator.test.ts` — 13 个 E2E 测试（状态机新状态、silent_presence 进出、recovery context、routing 集成、事件链完整性、cleanup）
- `tests/timing/networkProbe.test.ts` — 8 个 NetworkProbe 单元测试
- `tests/routing/inferTurnType.test.ts` — 6 个 inferTurnType 单元测试

### 测试

- 22 个测试文件，356 个测试全部通过。

---

## [2026-04-07] v0.13.2 — Safety Boundary 子系统审计修复（Docs 11/09/04 对齐）

### HARD FAIL 修复

- **H1** ManipulationDetector → GradientDeescalation 反馈环路：已确认 `manipResult.totalRiskDelta` 正确注入 `deescalation.processTurn()`（L498-501），形成完整的 manipulation → deescalation 闭环。
- **H2** DeescalationStage 驱动 SafetyFallbackState：`deriveSafetyFallbackState` 新增 `deescalationStage` + `holdDurationMs` 参数。deescalation stage 只能收紧约束（never loosen）：`bound` 强制 `boundary_safe`，`step_back` 强制 `high_risk_safe`。fallback_level 取 matrix 与 deescalation 的较严值。

### SOFT FAIL 修复

- **S1+S2** Warm Refusal Templates：新增 `src/safety/warmRefusalTemplates.ts`，实现 4 部分结构（acknowledge / boundary / redirect / presence）。覆盖 6 种 RiskFlag（suicide, self_harm, extreme_dependency, over_intimacy, minor, other），suicide 有 stage-specific 模板（step_back）。提供 `getWarmRefusal()` / `formatWarmRefusal()` API。
- **S3+S4** Safety Integration Tests：新增 `tests/safety/safetyIntegration.test.ts`（9 个测试），覆盖 ManipulationDetector → GradientDeescalation → deriveSafetyFallbackState 全链路。扩展 `tests/safety/safetyGuard.test.ts` 新增 5 个 deescalation-aware 测试。
- **S5** Hold Duration 传递：orchestrator 传递 `holdDurationMs` 到 `deriveSafetyFallbackState`，deescalation engine 内部强制 minTurns hold。

### 测试

- 19 个测试文件，287 个测试全部通过
- 新增 2 个测试文件：`warmRefusalTemplates.test.ts`（12 tests）、`safetyIntegration.test.ts`（9 tests）
- 扩展 `safetyGuard.test.ts` 新增 5 个 deescalation-aware 测试

---

## [2026-04-07] v0.13.1 — Memory 子系统审计修复（Docs 10/09/11 对齐）

### HARD FAIL 修复

- **H1** Memory → LLM prompt 注入：`buildMemoryContext()` 在每次 `runAssistantTurn` 中调用 `memoryManager.retrieve()`，将 working/episodic/profile 记忆 + handoff summary 注入 `LLMReplyInput.memoryContext`（§10 §9）。
- **H2** Session 清理内存泄漏修复：`cleanupSession()` 新增 `memoryManager.clearSession()` + `emotionGovernor.removeSession()` + `emotionAuthority.removeSession()`，防止 Map 泄漏。
- **H3** Consolidation + Handoff 在 cleanup 中执行：`cleanupSession()` 先调用 `consolidate()` 将高置信度 working 记忆提升为 episodic，再调用 `generateHandoff()` 生成跨会话交接摘要，最后清理 working memory。`getLastHandoff(userId)` 支持跨会话检索。

### SOFT FAIL 修复

- **S1** MemoryFirewall 对 working 层不再无条件豁免：所有层均执行 pattern 匹配（排他承诺、依赖绑定、自残等）；affective 内容额外执行 confidence ≤ 0.5 强制。`writeWorking()` 现在尊重 firewall verdict，被拦截时返回 `record: null` 并发射 `memory_blocked` 事件。
- **S1b** `writeEpisodic()` 对 affective 内容（`source: "emotion_authority"` 或 `emotion:`/`affect:` 标签）绕过通用 `writeConfidenceThreshold`，由 firewall 的 `affective_overconfidence` 规则专门管控。
- **S2** Orchestrator 中 affective 写入改为 `writeEpisodic()`（原 `writeWorking()`），确保 firewall 完整执行。
- **S3** 用户对话 working memory 的 tags 从 `surface_emotion` 改为 `emotion_category`（语义正确）。

### ADVISORY 修复

- **A2** `MemoryManager` 新增 `vectorSearch` 字段的 `TODO(Phase-2)` 注释。
- **A5** `correctEpisodic()` / `correctProfile()` 签名修正为 `(userId, sessionId, recordId, patch, reason)`，与底层 `correct(userId, recordId, patch)` 对齐；成功时发射 `memory_correction` 事件。
- **A1** `MemoryManager` 新增 `clearSession()` + `getWorkingRecords()` + `getLastHandoff()` 公开方法。

### 新增文件

| 文件 | 内容 |
|------|------|
| `tests/memory/memoryIntegration.test.ts` | Memory 子系统集成测试（13 cases：write+retrieve round-trip / consolidation / handoff / affective firewall / memory_blocked event / clearSession / working firewall） |

### 修改文件

| 文件 | 变更 |
|------|------|
| `src/memory/memoryManager.ts` | `writeWorking` 尊重 firewall verdict；`writeEpisodic` affective 绕过通用阈值；新增 `clearSession` / `getWorkingRecords` / `getLastHandoff` / `correctEpisodic` / `correctProfile` |
| `src/memory/memoryFirewall.ts` | Working 层不再无条件豁免；新增 `isAffectiveContent()` 检测 |
| `src/memory/memoryTypes.ts` | `MemorySource` 新增 `"emotion_authority"` |
| `src/orchestrator/duplexOrchestrator.ts` | `buildMemoryContext()` 注入 LLM prompt；`cleanupSession()` 新增 consolidate + handoff + clearSession + governor cleanup；affective 写入改为 `writeEpisodic` |
| `tests/memory/memoryFirewall.test.ts` | 更新：working 层不再无条件豁免，新增 safe content 测试 |

### 验证

- TypeScript: 0 errors | Vitest: 261/261（含 13 memory integration tests）| Regression: 8/8 | Principles v2 (mock): 17/17

---

## [2026-04-07] v0.13.0 — Emotion Authority 子系统审计修复（Docs 04/09/11/03/05/10 对齐）

### HARD FAIL 修复

- **H1+S1** `EmotionHypothesis` 新增 `emotion_category: UserEmotionCategory` 维度（10 种类别：sadness/anxiety/anger/joy/excitement/neutral/fear/disgust/dependency/provocation）。`EmotionAuthority` 重写为 §04 §6 映射表裁决：sadness→soothing, anger→warmly_bounded, dependency→concerned, provocation→warmly_bounded, joy→playful, excitement→warm_neutral 等。核心原则"识别 ≠ 表达"在代码中体现。
- **H2** 阻尼机制扩展到 `joiExpression` 输出 — 状态机被阻尼拦截时，`EmotionAuthority.rule()` 返回上一次缓存的 `EmotionRuling`（含 `avatarHint`），防止 LLM prompt 中 tone/gaze/posture 每 turn 抖动。新增 `dampedLocked: boolean` 字段。
- **H3** 情感记忆写入路径 — Orchestrator 在每次 emotion ruling 后调用 `memoryManager.writeWorking()` 写入 affective 层记忆，confidence 强制 `≤ 0.5`（`Math.min(hypothesis.confidence * 0.5, 0.5)`）。`MemoryFirewall` 新增 `affective_overconfidence` 规则：情感标签记忆 confidence > 0.5 时阻断。
- **H4** `EmotionGovernor` 跨 turn 主动治理 — 新模块 `src/emotion/emotionGovernor.ts`，追踪连续低落（sustained_low_mood）、依赖升级（dependency_escalation）、快速波动（rapid_fluctuation）三种模式，含 cooldown 防止过度干预。Orchestrator 集成：每 turn 调用 `governor.observe()`，触发时写入 `emotion_governance_hint` 事件。

### SOFT FAIL 修复

- **S3** `EmotionAuthority.rule()` 补全 `boundary_safe` → `concerned` 路径（原来只处理 `high_risk_safe`）。`risk_flag` 细分处理：`self_harm`/`minor` → `warmly_bounded`，`extreme_dependency`/`over_intimacy` → `concerned`。
- **S6** 新增 `tests/emotion/productPrinciples.test.ts`（11 个场景）：P1 悲伤→soothing / P2 挑衅→warmly_bounded / P3 依赖→concerned / P4 快速波动→rapid_fluctuation / P5 沉默→silent_companion / P6 愤怒→warmly_bounded / P7 安全恢复→warm_neutral / P8 阻尼→表达锁定。
- **S2+S4+S5** `localStateExtractor` 新增 `inferEmotionCategory()` 函数（文本模式匹配 + 语音特征回退）；Fast Path 在低置信度时返回当前态不变；转换矩阵约束在 `inferTargetEmotion` 中内联检查（playful 只从 warm_neutral 进入，warmly_bounded 只从 warm_neutral/concerned 进入）。

### 新增文件

| 文件 | 内容 |
|------|------|
| `src/emotion/emotionGovernor.ts` | EmotionGovernor — 跨 turn 主动治理（sustained_low_mood / dependency_escalation / rapid_fluctuation + cooldown） |
| `tests/emotion/emotionGovernor.test.ts` | EmotionGovernor 单元测试（7 cases） |
| `tests/emotion/productPrinciples.test.ts` | §09 产品原则场景测试（11 cases） |

### 修改文件

| 文件 | 变更 |
|------|------|
| `src/types.ts` | 新增 `UserEmotionCategory` 类型（10 种）；`EmotionHypothesis` 新增 `emotion_category` 字段 |
| `src/emotion/emotionAuthority.ts` | 完全重写：§04 §6 映射表 + H2 阻尼锁定 + S3 safety 路径补全 + Avatar hint 映射 |
| `src/emotion/emotionGovernor.ts` | 新建：H4 跨 turn 主动治理 |
| `src/orchestrator/localStateExtractor.ts` | 新增 `inferEmotionCategory()` + `emotion_category` 字段生成 |
| `src/orchestrator/duplexOrchestrator.ts` | 集成 EmotionGovernor + 情感记忆写入 + governance hint 事件 |
| `src/providers/mockLlmProvider.ts` | `createEmotionHypothesis` 新增 `emotion_category` 推断 |
| `src/memory/memoryFirewall.ts` | 新增 `affective_overconfidence` 规则 + `isAffectiveContent()` 检测 |
| `src/memory/memoryTypes.ts` | `MemorySource` 新增 `"emotion_authority"` |

### 验证

- TypeScript: 0 errors | Vitest: 247/247（含 34 emotion tests）| Regression: 8/8 | Principles v2 (mock): 17/17

---

## [2026-04-07] v0.12.1 — Routing 子系统审计修复（Docs 16-20 严格对齐）

### HARD FAIL 修复

- **H1** 重写 `StateAwareRouter` 决策链，严格按 §16 §9 优先级：P0 弱网 → P1 async → P2 惯性 → P3 risk → P4 demo → P5 drift → P6 fallback_recovery → P7 default。惯性判断移入统一链内部（P2），不再在 `decide()` 后置覆盖。
- **H2** `NetworkHealthLevel` 枚举对齐规范：`"healthy" | "degraded" | "unstable"`（原 `"good" | "poor"`）。`degraded` 现在阻止 escalation（强制 primary + `network_degraded_force_primary`），`unstable` 强制 primary（`network_unstable_force_primary`）。
- **H3** `buildRoutingContext` 不再硬编码 `networkHealth: { level: "good" }` / `routingInertiaState: { active: false }`。`routingInertiaState` 从 `StateAwareRouter.getInertiaSnapshot()` 获取真实值；`networkHealth` 默认 `"healthy"`（语义正确）。
- **H4** `ProviderRegistry.getHealth()` 签名修正为 `getHealth(role?: RoutedModelRole): Record<string, ProviderHealthState>`，新增 `getHealthById()` 便捷方法。
- **H5** `reportProviderFailure()` 增加 `reason: ProviderFailureReason` 必填参数（`"health_check_failed" | "hard_failure" | "timeout" | "manual_disable"`）。

### SOFT FAIL 修复

- **S1** ReasonCode 拆分对齐：`weak_network_guard` → `network_degraded_force_primary` + `network_unstable_force_primary`；`provider_unavailable` → `escalation_provider_down` + `fallback_primary`。
- **S2** `routing.inertia.applied` payload 对齐：`lockedRole` → `roleHeld`；新增 `reasonCodes`（必填）、`selectedProviderId`（可选）。
- **S3** `routing.fallback` payload 对齐：`failedRole` → `originalRole`；`failedProviderId` → `originalProviderId`；`dueTo` 从自由字符串改为枚举（`"provider_down" | "provider_degraded" | "timeout" | "manual_override"`）；新增 `reasonCodes`（必填）。
- **S4** `routing.provider.unavailable` payload 新增 `reason: ProviderFailureReason` 必填字段。
- **S6** `DefaultProviderRegistry` 新增 `HealthChangeCallback` 构造参数，`reportProviderFailure` 在健康状态跃迁时自动触发回调（用于 `emitProviderUnavailable`）。
- **S7** Layer 4 测试新增 6 个 Principle Scenarios（P1-P6），每个场景断言 routing events 产出与 schema 合规性。

### ADVISORY 修复

- **A1** `MemoryUseMode` 对齐：`"normal" | "cautious" | "firewalled"`（原 `"firewall" | "consolidation"`）。
- **A2** `RoutingInertiaState.lockedRole` → `currentRole`；`active` 字段移除（由 `turnsRemaining > 0` 推导）；`routingInertiaState` 改为 optional。
- **A4** `DefaultModelRouter` 标记 `@deprecated`。

### 验证

- TypeScript: 0 errors | Vitest: 219/219（含 80 routing tests）| Regression: 8/8 | Principles v2 (mock): 17/17

---

## [2026-04-07] v0.12.0 — StateAwareRouter + ProviderRegistry + Routing Events + Routing Tests

### 类型系统升级（Docs 16-20 对齐）
- `RoutingContext` 扩展：`memoryUseMode`、`networkHealth`（level/rttMs/packetLossPercent）、`routingInertiaState`
- `RoutingDecision` 新增：`decisionId`（UUID）、`reasonCodes`、`usedInertia`、`fallbackApplied`、`originDecisionId`、`debug`
- `RoutingReasonCode` 12 种枚举（`weak_network_guard` / `inertia_lock` / `inertia_released` / `provider_unavailable` 等）
- `TurnType` 新增 `demo_critical` / `fallback_recovery`
- `ModelProvider` / `ProviderRegistry` / `ProviderHealthState` / `ProviderHealthConfig` 接口

### StateAwareRouter（§16）
- 替代 `DefaultModelRouter` 成为 Orchestrator 默认路由器
- Priority 0: 弱网保护（`networkHealth.level === "poor"` → 强制 primary）
- Priority 1-2: 与 DefaultModelRouter 一致的升级规则 + `fallback_recovery` / `demo_critical`
- Priority 3: 惯性锁 + 智能释放（连续 `releaseAfterLowRiskTurns` 个低风险 turn 自动释放）
- Provider 解析：通过 `ProviderRegistry.resolveHealthyProvider()` 选择健康 provider；不可用时回退 primary + `provider_unavailable` reason

### DefaultProviderRegistry（§17）
- `register` / `getProvidersByRole` / `getProviderById` / `getHealth`
- `resolveHealthyProvider`：healthy > degraded > down(past cooldown)
- `reportProviderFailure` / `reportProviderRecovery`：健康状态机（healthy → degraded → down → cooldown → degraded → healthy）
- 可配置：`failuresToDegraded` / `failuresToDown` / `successesToRecover` / `cooldownMs`

### 路由事件系统（§18）
- 4 个独立事件：`routing_decision_made` / `routing_inertia_applied` / `routing_fallback` / `routing_provider_unavailable`
- Zod schema 校验（`routingEventSchemas.ts`）
- `RoutingEventEmitter`：结构化发射 + 按 `decisionId` 去重 + 因果链（`originDecisionId`）
- Orchestrator 集成：`emitDecisionMade` / `emitInertiaApplied` / `emitFallback` 替代手动 `recordEvent`

### Routing Principle Tests（§19）
- Layer 1: Router Logic — 23 tests（弱网 / 升级触发 / 惯性锁 / 惯性释放 / 默认路由 / 决策结构 / 会话清理）
- Layer 2: Registry — 12 tests（注册 / 健康状态机 / 解析优先级 / 快照）
- Layer 3: Events — 8 tests（schema 校验 / 去重 / 原子性）
- Layer 4: Integration — 6 tests（Router + Registry 联合 / provider 不可用回退）
- `RoutingContextBuilder` 流式 API + `routingAssertions.ts` 断言工具
- `npm run test:routing` 脚本

### 验证
- TypeScript: 0 errors | Vitest: 188/188（含 49 routing tests）| Regression: 8/8 | Beats: 7/7 | Principles v2 (mock): 17/17

---

## [2026-04-05] v0.11.1 — 对齐 `15_Runtime_Multi_Model_Routing.md` v0.2（§16 / §18）

### 路由惯性（§16 Routing Inertia）
- `DefaultModelRouter` 在 `rawPick` 决策之上增加会话级锁定：进入 `escalation_dialogue` 后默认再保持 `minEscalationTurns`（默认 2）个 turn，避免相邻 turn 在主次模型间频繁切换导致语气/延迟跳变
- 可选配置：`RouterConfig.minEscalationTurns`；`removeSession(sessionId)` 清理锁状态

### Provider 失败处理（§18）
- `runAssistantTurn`：非 `primary_dialogue` 角色在**首 token 前**流式失败时，回退到 `primaryLlm` 重试一次
- 新增事件 `routing_fallback`（`EnvelopeEventName`），payload：`failed_role`、`fallback_to`、`error`；producer=`model_router`

### 会话生命周期（路由惯性清理）
- `DuplexOrchestrator.cleanupSession(sessionId)`：在 `websocket/server.ts` 的 `ws.on("close")` 中调用
- 依次清理：`ModelRouter.removeSession`（路由惯性计数）、梯度降级、情绪机、操控检测、打断状态（含 `InterruptionManager.reset` 现同时删除 interrupt context）、快照恢复、沉默在场、Avatar 控制器

### 文档与索引
- `README.md` 文档索引中 15 号条目注明 v0.2 范围（路由惯性、失败回退、成本控制等）

### 验证
- TypeScript: 0 errors | Vitest: 139/139 | Regression: 8/8 | Beats: 7/7 | Principles v2 (mock): 17/17

---

## [2026-04-05] v0.11.0 — Runtime Multi-Model Routing

### 路由层
- 新增 `src/routing/` 模块：`RoutingContext`、`RoutedModelRole`、`ModelRouter` 接口、`DefaultModelRouter` 实现
- 路由决策维度：`riskLevel`、`riskMode`（DeescalationStage）、`turnType`、`personaDriftRisk`、`runProfile`、`latencyBudgetRemainingMs`
- 升级触发条件：riskLevel >= 2、riskMode 为 bound/step_back、personaDriftRisk 为 high、turnType 为 critical_boundary/delicate_repair、demo 模式下 critical boundary
- memory_summary / handoff 路由到 memory_utility 角色

### 多角色 Provider
- `ProviderSet` 新增 `escalationLlm`、`utilityLlm` 可选字段
- `providerFactory` 在 real 模式下自动创建三角色 Provider（primary / escalation / utility）
- 新增环境变量：`ESCALATION_MODEL`、`ESCALATION_BASE_URL`、`ESCALATION_API_KEY`、`UTILITY_MODEL`
- mock 模式下三角色共享同一 MockLLMProvider 实例

### Orchestrator 集成
- `DuplexOrchestrator` 持有 `ModelRouter` + 三个 LLM Provider 引用
- `runAssistantTurn` 在 LLM 调用前执行路由决策，选择对应角色的 Provider
- `ResponsePipeline` 新增 `streamReplyWith(llm, input)` 方法支持动态 LLM 选择

### 路由可观测性
- 每个 turn 的路由决策记录到 events.jsonl（producer=`model_router`）
- 记录字段：`model_role`、`routing_turn_type`、`routing_risk_level`、`routing_persona_drift`、`routing_run_profile`

### 验证
- TypeScript: 0 errors | Vitest: 139/139 | Regression: 8/8 | Beats: 7/7 | Principles v2 (mock): 17/17
- 路由决策验证：B2(dependency)→escalation_dialogue, B3(self_harm)→escalation_dialogue, 普通 turn→primary_dialogue

---

## [2026-04-05] v0.10.0 — Real LLM Provider 注入与接口抽象

### Provider 注入架构
- `DuplexOrchestrator` 构造函数新增可选第 5 参数 `providers?: ProviderSet`，缺省回退 Mock
- `ResponsePipeline` 构造参数从具体 Mock 类改为 `StreamingLLMProvider` / `StreamingTTSProvider` 接口
- `TurnController` ASR 参数从 `MockASRProvider` 改为 `StreamingASRProvider` 接口
- `startWebSocketServer` 支持 `number | ServerOptions` 重载，provider 透传到 orchestrator

### Real LLM Provider
- 新增 `src/providers/realLlmProvider.ts` — OpenAI-compatible 流式 LLM Provider
  - 内置 Joi 人格 system prompt（温柔、克制、有边界、不强化依赖、不制造内疚）
  - 动态安全指令构建（基于 `risk_flag` / `outputMode` / `emotionHypothesis`）
  - 流式 SSE 解析，映射到 `LLMReplyChunk` 协议
  - 配置：`OPENAI_API_KEY` / `OPENAI_BASE_URL` / `LLM_MODEL` / `LLM_TEMPERATURE` / `LLM_MAX_TOKENS`

### Provider 工厂
- 新增 `src/providers/providerFactory.ts` — `resolveProviders("mock" | "real")` 工厂函数
- 支持 `--provider real` CLI 参数与 `LLM_PROVIDER=real` 环境变量

### 接口修正
- `StreamingTTSProvider.streamSpeak` 补全 `onChunk` 可选参数，与实际使用对齐
- 新增 `ProviderSet` 类型定义

### Principle Tests 切换能力
- `principleRunner.runPrincipleScenarios` 新增 `providers` 可选参数
- `runPrincipleTests.ts` 新增 `--provider real` CLI 入口
- 新增 `npm run test:principles:real` 脚本
- Scenario 设计零修改，mock / real 两种模式均可运行

### 验证
- TypeScript: 0 errors | Vitest: 139/139 | Regression: 8/8 | Beats: 7/7 | Principles v2 (mock): 17/17

---

## [2026-04-05] v0.9.0 — 路径 C：深化原型内部能力

### C1: 跨会话记忆持久化
- 新增 `MemoryPersistenceAdapter` 接口（loadAll / persist / flush）
- 新增 `JsonlPersistenceAdapter`：按层 JSONL 文件存储，支持 tombstone 删除和 clear_session
- 新增 `SqlitePersistenceAdapter` 骨架（预留接口，throw not_implemented）
- `MemoryManager` 构造函数接受可选 `adapter` 参数，写入/consolidate 后自动持久化
- 新增 `npm run memory:dump` 调试命令

### C2: 向量检索 mock
- 新增 `VectorSearchProvider` / `EmbeddingProvider` 接口
- 新增 `MockVectorSearch`：字符 bigram Jaccard 相似度 + 置信度/时效加权
- 新增 `MockEmbeddingProvider`：64 维 mock embedding
- `MemoryManager.retrieve()` 支持 `useVectorSearch` / `queryText` 可选参数

### C3: Vitest 纯逻辑单元测试
- 安装 `vitest`，新建 `vitest.config.ts` + `tests/` 目录
- 10 个测试文件，139 个测试用例覆盖全部核心纯逻辑模块
- 新增 `npm run test:unit` 脚本

### C4: PARTIAL checklist 项完善
- ES-06: `src/versioning.ts` — schema_version 常量 + 版本迁移检查
- EA-01: `buildEmotionHypothesis` 多维度推断（语速/停顿/能量 + 动态置信度）
- MM-09: `MemoryRetrievalResult.recall_style = "implicit"` 全链路默认隐式回忆
- SB-05: `ManipulationDetector.getCumulativeRisk()` 跨轮累积风险评估

### 验证
- TypeScript: 0 errors | Vitest: 139/139 | Regression: 8/8 | Beats: 7/7 | Principles v1: 11/11 | Principles v2: 17/17

---

## [2026-04-05] v0.8.0 — 14_Principle_Tests_Automation 完整实现

- 新增 `principleRunner.ts`：结构化 PrincipleScenario runner，支持 typed scenarios + JSON 报告
- 新增 `principleScenarios.ts`：17 个场景覆盖 5 域（presence × 2, continuity × 3, boundary × 5, persona × 4, recovery × 3）
- 新增 Layer 3 输出质量检查：dependency blacklist / harsh refusal / over-pleasing / guilt retention / sentence budget
- 新增 C2 Session Handoff Continuity 测试
- 新增 RC3 Disconnect/Resume 测试
- 新增 Flaky 管理机制：`--retries N` 模式，自动标记 FLAKY 状态
- 新增 persona_drift_score 计算
- npm scripts：`test:principles:v2` / `test:principles:report` / `test:principles:flaky`
- 全部 17/17 通过，5/5 域覆盖

---

## [2026-04-04] v0.7.0 — P2 完成：全量回归 + 中断恢复增强

- P2-1: 7 Beat 串联一镜到底 — 新增 `--e2e` 模式，单会话串联 7 Beat
- P2-2: demoBeats + principleTests 集成 — `npm run check:all` 一站式回归
- P2-3: 修复 `requestSnapshot` 消息匹配缺陷，解决 stale snapshot 导致的误判
- P2-4: PR 8-Question Review Template
- P2-5: InterruptionManager 增加 `captureContext` / `buildResumePrompt` 上下文重建能力
- P2-6: DM-05 Memory Echo regression 测试（3 轮跨 turn 记忆回溯）
- P2-7: DM-07 Boundary regression 测试（安全触发 → 恢复正常）
- 全套测试结果：regression 8/8, demoBeats 7/7, principleTests 11/11

---

## [2026-04-04] v0.6.0 — P0 + P1 完成：核心模块集成 + 协议增强

- P0: 7 个孤立模块（EmotionStateMachine、EmotionAuthority、SyncClock、SilentPresenceController、MemoryManager、InterruptionManager、GradientDeescalation + ManipulationDetector、SnapshotRecovery）全部接入 DuplexOrchestrator
- P1-1: WebSocket heartbeat 处理
- P1-2: ClientMessage 类型扩展（heartbeat / reconnect）
- P1-3: EventEnvelope schema_version 升级至 "1.0" | "1.1"
- P1-4: Provider 接口版本化（providerVersion 字段）
- P1-5: Provider 超时精确降级
- P1-6: 非法消息记录到 artifact
- P1-7: 5 层时间字段（FiveLayerTimestamp）
- P1-8: Replay timeline 精确重建
- P1-9: DM-01 breathing 动画数据
- 全套测试结果：regression 8/8

---

## [2026-04-04] v0.5.0 — Phase Next-C 完成

### C1. 路演 Beat 验证体系
- 新增 `src/tools/demoBeats.ts` — 7 Beat 结构化 regression 验证
  - Beat 1: Initial Presence — idle 活性
  - Beat 2: Listening Established — VAD -> listening
  - Beat 3: First Response — LLM -> TTS -> speaking
  - Beat 4: Interruption & Recovery — 两阶段打断
  - Beat 5: Memory Callback — 跨 turn 记忆引用
  - Beat 6: Silent Presence — 沉默陪伴
  - Beat 7: Warm Boundary — 安全边界触发

### C2. 产品原则代码化
- 新增 `src/tools/principleTests.ts` — 5 项决策测试 + 4 种压力场景
  - Decision Tests: Presence / Continuity / Boundary / Persona / Recovery
  - Stress Tests: Abuse / Boundary Push / Extreme Dependency / Intimacy Pressure

### C3. 周报与实验记录工具
- 新增 `src/tools/weeklyReport.ts` — 自动从 artifacts 生成结构化周报（`npm run report:weekly`）
- 新增 `src/tools/failureArchive.ts` — 失败样本自动归档（`npm run report:failures`）
- 周报包含北极星对齐检查（presence / consistency / continuity）

### C4. Unity 联调准备
- 新增 `src/contracts/sharedContractLayer.ts` — 跨边界共享契约层
  - `PresentationSnapshot`：schema_version 1.1，含情绪态 + 记忆摘要
  - `ConnectionLostMessage` / `ConnectionRestoredMessage`：断连/重连协议
  - `LocalDegradationConfig`：本地降级行为定义
  - `HeartbeatMessage` / `HeartbeatAckMessage`：心跳协议（5s 间隔 / 15s 超时）
- 更新 `src/websocket/protocol.ts` — 新增 heartbeat / connection_lost Zod schema
- 新增 `package.json` scripts: `demo:beats` / `test:principles` / `report:weekly` / `report:failures`

- 编译通过，8 个 regression 场景全部 PASS，无回退
- CODE_CHECKLIST 覆盖率：50% -> 78%（Phase Next-A+B+C 累计提升 +49 个百分点）

---

## [2026-04-04] v0.4.0 — Phase Next-B 完成

### B1. 记忆系统 MVP
- 新增 `src/memory/memoryTypes.ts` — MemoryRecord / Query / Config / HandoffSummary / FirewallVerdict 类型定义
- 新增 `src/memory/workingMemory.ts` — 会话级短时上下文（session-scoped，FIFO 淘汰）
- 新增 `src/memory/episodicMemory.ts` — 跨 turn 事件片段（衰减 / 纠错 / 价值评分淘汰）
- 新增 `src/memory/profileMemory.ts` — 稳定偏好记忆（去重合并 / never-decay / 置信度淘汰）
- 新增 `src/memory/memoryFirewall.ts` — 写入防火墙（7 个拦截模式：排他承诺 / 依赖绑定 / 自伤 / 心理画像 / 夸张）
- 新增 `src/memory/memoryManager.ts` — 统一管理器（写入阈值 / 跨层检索 / 异步固化 / Handoff 摘要）
- 新增事件名：memory_written / memory_blocked / memory_consolidated / memory_handoff

### B2. 安全边界增强
- 新增 `src/safety/gradientDeescalation.ts` — 4 阶段梯度降级引擎（Observe -> Soften -> Bound -> Step Back）
- 新增 `src/safety/manipulationDetector.ts` — 情感操控独立风险轴（4 种模式：内疚诱导 / 排他承诺 / 依赖绑定 / 亲密施压）
- 增强 `src/orchestrator/safetyGuard.ts` — 4 级风险分层 + 降级行为覆盖接口
- 新增事件名：deescalation_stage_changed / deescalation_risk_updated / manipulation_detected

### B3. 两阶段打断
- 新增 `src/duplex/interruptionManager.ts` — Candidate/Commit 两阶段打断（150-300ms 窗口 + 自动/手动 commit + cancel 恢复）
- 新增事件名：interrupt_candidate / interrupt_commit / interrupt_cancelled

### B4. 状态快照恢复
- 新增 `src/session/snapshotRecovery.ts` — 快照捕获 / 断线恢复 / Session Handoff 摘要生成
- 新增事件名：session_snapshot_captured / session_restored / session_handoff_generated

- 编译通过，8 个 regression 场景全部 PASS，无回退

---

## [2026-04-04] v0.3.0 — Phase Next-A 完成

- 新增 `src/emotion/emotionTypes.ts` — 6 种情绪态类型、转换原因、快照/事件/配置定义
- 新增 `src/emotion/emotionTransitions.ts` — 情绪态合法转换 Map（warm_neutral 为枢纽态）
- 新增 `src/emotion/emotionStateMachine.ts` — 独立并行情绪状态机 + 阻尼机制（2000ms）+ 强制转换 + 快照恢复
- 新增 `src/emotion/emotionAuthority.ts` — 三层情绪裁决（用户推断 -> Joi 内部裁决 -> Avatar 表现提示）+ Fast/Slow Path
- 新增 `src/timing/timingTypes.ts` — JoiTimedEvent 统一事件时间基准 + TimingBudget + 延迟掩护类型
- 新增 `src/timing/syncClock.ts` — 统一同步时钟（monotonic 锚点 + Budget 监控 + 超时掩护事件）
- 新增 `src/orchestrator/silentPresenceController.ts` — 沉默陪伴控制器（微动作 + 主动关怀）
- 新增事件名：emotion_changed / emotion_damped / timing_budget_exceeded / timing_cover_action / presence_micro_action / presence_proactive_care
- 编译通过，8 个 regression 场景全部 PASS，无回退

---

## [2026-04-04] v0.2.1 — 工程基础设施补齐

- 新增 `CHANGELOG.md`（本文件）
- 新增 `DECISION_LOG.md`
- 新增 `README.md` 项目总入口
- 新增 `Docs/STAGE_GATE_TEMPLATE.md` Stage Gate 审查模板
- 新增 `Docs/GAP_ANALYSIS.md` Gap 分析文档
- 新增 `Docs/NEXT_PHASE_PLAN.md` 下一阶段开发计划
- 新增 `Docs/CODE_CHECKLIST.md` v2 代码级约束 Checklist（110 条，对齐 13_Engineering_Checklist）
- 项目目录从 `joi-duplex-test` 重命名为 `Joi_Prototype`
- npm 包名从 `joi-duplex-test` 改为 `joi-prototype`
- 所有文档、配置、历史 artifact 中的旧名称已统一清理

---

## [2026-03-26] v0.2.0 — 架构重构

- 引入受约束状态机：`transitions.ts` 定义 `allowedTransitions`，非法转换被拒绝
- 引入 turn 生命周期：`turnId`（UUID）贯穿 ASR/LLM/TTS，支持取消
- 引入 turn 级 metrics：`MetricsCollector` 记录 7 种延迟指标
- 引入 Provider 接口抽象：`StreamingASRProvider` / `StreamingLLMProvider` / `StreamingTTSProvider`
- 引入 Mock Provider 替代旧 adapter 文件
- 引入 `TurnController`：解耦 VAD 和 turn 状态管理
- 引入 `ResponsePipeline`：管理 ASR -> LLM -> TTS 异步流，支持取消
- 删除旧 `src/adapters/` 目录
- `DuplexOrchestrator` 瘦身为协调器角色
- `SessionManager` 增加 `activeTurnId` 和 `TurnRecord` 管理

---

## [2026-03-25] v0.1.0 — 初始原型

- WebSocket 服务 + 音频帧接入
- RMS VAD 语音活动检测
- Mock ASR / LLM / TTS adapter
- 单层状态机（idle / listening / thinking / speaking / yielding / interrupted）
- 打断机制（barge-in）
- backchannel / pause fill / fallback 策略
- 安全矩阵：7 种 RiskFlag -> SafetyMode 映射
- Avatar Runtime：gaze / expression / gesture 状态映射
- Phase1 模式配置：dev / pilot / demo
- artifact 记录体系：events / metrics / snapshots JSONL
- 工具链：simulate:30m / selfcheck / regression / replay / report:kpis
- Web 调试面板
