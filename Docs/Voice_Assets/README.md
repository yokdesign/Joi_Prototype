# Voice Assets

This directory contains JOI voice-asset governance metadata only.

## Scope

- Metadata-only registry files are allowed here after Owner kickoff.
- Audio binaries are not allowed here.
- OPC-local paths in metadata are evidence anchors, not repo assets.
- Registry files in this directory are not runtime-readable unless a future WP explicitly implements a loader.

## Current Registry

- `micro_response_asset_registry.v0.json`
  - WP: `WP-VOICE-DUPLEX-08E-MICRO-RESPONSE-ASSET-REGISTRY-METADATA-IMPLEMENT`
  - Decision: `DEC-081`
  - Status: metadata-only, runtime disabled, client invisible

## Redlines

- No WAV / MP3 / OPUS / FLAC / PCM / M4A / ZIP files in Git.
- No raw OPC metrics JSON or raw logs in Git.
- No runtime loader, provider, endpoint, WebSocket schema, Unity, mixer, ducking, or AEC authorization is implied by this directory.
