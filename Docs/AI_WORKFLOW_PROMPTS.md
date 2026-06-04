# AI_WORKFLOW_PROMPTS.md

## Purpose

This document provides standardized startup prompts and operating rules for AI assistants working on the Joi project.

It applies to:

- Cursor
- Codex CLI
- Manus
- ChatGPT
- Claude / Opus
- Any other AI assistant used for Joi planning, engineering, review, or documentation work

## Canonical Source (per DEC-076)

The canonical Joi repository is:

- **HIMO-KL-JOI VPS**: `/home/agent/Joi_Prototype` — sole engineering source of truth

## Mirrors / Workers / Backups (per DEC-076)

These are NOT canonical; they are sync / worker / backup surfaces only:

- GitHub Private Repo: `git@github.com:yokdesign/Joi_Prototype.git` — mirror / sync channel for CI / cross-worker sync / web-UI browsing
- Win11 Cursor via Remote SSH — remote operating surface on top of the HIMO-KL-JOI canonical working tree
- Windows local clone: `K:\JOI\JoiPrototype_canonical` — mirror clone (directory name historically retains `_canonical` suffix but is NOT canonical)
- MacBook Pro / MacBook Air local clones — mirror clones
- Manus sandbox: `/home/ubuntu/Joi_Prototype` (separate sandbox VPS) — sandbox-only working copy
- Google Drive mirror: `L:\My Drive\JOI_Canonical_Docs_Mirror` — read-only backup

Do not edit Google Drive mirror files directly. See `Docs/00_SOURCE_OF_TRUTH.md` §2.5 for the full role matrix.

## Current Baseline

- Branch: `main`
- Tag: `v0.14.4-canonical-baseline`
- Baseline commits:
  - `7d2b445 docs: establish canonical Joi documentation baseline`
  - `c203304 docs: organize external references and ignore runtime artifacts`
  - `3ac113a feat: establish runnable Joi prototype code baseline`

## Required Reading Before Work

Before modifying Joi code or documents, read:

1. `Docs/00_SOURCE_OF_TRUTH.md`
2. `Docs/AI_HANDOFF.md`
3. `Docs/DOC_MANIFEST.json`
4. `README.md`
5. `CHANGELOG.md`
6. `DECISION_LOG.md`

For Phase 2 P0 runtime/provider work, also read:

1. `Docs/15_Runtime_Multi_Model_Routing.md`
2. `Docs/17_ModelRouter_ProviderRegistry_Spec.md`
3. `Docs/18_Routing_Events_and_Schemas.md`
4. `Docs/20_Routing_Implementation_Checklist.md`
5. `Docs/24_Phase2_P0_Real_Provider_Integration_and_Runtime_Baseline.md`

## Non-Negotiable Rules

- Do not modify `Docs/00_*` through `Docs/26_*` without explicit Owner approval, DEC, and frozen-exception ledger when required.
- Do not modify Frozen architecture documents casually.
- Do not run `git add .`.
- Do not stage or commit `artifacts/`, `node_modules/`, `dist/`, logs, temporary files, secrets, or `.env`.
- Do not expose private keys, API keys, tokens, credentials, or environment variables.
- Do not directly edit Google Drive mirror files.
- Make formal changes in the Git repository.
- Commit changes through Git.
- Push to GitHub after review.
- HIMO-KL-JOI VPS (`/home/agent/Joi_Prototype`) is the sole engineering source of truth (per DEC-076); GitHub, Win11 / MacBook local clones, ChatGPT Project, and Google Drive are mirrors / workers / backups.

## Standard Preflight Commands

Run these before starting work:

```bash
pwd
whoami
git status --short
git log --oneline --decorate -5
git remote -v
git tag --list
```

For code changes, also run:

```bash
npm ci
npm run build
npm run test:unit
```

For broader verification, run:

```bash
npm run check
```

## Cursor / Opus Startup Prompt

You are working on the Joi project.

Canonical repository:

`/home/agent/Joi_Prototype`

Before making changes, read:

- `Docs/00_SOURCE_OF_TRUTH.md`
- `Docs/AI_HANDOFF.md`
- `Docs/DOC_MANIFEST.json`
- `README.md`
- `CHANGELOG.md`
- `DECISION_LOG.md`

Rules:

- Do not run `git add .`
- Do not commit unless explicitly asked
- Do not modify `Docs/01` through `Docs/24` unless explicitly approved
- Do not stage `artifacts/`, `node_modules/`, `dist/`, logs, `.env`, or secrets
- For code changes, run `npm run build` and `npm run test:unit`
- For runtime/provider changes, preserve Phase 1 architectural constraints
- Report changed files, reason, diff summary, validation commands, and whether CHANGELOG or DECISION_LOG updates are required

Current priority:

Phase 2 P0 real provider integration and runtime baseline.

## Codex CLI Startup Prompt

You are operating directly in the Joi canonical repository.

Repository path:

`/home/agent/Joi_Prototype`

Inspect first. Do not modify files until the task is clear.

Required reading:

1. `Docs/00_SOURCE_OF_TRUTH.md`
2. `Docs/AI_HANDOFF.md`
3. `Docs/DOC_MANIFEST.json`
4. `README.md`
5. `CHANGELOG.md`
6. `DECISION_LOG.md`

Safety rules:

- Do not run `git add .`
- Do not commit automatically
- Do not overwrite numbered canonical docs
- Do not modify Frozen documents unless explicitly approved
- Do not stage runtime artifacts
- Do not expose secrets
- Do not change provider architecture in a way that violates Phase 1 constraints

When proposing changes, output:

1. Files to change
2. Why the change is needed
3. Diff summary
4. Validation commands
5. CHANGELOG impact
6. DECISION_LOG impact
7. Risks and rollback plan

## Manus Startup Prompt

You are reviewing the Joi project using the canonical repository as source of truth.

Use the HIMO-KL-JOI VPS canonical repository as the authoritative source. The GitHub private repository serves as a mirror / sync channel only, not canonical (per DEC-076).

Do not treat uploaded document packs, Google Drive mirrors, or prior chat context as more authoritative than the repository.

Focus on:

- Architecture consistency
- Phase 2 P0 readiness
- Real provider integration risks
- Runtime baseline quality
- Multi-modal presence constraints
- Safety boundary preservation
- Memory and routing contract consistency

Do not propose rewriting core project principles unless explicitly asked.

## ChatGPT Startup Prompt

You are assisting with the Joi project.

Current canonical source (per DEC-076):

- **HIMO-KL-JOI VPS**: `/home/agent/Joi_Prototype` — sole engineering source of truth

Mirrors / workers / backups (NOT canonical):

- GitHub private repository: `git@github.com:yokdesign/Joi_Prototype.git` — sync channel
- Win11 local clone: `K:\JOI\JoiPrototype_canonical` — mirror (directory name historical only)
- Google Drive mirror: read-only backup

When answering project questions:

1. Prefer canonical repository files over memory.
2. Treat GitHub, Win11 local, and Google Drive as mirrors only — never as canonical.
3. Treat ChatGPT Project uploads as possible snapshots, not guaranteed latest.
4. Preserve the Phase 1 frozen architecture.
5. Keep Joi's north star: presence first, not feature stacking.
6. Do not suggest changes that weaken safety, memory boundaries, emotion authority, routing contracts, or provider abstraction.

For implementation planning, align with Phase 2 P0:

- Real LLM provider integration
- Real TTS provider integration
- Real ASR provider integration
- Runtime baseline
- Provider failure fallback
- Event schema stability
- Unity-facing contract preservation

## AI 文档格式规则 / AI Documentation Format Rule

AI-authored design、governance、runbook、plan-only、handoff、eval 或 external-reference docs 必须遵循 `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`。

AI 文档正式输出还必须遵循正文双语段落规则：正式 design、governance、review、runbook、license review 与 governance-adjacent 文档的正文，必须先写中文段落，再紧跟表达同一含义的 English paragraph。

Formal AI documentation output must also follow the bilingual body paragraph rule: formal design, governance, review, runbook, license review, and governance-adjacent documents must write the Chinese paragraph first, followed immediately by the English paragraph carrying the same meaning.

不得把 `zh-primary / en-secondary` 理解成“只有标题双语”或“正文偶尔夹带英文术语”。Codex、Cursor、Claude、ChatGPT 或其他 AI worker 在提交正式 JOI 文档前，应参考 `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md` 做 bilingual body paragraph self-check。

Do not interpret `zh-primary / en-secondary` as “bilingual headings only” or “body text with occasional English terms.” Before submitting formal JOI documents, Codex, Cursor, Claude, ChatGPT, or any other AI worker should consult `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md` and run a bilingual body paragraph self-check.

最小规则集 / Minimum rule set：

1. 选择能保持治理清晰的最小文档类型：Design Memo、Governance Charter、Runbook、Plan-only Memo、Implementation Handoff、MTRS Record 或 External Reference。
2. 当文档可能影响 architecture、governance、external compute、model provenance 或 future runtime work 时，必须记录 baseline、execution side、repo path、status、WP、Decision class、redlines、validation 与 non-claims。
3. 使用 Doc 50 作为强 Design Memo precedent，使用 Doc 51 作为强 Governance Charter precedent。
4. Doc 58 只能作为 lightweight plan precedent；未来 governance-adjacent lightweight docs 必须补足更强 metadata 与 explicit non-claims。
5. MTRS evidence 仍由 Doc 51 和 `Docs/Manual_Test_Records/README.md` 治理；本 prompt file 不替代这些 schema。
6. Macro-WP prompts 应使用任务粒度、自主推进范围、Stop Conditions、validation 与完成标准 / Completion Criteria 作为控制字段。不要用人工工时估算作为权限边界。
7. 除非 DEC 或 Owner kickoff 明确授权 implementation scope，否则不得把 docs-only memo 视为 implementation authorization。

Documentation final reports 应包含 changed files、purpose、validation、DEC impact、frozen-doc impact、`git status --short`、`git diff --stat`，以及精确文件路径的 `git add` 建议。不得建议 `git add .`。

## Commit Discipline

Recommended commit pattern:

- `docs: ...` for documentation and governance changes
- `feat: ...` for new runtime capability
- `fix: ...` for bug fixes
- `test: ...` for test additions or corrections
- `chore: ...` for tooling, dependency, or housekeeping changes

Before committing:

```bash
git status --short
git diff --stat
```

For staged changes:

```bash
git diff --cached --stat
```

After committing:

```bash
git log --oneline --decorate -5
git status --short
```

## Google Drive Mirror Rule

Google Drive mirror path:

`L:\My Drive\JOI_Canonical_Docs_Mirror`

Note (per DEC-076): the path name retains the historical `Canonical` string for backward compatibility, but this mirror is **NOT** canonical — it is a read-only backup. The sole canonical source is HIMO-KL-JOI VPS `/home/agent/Joi_Prototype`.

This mirror is for reading, sharing, review, and temporary AI context export.

Do not edit mirror files directly.

To update the mirror:

1. Change files in the canonical Git repository
2. Commit changes
3. Push to GitHub
4. Re-export `Docs`, root governance files, and metadata to Google Drive

## Standards Preload Enforcement / 规范预加载强制项 (2026-06-04)

每个 WP 开始前，worker 必须读取并在 checkpoint 中报告以下标准源：`Docs/AI_WORKFLOW_PROMPTS.md`、`Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`、`Docs/AI_SYNC_WORKFLOW.md`、`Docs/CURRENT_CONTEXT.md`、`Docs/51_Manual_Test_Record_System_zh.md`、`Docs/00_SOURCE_OF_TRUTH.md`、`Docs/AI_HANDOFF.md`，以及 `DECISION_LOG.md` 中最新相关 DEC。不得只依赖 chat memory 或上一轮口头约定。

Before each WP starts, the worker must read and report these standards sources in the checkpoint: `Docs/AI_WORKFLOW_PROMPTS.md`, `Docs/AI_DOCUMENT_FORMAT_STANDARD_zh.md`, `Docs/AI_SYNC_WORKFLOW.md`, `Docs/CURRENT_CONTEXT.md`, `Docs/51_Manual_Test_Record_System_zh.md`, `Docs/00_SOURCE_OF_TRUTH.md`, `Docs/AI_HANDOFF.md`, and the latest relevant DEC in `DECISION_LOG.md`. The worker must not rely only on chat memory or a previous conversational convention.

worker 必须先分类 WP：docs-only、DEC-only、MTR-only、code-only、mixed docs+code、runtime/client contract sensitive、或 frozen-path sensitive。分类结果决定允许触碰的 surface、验证 gates、是否需要 DEC / Owner approval、以及最终 checkpoint 的治理字段。

The worker must first classify the WP as docs-only, DEC-only, MTR-only, code-only, mixed docs+code, runtime/client contract sensitive, or frozen-path sensitive. That classification determines the authorized surfaces, validation gates, DEC / Owner-approval needs, and governance fields in the final checkpoint.

文档改动前后必须报告 files checked、files repaired、bilingual rule applied、skipped files and reasons、remaining bilingual risks。代码改动前后必须报告 authorized surfaces、touched surfaces、tests added/updated、dependency change or no dependency change、endpoint/WebSocket/provider/runtime/client changes or no such changes、after:verify/build/unit result、forbidden path check。

Before and after documentation changes, the worker must report files checked, files repaired, the bilingual rule applied, skipped files and reasons, and remaining bilingual risks. Before and after code changes, the worker must report authorized surfaces, touched surfaces, tests added/updated, dependency change or no dependency change, endpoint/WebSocket/provider/runtime/client changes or no such changes, after:verify/build/unit result, and forbidden-path checks.

每个 final checkpoint 必须包含 standards files read、WP classification、documentation compliance result、code governance compliance result。若任一标准源与本 prompt 冲突，应先报告冲突并请求 Owner 决策，不得自行扩大 scope。

Every final checkpoint must include standards files read, WP classification, documentation compliance result, and code governance compliance result. If any standards source conflicts with the prompt, the worker must report the conflict and request Owner direction instead of expanding scope.
