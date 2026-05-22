# Task: <short task title>

## Status

QUEUE

## Assignee

MacBook Air / Codex Worker

## Baseline

- Required branch: `main`
- Required HEAD: `<commit-sha-or-short-sha>`
- Worker must run before starting:

```bash
git checkout main
git pull --ff-only origin main
git status --short
git rev-parse --short HEAD
```

If the working tree is dirty before starting, stop and output a BLOCKED checkpoint.

## Branch

Create a worker branch:

```bash
git checkout -b air/YYYYMMDD-<task-name>
```

Do not push directly to `main`.

## Goal

Describe the concrete outcome expected from this task.

## Allowed files

List exact files or directories the worker may modify. Example:

- `Tasks/ACTIVE/<task-file>.md`
- `Tasks/DONE/<task-file>.md`
- `tools/apple-bridge/README.md`

## Forbidden files

Unless explicitly overridden above, the following are forbidden:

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
- untracked owner-locked files

## Required steps

1. Pull latest `main`.
2. Create the worker branch.
3. Move this task from `Tasks/QUEUE/` to `Tasks/ACTIVE/`.
4. Execute the task.
5. Record results in this task file.
6. Move the task to `Tasks/DONE/` or `Tasks/BLOCKED/`.
7. Push the worker branch.

## Validation

Run only the commands required by this task. Common options:

```bash
npm run build
npm run test:unit
git status --short
git diff --stat
```

For read-only tasks, no files should change except this task file moving through the queue.

## Stop conditions

Stop immediately if:

- HEAD does not match the required baseline and the owner did not authorize the mismatch.
- `git pull --ff-only` fails.
- Working tree is dirty before starting.
- The task requires changing a forbidden file.
- Build or tests fail and the fix would require forbidden files.
- A merge conflict appears.
- You need to push directly to `main`.
- You are unsure whether a change is authorized.

## Completion checkpoint

When done, append this exact report shape:

```markdown
[Joi Air Worker checkpoint]

Status:
- DONE / BLOCKED

Task:
- <task name>

Machine:
- MacBook Air

Branch:
- air/YYYYMMDD-<task-name>

Baseline:
- HEAD before:
- origin/main before:
- HEAD after:
- origin/main after:

Files changed:
- ...

Commands run:
- ...

Validation:
- build:
- tests:
- other:

Result:
- ...

Runtime behavior:
- src/**:
- public/**:
- tests/**:
- package.json:
- protocol:
- real Apple capture:
- camera / mic:
- training data:

Push:
- branch pushed:
- main touched: no

Need owner review:
- yes
```
