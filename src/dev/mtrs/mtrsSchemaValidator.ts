/**
 * MTRS basic schema validator（DEC-078 Phase 3A R-W7）。
 *
 * MTRS basic schema validator (DEC-078 Phase 3A R-W7).
 *
 * Phase 3A 仅做 *最小* 结构校验（substring containment），不解析 markdown
 * AST、不规范化 heading 文本。Owner OQ §7 锁定的 required / optional 分类：
 *
 *   Required section headings（缺失 = error）：
 *     - `# Manual Test Record`
 *     - `## §0 Front-matter`
 *     - `## §1 Session Metadata`
 *     - `## §2 Test Records`
 *     - `## §3 Evidence Items`
 *     - `## §4 Redline`
 *     - `## §7 Non-claims`（或 `## §7 Non-claims / 非声明`）
 *
 *   Required metadata fields（缺失 = error）：
 *     - `record_id`
 *     - `work_package`
 *     - `canonical_baseline`
 *
 *   Optional cross-reference（缺失 = warning）：
 *     - `Docs/51_Manual_Test_Record_System_zh.md`
 *
 * 此模块是 *pure*：无 I/O / 无 `process.env` / 无 `child_process`。
 * Pure module: no I/O, no `process.env`, no `child_process`.
 */

export interface MtrsSchemaValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

interface RequiredCheck {
  readonly code: string;
  readonly needle: string;
}

const REQUIRED_SECTIONS: readonly RequiredCheck[] = [
  { code: "S1_MISSING_TITLE", needle: "# Manual Test Record" },
  { code: "S2_MISSING_SECTION_0_FRONT_MATTER", needle: "## §0 Front-matter" },
  { code: "S3_MISSING_SECTION_1_SESSION_METADATA", needle: "## §1 Session Metadata" },
  { code: "S4_MISSING_SECTION_2_TEST_RECORDS", needle: "## §2 Test Records" },
  { code: "S5_MISSING_SECTION_3_EVIDENCE_ITEMS", needle: "## §3 Evidence Items" },
  { code: "S6_MISSING_SECTION_4_REDLINE", needle: "## §4 Redline" },
];

const REQUIRED_FIELDS: readonly RequiredCheck[] = [
  { code: "S8_MISSING_RECORD_ID", needle: "record_id" },
  { code: "S9_MISSING_WORK_PACKAGE", needle: "work_package" },
  { code: "S10_MISSING_CANONICAL_BASELINE", needle: "canonical_baseline" },
];

const OPTIONAL_CROSS_REFERENCES: readonly RequiredCheck[] = [
  {
    code: "S11_MISSING_CHARTER_CROSS_REFERENCE",
    needle: "Docs/51_Manual_Test_Record_System_zh.md",
  },
];

export function validateMtrsSchema(
  content: unknown,
): MtrsSchemaValidationResult {
  if (typeof content !== "string") {
    return {
      ok: false,
      errors: ["S0_CONTENT_NOT_STRING"],
      warnings: [],
    };
  }

  const errors: string[] = [];
  for (const check of REQUIRED_SECTIONS) {
    if (!content.includes(check.needle)) errors.push(check.code);
  }

  // §7 Non-claims accepts either the bilingual form or the bare form.
  if (
    !content.includes("## §7 Non-claims / 非声明") &&
    !content.includes("## §7 Non-claims")
  ) {
    errors.push("S7_MISSING_SECTION_7_NON_CLAIMS");
  }

  for (const check of REQUIRED_FIELDS) {
    if (!content.includes(check.needle)) errors.push(check.code);
  }

  const warnings: string[] = [];
  for (const check of OPTIONAL_CROSS_REFERENCES) {
    if (!content.includes(check.needle)) warnings.push(check.code);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}
