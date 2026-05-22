# Joi Markdown Task Queue

This directory is the GitHub-branch task queue used by remote workers such as the MacBook Air / Codex Worker.

## Purpose

The task queue lets the owner publish small, auditable Markdown tasks through GitHub while keeping runtime work, branch ownership, and review boundaries explicit.

## Directory layout

```text
Tasks/
├── README.md
├── TEMPLATE.md
├── AIR_WORKER_PROMPT.md
├── QUEUE/      # tasks waiting to be claimed
├── ACTIVE/     # tasks claimed on a worker branch
├── BLOCKED/    # tasks stopped by an explicit blocker
├── DONE/       # completed tasks awaiting owner review / archival
└── CANCELLED/  # tasks explicitly cancelled by owner
```

## Status vocabulary

Only use these statuses in task files:

- `QUEUE`
- `ACTIVE`
- `BLOCKED`
- `DONE`
- `CANCELLED`

## Owner workflow

1. Create a task from `Tasks/TEMPLATE.md`.
2. Put the task in `Tasks/QUEUE/`.
3. Commit it to `main` with a message like:

```bash
git add Tasks/QUEUE/<task>.md
git commit -m "task(queue): add <task name>"
git push origin main
```

## Worker workflow

A remote worker, such as MacBook Air / Codex, must:

1. Pull latest `main`.
2. Read `Tasks/QUEUE/*.md`.
3. Claim exactly one eligible task.
4. Create a branch named `air/YYYYMMDD-<task-name>` or another owner-approved worker branch.
5. Move the task from `QUEUE` to `ACTIVE` on that branch.
6. Execute only the allowed scope.
7. Move the task to `DONE` or `BLOCKED`.
8. Push the worker branch for owner review.

The worker must never push directly to `main` unless the task explicitly authorizes it.

## Default MacBook Air scope

MacBook Air / Codex Worker is allowed by default to work on:

- `Tasks/**`
- `Docs` or README-style documents only when explicitly listed in a task
- `.cursor/rules/**` only when explicitly listed in a task
- `tools/**` only when explicitly listed in a task
- light validation and read-only checks

It is forbidden by default to modify:

- `src/**`
- `public/**`
- `tests/**`
- `package.json`
- `package-lock.json`
- `scripts/**`
- `.env`
- `artifacts/**`
- `logs/**`
- `Docs/Manus_Reports/**`

Any exception must be written in the individual task file.

## Review rule

The owner reviews worker branches. A worker branch is not complete until the owner has reviewed the diff, checkpoint, and validation results.
