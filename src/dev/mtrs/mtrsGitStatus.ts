/**
 * Git status summary helper（DEC-078 Phase 3A R-W8 / R-W9 advisory portion）。
 *
 * Git status summary helper (DEC-078 Phase 3A R-W8 / R-W9 advisory portion).
 *
 * Phase 3A 仅 *报告* dirty 摘要，**不**阻断 validate；真正的 dirty-tree
 * hard reject 留给 Phase 3B 的 deferred writer。本 helper 只调用 `git` 命令
 * (read-only)，绝不调用 git mutation 子命令或任何 fs disk-write API。
 *
 * Phase 3A only *reports* a dirty summary; it does NOT block validate.
 * The hard dirty-tree reject is deferred to the Phase 3B writer. This
 * helper only invokes `git` (read-only) and NEVER calls any git
 * mutation subcommand nor any fs disk-write API.
 *
 * 失败处理：任何 `git` 调用失败一律降级为 `{ available: false, ... }`，
 * 绝不抛出。生产路径必须容忍非 git 子目录 / git 不在 PATH 等情况。
 *
 * Failure handling: any `git` invocation failure degrades to
 * `{ available: false, ... }`; it NEVER throws. The production path must
 * tolerate non-git subdirectories / `git` not on PATH.
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface MtrsGitStatusSummary {
  /** `git` 是否可用 + 当前目录是否在 git 仓库内。 */
  readonly available: boolean;
  /** 当前分支名（如 `main`）；不可用时为 `null`。 */
  readonly branch: string | null;
  /** HEAD short hash；不可用时为 `null`。 */
  readonly headShort: string | null;
  /** Worktree 是否干净（含 untracked + modified + staged）。 */
  readonly clean: boolean;
  /** Dirty 条目数量（基于 `git status --porcelain` 非空行计数）。 */
  readonly dirtyCount: number;
  /** Phase 3A advisory：Phase 3B write-record dirty rule 摘要。 */
  readonly dirtyPolicyForWrite: string;
}

const DIRTY_POLICY_NOTE =
  "write-record will reject any dirty file except Walla WEM untracked";

async function runGit(args: string[], cwd: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync("git", args, {
      cwd,
      timeout: 5_000,
      maxBuffer: 256 * 1024,
    });
    return stdout;
  } catch {
    return null;
  }
}

/**
 * 收集 git status 摘要。
 *
 * @param cwd 仓库根目录；默认 `process.cwd()`（dev server 启动时通常等于
 *            Joi_Prototype 仓库根）。
 *            Repository root; defaults to `process.cwd()` (the dev server
 *            typically launches from the Joi_Prototype repo root).
 */
export async function getMtrsGitStatusSummary(
  cwd: string = process.cwd(),
): Promise<MtrsGitStatusSummary> {
  const branchOut = await runGit(["rev-parse", "--abbrev-ref", "HEAD"], cwd);
  if (branchOut === null) {
    return {
      available: false,
      branch: null,
      headShort: null,
      clean: false,
      dirtyCount: 0,
      dirtyPolicyForWrite: DIRTY_POLICY_NOTE,
    };
  }
  const branch = branchOut.trim() || null;
  const headOut = await runGit(["rev-parse", "--short", "HEAD"], cwd);
  const headShort = headOut?.trim() || null;
  const statusOut = await runGit(["status", "--porcelain"], cwd);
  const lines = (statusOut ?? "")
    .split("\n")
    .map((l) => l)
    .filter((l) => l.length > 0);
  return {
    available: true,
    branch,
    headShort,
    clean: lines.length === 0,
    dirtyCount: lines.length,
    dirtyPolicyForWrite: DIRTY_POLICY_NOTE,
  };
}

/**
 * Phase 3B raw porcelain accessor.
 *
 * Phase 3B 的 dirty-tree hard gate 需要 *逐行* 检查每个 dirty 条目是否
 * 命中 Walla WEM untracked 白名单（见 `mtrsDirtyTreeGate.ts`），因此
 * 必须拿到原始 `git status --porcelain` 字节，不是聚合摘要。本函数依然
 * 是 read-only：仅调用 `git status --porcelain`，绝不调用任何 git
 * mutation 子命令或 fs disk-write API。
 *
 * Phase 3B's hard dirty-tree gate inspects every porcelain entry to
 * decide whether each is the Walla WEM untracked exception (see
 * `mtrsDirtyTreeGate.ts`), so it needs the raw porcelain bytes, not
 * the aggregate summary. This function stays read-only: it only
 * invokes `git status --porcelain` and NEVER any git mutation
 * subcommand nor any fs disk-write API.
 *
 * 返回 `null` 表示 git 不可用 / 不在仓库内 / git 调用失败；Phase 3B
 * handler 在该情况下 hard reject（参见 `mtrsWriteHandler.ts`
 * `E_GIT_STATUS_UNAVAILABLE`）。
 *
 * Returns `null` if git is unavailable / not in a repo / git call
 * failed; the Phase 3B handler hard-rejects in that case (see
 * `mtrsWriteHandler.ts` `E_GIT_STATUS_UNAVAILABLE`).
 */
export async function getMtrsGitPorcelain(
  cwd: string = process.cwd(),
): Promise<string | null> {
  return await runGit(["status", "--porcelain"], cwd);
}
