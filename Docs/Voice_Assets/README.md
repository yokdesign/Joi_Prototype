# Voice Assets / 语音资产元数据

This directory contains JOI voice-asset governance metadata only.

本目录只保存 JOI 语音资产治理元数据。

## Scope / 范围

- Metadata-only registry files are allowed here after Owner kickoff. / Owner kickoff 后，可在此保存 metadata-only registry 文件。
- Audio binaries are not allowed here. / 此处禁止保存音频二进制。
- OPC-local paths in metadata are evidence anchors, not repo assets. / 元数据里的 OPC-local path 是证据锚点，不是 repo asset。
- Registry files in this directory are not runtime-readable unless a future WP explicitly implements a loader. / 除非未来 WP 明确实现 loader，本目录 registry 文件不具备 runtime-readable 含义。

## Current Registry / 当前 Registry

- `micro_response_asset_registry.v0.json`
  - WP: `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT`
  - Decision: `DEC-081`
  - Status: metadata-only, runtime disabled, client invisible

`micro_response_asset_registry.v0.json` is the current metadata-only registry. It records governed candidate metadata and does not make audio assets available to runtime or clients.

`micro_response_asset_registry.v0.json` 是当前 metadata-only registry。它只记录经过治理的候选元数据，不让音频资产进入 runtime 或 client。

## Redlines / 红线

- No WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP files in Git. / Git 中不得提交 WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP 文件。
- No raw OPC metrics JSON or raw logs in Git. / Git 中不得提交 raw OPC metrics JSON 或 raw logs。
- No runtime loader, provider, endpoint, WebSocket schema, Unity, mixer, ducking, or AEC authorization is implied by this directory. / 本目录不隐含授权 runtime loader、provider、endpoint、WebSocket schema、Unity、mixer、ducking 或 AEC。

## Bilingual Format Repair Note / 双语格式修复说明

This README was repaired under `WP-DOC-FORMAT-BILINGUAL-DRIFT-AUDIT-AND-REPAIR-01` to follow the paired Chinese / English documentation rule. The repair is format-only and does not change registry authority, runtime status, or asset admission.

本 README 已在 `WP-DOC-FORMAT-BILINGUAL-DRIFT-AUDIT-AND-REPAIR-01` 下修复为中英成对格式。该修复仅涉及格式，不改变 registry authority、runtime status 或 asset admission。
