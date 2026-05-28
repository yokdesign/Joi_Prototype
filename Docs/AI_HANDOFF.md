# AI_HANDOFF.md

## Current Project Stage

Joi is entering Phase 2 P0.

Phase 1 Freeze Candidate has established the core architecture, safety boundary, memory architecture, routing model, state machine, workspace topology, demo script, and implementation checklist.

## Current Priority

The current engineering priority is:

1. Replace mock providers with real LLM / TTS / ASR providers
2. Establish runtime baseline
3. Preserve Phase 1 architectural constraints
4. Prevent provider-specific architecture drift
5. Keep Unity presentation behavior governed by shared contracts

## Current Canonical Path

`/home/agent/Joi_Prototype`

This path is the canonical working repository on **HIMO-KL-JOI VPS** — the sole engineering source of truth for the project (per DEC-076). GitHub `origin/main` is a **mirror / sync channel** (used for CI, cross-worker sync, and web-UI browsing), **not** canonical. The Google Drive mirror is a read-only backup, **not** canonical. Win11 / MacBook clones are mirror / worker clones; the Win11 Cursor environment, when connected via Remote SSH to HIMO-KL-JOI, acts as a **remote operating surface** on top of the canonical working tree. Historical note (pre-DEC-076): a previous Japan VPS hosted the project prior to DEC-076 and was retired during the canonical-source realign; its identifier is preserved in `Docs/00_SOURCE_OF_TRUTH.md` §0 legacy-wording reconciliation and is **not** canonical today.

## Non-Negotiable Principles

- Presence first, not feature stacking
- Relationship continuity over isolated answer quality
- Unity / local presentation layer must not be reverse-defined by providers
- Provider failure must degrade gracefully
- Memory, emotion, safety, routing, and runtime behavior must remain governed by shared contracts
- Safety is architectural, not a patch
- Boundary expression must preserve persona immersion
- All important changes must be reflected in `CHANGELOG.md`
- Architecture-level decisions must be reflected in `DECISION_LOG.md`

## Required Reading Before Phase 2 P0 Work

- `Docs/00_SOURCE_OF_TRUTH.md`
- `README.md`
- `CHANGELOG.md`
- `DECISION_LOG.md`
- `Docs/DOC_MANIFEST.json`
- `Docs/01_Project_Goal.md`
- `Docs/02_Tech_Stack.md`
- `Docs/03_State_Machine.md`
- `Docs/04_Emotion_Authority.md`
- `Docs/05_Sync_Clock.md`
- `Docs/07_Workspace_Topology.md`
- `Docs/10_Memory_Architecture.md`
- `Docs/11_Safety_Boundary.md`
- `Docs/15_Runtime_Multi_Model_Routing.md`
- `Docs/17_ModelRouter_ProviderRegistry_Spec.md`
- `Docs/18_Routing_Events_and_Schemas.md`
- `Docs/20_Routing_Implementation_Checklist.md`
- `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md`
- `Docs/27_Phase2_P0_Baseline_Measurement_Report.md`
- `Docs/28_Phase2_P0_Runtime_Gaps.md`
- `Docs/33_GAP_08_Memory_Hydrate_Design_Memo.md`
- `Docs/34_Project_Audit_2026-05-15_zh.md`

## Current GAP State (v0.15.3)

- **GAP-05** RESOLVED — fixture harness `scripts/seed-memory.ts` landed; **but Doc 27 Scenario 3.3 runtime unblock waits on GAP-08**.
- **GAP-07** OPEN — Chinese TTS emotional ceiling; the real Phase 2 P0 caring_signal_score bottleneck. Vendor shootout PoC pending.
- **GAP-08** OPEN — `MemoryManager` does not hydrate from adapter on construction. Design memo at `Docs/33_GAP_08_Memory_Hydrate_Design_Memo.md` v0.3. **Implementation deferred until owner explicitly chooses Path A or Revised Path B (see DEC-052).**
- Other OPEN: GAP-02, GAP-03, GAP-04, GAP-06.

## Recommended Next Sequence

1. **D1-mini** (in progress) — governance docs sync (`package.json`, `CHANGELOG.md`, `DECISION_LOG.md`, this file, `Docs/DOC_MANIFEST.json`, `Docs/FINAL_AUDIT_REPORT.md` deprecation note, `Docs/34_Project_Audit_2026-05-15_zh.md` change log).
2. **GAP-08 implementation** — owner chooses Path A (`MemoryManager.create` async factory) or Revised Path B (`DuplexOrchestrator.initialize()` + `server.ts` connection-handler change). Choice must be stated in implementation commit message.
3. **Doc 27 Scenario 3.3 runtime preflight** — only after GAP-08 lands; verifies `retrieveForLLM` sees seeded ex-partner record.
4. **GAP-07 vendor shootout** — separate track; needs vendor API keys.

## AI Working Rule

Cursor, Codex, Manus, Claude, ChatGPT, or any other AI assistant must not assume its local context is complete.

If a document appears missing, outdated, or contradictory, stop and request the canonical version from `/home/agent/Joi_Prototype`.

## Session Bootstrap Protocol

Any newly-opened ChatGPT / Opus / Codex / Cursor / Manus / Claude conversation window MUST perform the following bootstrap before doing any work. Stale chat context from prior conversations is NOT a valid substitute — Joi moves at multiple commits per day and any "I remember from last time" assertion must be re-verified against the current canonical repo state.

**Step 1 — Read `Docs/CURRENT_CONTEXT.md`** (required, first action). This file is the new-session bootstrap anchor; it enumerates canonical source, multi-endpoint roles, the 12 hard red lines, the standard startup procedure, current key project facts (release / TUI / MTRS / Rehearsal Operator / Roadshow / governance / queued WPs), the kickoff request protocol, and working-tree sanity rules. The file is non-frozen and is maintained per-chore (look at its trailing `git log` timestamp).

**Step 2 — Run `bash scripts/joi-session-brief.sh`** (required, second action). This script is strictly read-only (no file writes, no commits, no pushes, no POSTs, no signals, no runtime restart) and emits a one-screen brief: execution host, git HEAD vs origin/main parity, `git status --short` classification, package version, latest 10 commits, WORKING_ON Active / Queued / Recently Completed top, CHANGELOG Unreleased / latest release header, DECISION_LOG latest 5 DECs, DOC_MANIFEST counts, optional runtime `/health` probe, and Walla WEM untracked-report presence. Treat its output — not stale chat context — as ground truth.

**Step 3 — Scan the four governance anchors** in order: `WORKING_ON.md` (Active / Queued / Recently Completed top 3), `CHANGELOG.md` (Unreleased + latest release section header), `DECISION_LOG.md` (latest 5 DECs), `Docs/DOC_MANIFEST.json` (verify it parses; check `required_reading` / `core_docs` / `operational_docs` / `historical_docs` counts).

**Step 4 — Request Owner kickoff** using the template in `Docs/CURRENT_CONTEXT.md` §6 before starting any WP. Do NOT auto-start work just because a prior chat window said "continue with X" — that authorization does not survive across windows.

**Do NOT rely on stale ChatGPT / Opus / Codex context** for any of: which WP is active, which baseline commit is current, which files were modified last, which DEC has been issued, what Phase the himo-tui is in, whether the rehearsal operator panel is gated, whether Walla WEM is untracked. Always re-derive these from §1–§4 above.

**Working-Tree Sanity Rules** (mirrored from `Docs/CURRENT_CONTEXT.md` §7):

- `git status --short` empty (clean) → safe to continue with Owner kickoff.
- Only `?? Docs/Manus_Reports/Walla*WEM*.md` (the Walla WEM untracked Manus report) → may continue, but DO NOT read / `git add` / modify / delete the file; only its name being visible to `git status` is acceptable.
- Any `M public/debug.html` / other `M` / `A` / `D` / non-Walla `??` → **HARD STOP**. Report to Owner in chat and wait for explicit confirmation that the changes belong to the current WP. Do NOT `git reset` / `git checkout` / `git stash` / `git clean` / `git rm` under any circumstance.
- Staged changes (capital letter in column 1) → **HARD STOP**, same as above.
- Detached HEAD / branch ≠ `main` → **HARD STOP**, ask Owner.
- "Your branch is behind 'origin/main'" / "ahead" / "diverged" → DO NOT auto-pull / auto-push; ask Owner.

**Hard red lines reminder** (full list in `Docs/CURRENT_CONTEXT.md` §3): no Google Drive direct edit · no Walla WEM touch · no frozen-path touch without DEC + frozen-exception ledger · no roadshow signal without Owner authorization · no camera / mic / sensor without DEC + Owner authorization · no runtime restart · no OPC container touch · no real user data · no secrets / tokens / keys in any commit · no new npm dependency without DEC · no new HTTP / WebSocket endpoint without DEC · no `--force` / destructive git commands.

## Repository Organization Rule

Use `Docs/External_References/` for non-authoritative briefings, implementation summaries, integration notes, and imported reference material. External references must not override canonical numbered docs or frozen architecture decisions unless promoted through `DECISION_LOG.md`.

## Output Rule For AI Changes

Any proposed change must include:

1. Files changed
2. Why the change is needed
3. Summary of the diff
4. Whether it requires a CHANGELOG entry
5. Whether it requires a DECISION_LOG entry
6. Whether it affects Phase 1 frozen principles
