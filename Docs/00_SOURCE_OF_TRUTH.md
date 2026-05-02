# 00_SOURCE_OF_TRUTH.md

## Canonical Source

The canonical source of the Joi project is:

`/home/agent/Joi_Prototype`

This repository on the JP VPS is the only authoritative source for Joi architecture, engineering, governance, runtime, and implementation documents.

## Local Copies

Local Windows copies, Google Drive folders, ChatGPT Project uploads, Manus workspaces, Codex contexts, and exported document packs are secondary copies only.

They may be used for reading, review, backup, or distribution, but they must not be treated as the latest source unless they are explicitly synchronized from this repository.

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
