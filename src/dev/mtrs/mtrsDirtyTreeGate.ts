/**
 * MTRS dirty-tree decision gate（DEC-078 Phase 3B R-W8 / R-W9）。
 *
 * MTRS dirty-tree decision gate (DEC-078 Phase 3B R-W8 / R-W9).
 *
 * 锁定语义（locked semantics）：
 *   - clean working tree → 允许（authorized）。
 *     clean working tree → authorized.
 *   - 仅有 Walla WEM untracked report（路径在 `Docs/Manus_Reports/`
 *     且 filename 含 Walla / WEM / 情感模型 owner-domain 标识）→ 允许；
 *     此分类由 Owner kickoff §3 锁定；本 gate **不**读取该文件内容、
 *     **不** add / delete / modify。
 *     Only Walla WEM untracked report present (path under
 *     `Docs/Manus_Reports/` and filename contains Walla / WEM /
 *     emotion-model marker) → authorized; classification locked by
 *     Owner kickoff §3. This gate NEVER reads the report content
 *     and NEVER add / delete / modify it.
 *   - 任何其它 M / A / D / ?? 行 → 拒绝（unauthorized dirty）。
 *     Any other M / A / D / ?? line → reject (unauthorized dirty).
 *
 * 信息泄露红线：
 *   - 不返回具体 dirty 文件路径或内容；只返回 `unauthorizedDirtyCount`。
 *     Never return real dirty file paths or content; only return
 *     `unauthorizedDirtyCount`.
 *   - 该不变量由 `mtrsWriteHandler.test.ts > response envelope safety`
 *     与 `mtrsBoundary.test.ts` 联合守护。
 *     The invariant is jointly guarded by
 *     `mtrsWriteHandler.test.ts > response envelope safety` and
 *     `mtrsBoundary.test.ts`.
 *
 * Pure module: no I/O / no `process.env` / no `child_process`. The
 * actual porcelain string is obtained by callers from
 * `mtrsGitStatus.ts` (read-only) and forwarded here for decision.
 */

export interface MtrsDirtyTreeDecision {
  /** True iff the worktree is authorized to write a new MTRS record. */
  readonly authorized: boolean;
  /** Error codes (no file paths, no content); empty when authorized. */
  readonly reasons: readonly string[];
  /** Worktree is truly clean (porcelain empty). */
  readonly clean: boolean;
  /** Only the Walla WEM untracked report is present (still authorized). */
  readonly onlyWallaWemUntracked: boolean;
  /** Count of unauthorized dirty entries. */
  readonly unauthorizedDirtyCount: number;
}

/**
 * Walla WEM untracked report identification predicate.
 *
 * Owner kickoff §3 锁定规则：
 *   - 必须是 untracked（porcelain status `??`）；
 *     must be untracked (porcelain `??`);
 *   - 路径必须以 `Docs/Manus_Reports/` 开头；
 *     path must start with `Docs/Manus_Reports/`;
 *   - filename 必须包含 Walla / WEM / 情感模型 任一 owner-domain 标识。
 *     filename must contain Walla / WEM / 情感模型 marker.
 *
 * 输入是一行 porcelain 文本（含 `XY ` 前缀）；非 untracked 一律返回
 * false，因此 modified / staged / deleted 的 Walla WEM 文件不会被识别为
 * "authorized untracked"。
 *
 * Input is one porcelain line (with `XY ` prefix); anything not
 * untracked returns false, so a modified / staged / deleted Walla WEM
 * file is NOT classified as "authorized untracked".
 */
export function isWallaWemUntrackedPorcelainLine(line: string): boolean {
  if (typeof line !== "string") return false;
  if (!line.startsWith("?? ")) return false;
  let rest = line.slice(3);
  if (rest.startsWith('"') && rest.endsWith('"')) {
    rest = rest.slice(1, -1);
  }
  if (!rest.startsWith("Docs/Manus_Reports/")) return false;
  const haystack = rest.toLowerCase();
  if (haystack.includes("walla")) return true;
  if (haystack.includes("wem")) return true;
  if (rest.includes("情感模型")) return true;
  if (rest.includes("情感")) return true;
  return false;
}

/**
 * Decide whether the worktree (described by raw `git status --porcelain`
 * output) is authorized for a Phase 3B write.
 *
 * Pure function. The caller is responsible for obtaining the porcelain
 * output via a read-only helper (`mtrsGitStatus.ts`).
 */
export function decideMtrsDirtyTree(
  porcelain: string,
): MtrsDirtyTreeDecision {
  const lines = porcelain
    .split("\n")
    .map((l) => l)
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      authorized: true,
      reasons: [],
      clean: true,
      onlyWallaWemUntracked: false,
      unauthorizedDirtyCount: 0,
    };
  }

  let unauthorized = 0;
  for (const line of lines) {
    if (!isWallaWemUntrackedPorcelainLine(line)) {
      unauthorized++;
    }
  }

  if (unauthorized === 0) {
    return {
      authorized: true,
      reasons: [],
      clean: false,
      onlyWallaWemUntracked: true,
      unauthorizedDirtyCount: 0,
    };
  }

  return {
    authorized: false,
    reasons: ["E_DIRTY_TREE_REJECTED"],
    clean: false,
    onlyWallaWemUntracked: false,
    unauthorizedDirtyCount: unauthorized,
  };
}
