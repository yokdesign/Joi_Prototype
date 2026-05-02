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

This path is the canonical working repository on the JP VPS.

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

## AI Working Rule

Cursor, Codex, Manus, Claude, ChatGPT, or any other AI assistant must not assume its local context is complete.

If a document appears missing, outdated, or contradictory, stop and request the canonical version from `/home/agent/Joi_Prototype`.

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
