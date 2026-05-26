# 00_SOURCE_OF_TRUTH.md

## 0. HIMO-KL-JOI Alias Definition (per DEC-076)

`HIMO-KL-JOI` is the owner-given engineering alias for the Malaysia Premium VPS that hosts `/home/agent/Joi_Prototype`. From DEC-076 (2026-05-27) onwards, `HIMO-KL-JOI VPS` is the canonical in-repo term for this host. Legacy wording such as `JP VPS` / `primary dev VPS (Malaysia Premium)` carried by older documents refers to the same physical host and is being migrated to `HIMO-KL-JOI VPS` over subsequent governance chores.

## 1. Canonical Source

The canonical source of the Joi project is:

`/home/agent/Joi_Prototype`

This repository on the **HIMO-KL-JOI VPS** is the **sole engineering source of truth** for the Joi project — for architecture, engineering, governance, runtime, and implementation documents. There is no peer / secondary canonical. GitHub `origin/main`, Win11 local clone at `K:\JOI\JoiPrototype_canonical`, MacBook Pro / MacBook Air clones, Manus sandbox at `/home/ubuntu/Joi_Prototype`, and the Google Drive mirror are all **mirrors / workers / backups** (see §2.5); they are NOT canonical and do NOT serve as sources of truth.

## 2. Local Copies

Local Windows copies, Google Drive folders, ChatGPT Project uploads, Manus workspaces, Codex contexts, and exported document packs are secondary copies only.

They may be used for reading, review, backup, or distribution, but they must not be treated as the latest source unless they are explicitly synchronized from this repository.

## 2.5 Mirrors / Workers / Backups role matrix (per DEC-076)

| Role | Location | Status |
| --- | --- | --- |
| Canonical (sole source of truth) | HIMO-KL-JOI VPS `/home/agent/Joi_Prototype` | Authoritative; the only working tree where `npm run` / `gate verify` / `git commit` produce canonical results |
| Mirror — sync channel | GitHub `origin/main` private repo `git@github.com:yokdesign/Joi_Prototype.git` | CI / cross-worker sync / web-UI browsing; NOT canonical |
| Worker — remote operating surface | Win11 Cursor via Remote SSH | Owner's primary control surface; operates directly on the HIMO-KL-JOI canonical working tree via SSH; NOT a local canonical |
| Worker — Win11 local clone | `K:\JOI\JoiPrototype_canonical` | A mirror clone on Win11; the directory name historically retains the `_canonical` suffix, but this clone is NOT canonical |
| Worker — MacBook Pro / MacBook Air clones | each device's local clone | Apple Bridge / docs polish; mirror clones |
| Worker — Manus sandbox | `/home/ubuntu/Joi_Prototype` (separate sandbox VPS) | Synchronised with canonical via GitHub mirror; sandbox-only |
| Backup — Google Drive mirror | `L:\My Drive\JOI_Canonical_Docs_Mirror` (on Win11) | Read-only; the path name retains the historical `Canonical` string but this is NOT canonical |

## Required Reading Before Work

Before modifying Joi code or documents, any AI assistant or human collaborator must read:

1. `Docs/00_SOURCE_OF_TRUTH.md`
2. `README.md`
3. `CHANGELOG.md`
4. `DECISION_LOG.md`
5. `Docs/AI_HANDOFF.md`
6. `Docs/DOC_MANIFEST.json`

For architecture or runtime work, also read the affected numbered documents under `Docs/`.

## Modification Policy

No AI assistant may directly overwrite canonical Joi documents without producing:

- affected files
- reason for change
- diff summary
- required CHANGELOG entry
- required DECISION_LOG entry if the change affects architecture, governance, safety, memory, routing, provider behavior, runtime behavior, or project control

## Status Meaning

- `Frozen`: may not be changed without a new decision entry
- `Active`: may be revised, but changes must be logged
- `Draft`: discussion document, not binding
- `External Reference`: analysis material, not authoritative by itself
- `Mirror`: backup or distribution copy, not canonical

## Google Drive Rule

Google Drive is a mirror and backup layer only.

Do not directly edit canonical Joi Markdown files in Google Drive. All formal changes must be made in this repository and committed through Git.

## ChatGPT Project Rule

ChatGPT Project files may be outdated.

For formal decisions, architecture reviews, implementation guidance, or document updates, use the latest files from this repository or an exported doc pack generated from this repository.
