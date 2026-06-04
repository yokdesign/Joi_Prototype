#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const STRICT = process.argv.includes("--strict");

const REPAIR_MARKERS = [
  "Round 2 Strict Bilingual Restatement / 第二轮严格双语重述",
  "Bilingual Format Repair Addendum / 双语格式修复附录",
  "Bilingual Format Repair Note / 双语格式修复说明",
];

const REQUIRED_DEC_TERMS = [
  "Problem",
  "Options",
  "Decision",
  "Redlines",
  "Acceptance Criteria",
];

const HISTORICAL_BODY_BOUNDARIES = [
  "## 历史正文保留 / Historical Body Preserved",
];

const ENGLISH_EXPLANATORY_LABELS = [
  "Official sources",
  "Classification",
  "Public-doc summary",
  "Benchmark stance",
  "Governance notes",
  "Recommended next WP",
  "Execution WP after Owner selection",
  "Purpose",
  "This WP is complete if",
  "Scores are",
  "Future realtime/runtime candidates",
  "Deferred candidates",
  "Blocked for the current benchmark",
  "Listening quality claims",
];

const ENGLISH_TABLE_HEADER_TERMS = [
  "Provider",
  "Meaning",
  "Current policy",
  "Why enter",
  "Allowed route",
  "Hard stops",
  "Future realtime reason",
  "Current limit",
  "Confirmation",
  "Governance Risk",
  "Implementation Complexity",
];

const SKIP_PREFIXES = [
  "Docs/Manus_Reports/",
  "Docs/Google_Drive",
  "node_modules/",
  "dist/",
  "coverage/",
  "artifacts/",
];

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = toPosix(path.relative(ROOT, full));
    if (SKIP_PREFIXES.some((prefix) => rel.startsWith(prefix))) {
      continue;
    }
    if (entry.isDirectory()) {
      walk(full, out);
    } else {
      out.push(rel);
    }
  }
  return out;
}

function numberedDocNumber(file) {
  const match = /^Docs\/(\d+)_.*\.md$/.exec(file);
  return match ? Number(match[1]) : null;
}

function isDefaultScope(file) {
  const n = numberedDocNumber(file);
  if (n !== null && n >= 71) return true;
  if (file === "Docs/Voice_Assets/README.md") return true;
  if (/^Docs\/Manual_Test_Records\/2026-06-0[23].*(voice|micro-response|debug).*\.md$/i.test(file)) return true;
  return false;
}

function stripCodeFences(text) {
  return text.replace(/```[\s\S]*?```/g, "");
}

function firstRepairMarkerIndex(text) {
  const indexes = REPAIR_MARKERS
    .map((marker) => text.indexOf(marker))
    .filter((index) => index >= 0);
  return indexes.length > 0 ? Math.min(...indexes) : -1;
}

function firstHistoricalBodyBoundaryIndex(text) {
  const indexes = HISTORICAL_BODY_BOUNDARIES
    .map((marker) => text.indexOf(marker))
    .filter((index) => index >= 0);
  return indexes.length > 0 ? Math.min(...indexes) : -1;
}

function mainReadingText(text) {
  const markerIndex = firstRepairMarkerIndex(text);
  const historicalBoundaryIndex = firstHistoricalBodyBoundaryIndex(text);
  const indexes = [markerIndex, historicalBoundaryIndex].filter((index) => index >= 0);
  return indexes.length > 0 ? text.slice(0, Math.min(...indexes)) : text;
}

function hasRepairMarker(text) {
  return firstRepairMarkerIndex(text) >= 0;
}

function hasCjk(text) {
  return /[\u3400-\u9fff]/.test(text);
}

function hasLatin(text) {
  return /[A-Za-z]/.test(text);
}

function normalizeNaturalLanguage(text) {
  return text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/[|_*()[\]{}<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function latinWordCount(text) {
  return (normalizeNaturalLanguage(text).match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
}

function cjkCharCount(text) {
  return (normalizeNaturalLanguage(text).match(/[\u3400-\u9fff]/g) || []).length;
}

function isTableLike(paragraph) {
  return paragraph
    .split(/\r?\n/)
    .every((line) => line.trim().startsWith("|") || /^[-:|\s]+$/.test(line.trim()));
}

function isListLike(paragraph) {
  return paragraph
    .split(/\r?\n/)
    .every((line) => /^(\s*[-*]\s+|\s*\d+[.)]\s+)/.test(line.trim()));
}

function isMetadataBlock(paragraph) {
  return paragraph
    .split(/\r?\n/)
    .every((line) => /^[-*]\s+[A-Za-z][A-Za-z /_-]+:/.test(line.trim()));
}

function paragraphsFrom(text) {
  const body = stripCodeFences(text);
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !isTableLike(p))
    .filter((p) => !isListLike(p))
    .filter((p) => !isMetadataBlock(p))
    .filter((p) => !/^#{1,6}\s/.test(p));
}

function paragraphLanguage(paragraph) {
  const normalized = normalizeNaturalLanguage(paragraph);
  const cjk = hasCjk(normalized);
  const latin = hasLatin(normalized);
  if (cjk && latin) return "mixed";
  if (cjk) return "cjk";
  if (latin) return "latin";
  return "neutral";
}

function isSubstantiveCjkParagraph(paragraph) {
  return cjkCharCount(paragraph) >= 12;
}

function isSubstantiveLatinParagraph(paragraph) {
  return latinWordCount(paragraph) >= 8;
}

function startsWithEnglishExplanatoryLabel(paragraph) {
  const trimmed = paragraph.trim();
  return ENGLISH_EXPLANATORY_LABELS.some((label) => {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`^${escaped}\\s*:`, "i").test(trimmed);
  });
}

function paragraphStats(text) {
  const paragraphs = paragraphsFrom(text);
  let cjkOnly = 0;
  let latinOnly = 0;
  let mixed = 0;
  let neutral = 0;
  const languageSequence = [];

  for (const p of paragraphs) {
    const language = paragraphLanguage(p);
    if (language === "mixed") {
      mixed += 1;
    } else if (language === "cjk") {
      cjkOnly += 1;
    } else if (language === "latin") {
      latinOnly += 1;
    } else {
      neutral += 1;
    }
    languageSequence.push(language);
  }

  let cjkThenLatinPairs = 0;
  for (let i = 0; i < languageSequence.length - 1; i += 1) {
    if (languageSequence[i] === "cjk" && languageSequence[i + 1] === "latin") {
      cjkThenLatinPairs += 1;
    }
  }

  return {
    paragraphs: paragraphs.length,
    cjkOnly,
    latinOnly,
    mixed,
    neutral,
    cjkThenLatinPairs,
  };
}

function adjacentPairStats(text) {
  const paragraphs = paragraphsFrom(text);
  const languages = paragraphs.map(paragraphLanguage);
  let cjkWithoutEnglishNext = 0;
  let latinWithoutChinesePrev = 0;
  let englishLabelWithoutChineseCounterpart = 0;
  let maxLatinRun = 0;
  let maxCjkRun = 0;
  let currentLatinRun = 0;
  let currentCjkRun = 0;

  for (let i = 0; i < paragraphs.length; i += 1) {
    const current = languages[i];
    const previous = languages[i - 1];
    const next = languages[i + 1];
    const paragraph = paragraphs[i];

    if (current === "latin") {
      currentLatinRun += 1;
      maxLatinRun = Math.max(maxLatinRun, currentLatinRun);
    } else {
      currentLatinRun = 0;
    }

    if (current === "cjk") {
      currentCjkRun += 1;
      maxCjkRun = Math.max(maxCjkRun, currentCjkRun);
    } else {
      currentCjkRun = 0;
    }

    if (current === "cjk" && isSubstantiveCjkParagraph(paragraph) && next !== "latin" && next !== "mixed") {
      cjkWithoutEnglishNext += 1;
    }

    if (current === "latin" && isSubstantiveLatinParagraph(paragraph) && previous !== "cjk" && previous !== "mixed") {
      latinWithoutChinesePrev += 1;
    }

    if (startsWithEnglishExplanatoryLabel(paragraph) && previous !== "cjk" && previous !== "mixed" && current !== "mixed") {
      englishLabelWithoutChineseCounterpart += 1;
    }
  }

  return {
    cjkWithoutEnglishNext,
    latinWithoutChinesePrev,
    englishLabelWithoutChineseCounterpart,
    maxLatinRun,
    maxCjkRun,
  };
}

function headingStats(text) {
  const headings = stripCodeFences(text)
    .split(/\r?\n/)
    .map((line) => {
      const match = /^(#{1,6})\s+(.+)$/.exec(line.trim());
      return match ? { level: match[1].length, value: match[2] } : null;
    })
    .filter(Boolean);
  const mainHeadings = headings.filter((heading) => heading.level <= 2);
  const bilingual = headings.filter((heading) => {
    const value = heading.value;
    return (hasCjk(value) && hasLatin(value)) || /\s\/\s/.test(value);
  });
  const mainBilingual = mainHeadings.filter((heading) => {
    const value = heading.value;
    return (hasCjk(value) && hasLatin(value)) || /\s\/\s/.test(value);
  });
  return {
    headings: headings.length,
    bilingual: bilingual.length,
    mainHeadings: mainHeadings.length,
    mainBilingual: mainBilingual.length,
    mainMonolingual: mainHeadings.length - mainBilingual.length,
  };
}

function tableStats(text) {
  const lines = stripCodeFences(text).split(/\r?\n/);
  let englishOnlyHeaderRows = 0;
  let longEnglishRows = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const next = lines[i + 1]?.trim() || "";
    if (!line.startsWith("|")) {
      continue;
    }

    const isDelimiter = /^[-:|\s]+$/.test(line);
    if (isDelimiter) {
      continue;
    }

    const normalized = normalizeNaturalLanguage(line);
    const cjk = hasCjk(normalized);
    const latin = hasLatin(normalized);
    const isHeader = next.startsWith("|") && /^[-:|\s]+$/.test(next);

    if (
      isHeader &&
      latin &&
      !cjk &&
      ENGLISH_TABLE_HEADER_TERMS.some((term) => normalized.includes(term))
    ) {
      englishOnlyHeaderRows += 1;
    }

    if (!isHeader && latin && !cjk && latinWordCount(normalized) >= 10) {
      longEnglishRows += 1;
    }
  }

  return { englishOnlyHeaderRows, longEnglishRows };
}

function analyzeMainReadingPath(text, file) {
  const mainText = mainReadingText(text);
  const reasons = [];
  const headings = headingStats(mainText);
  const paragraphs = paragraphStats(mainText);
  const pairs = adjacentPairStats(mainText);
  const tables = tableStats(mainText);
  const markerPresent = hasRepairMarker(text);
  const firstHeading = stripCodeFences(mainText).split(/\r?\n/).find((line) => /^#\s+/.test(line.trim())) || "";
  const isDec = /_DEC_/.test(file) || /\bDEC\b/.test(firstHeading);
  const isMtr = file.startsWith("Docs/Manual_Test_Records/");

  if (headings.mainHeadings > 0 && headings.mainBilingual === 0) {
    reasons.push("main_headings_have_no_bilingual_marker");
  }

  if (headings.mainHeadings >= 4 && headings.mainMonolingual >= 2 && headings.mainBilingual < headings.mainHeadings - 1) {
    reasons.push("main_headings_bilingual_coverage_low");
  }

  if (paragraphs.paragraphs >= 4 && paragraphs.cjkOnly === 0 && paragraphs.mixed < 2) {
    reasons.push("main_english_primary_body_without_cjk_coverage");
  }

  if (paragraphs.paragraphs >= 4 && paragraphs.latinOnly === 0 && paragraphs.mixed < 2) {
    reasons.push("main_chinese_primary_body_without_english_coverage");
  }

  if (
    paragraphs.paragraphs >= 8 &&
    paragraphs.latinOnly >= Math.max(4, paragraphs.cjkOnly * 2 + 2) &&
    paragraphs.cjkThenLatinPairs < 2 &&
    paragraphs.mixed < 4
  ) {
    reasons.push("main_body_large_english_block_without_adjacent_chinese_counterparts");
  }

  if (
    paragraphs.paragraphs >= 8 &&
    paragraphs.cjkOnly >= Math.max(4, paragraphs.latinOnly * 2 + 2) &&
    paragraphs.cjkThenLatinPairs < 2 &&
    paragraphs.mixed < 4
  ) {
    reasons.push("main_body_large_chinese_block_without_adjacent_english_counterparts");
  }

  if (headings.bilingual > 0 && paragraphs.mixed <= 1 && paragraphs.cjkThenLatinPairs < 2 && (paragraphs.cjkOnly > 3 || paragraphs.latinOnly > 3)) {
    reasons.push("heading_only_bilingual_suspicion");
  }

  if (pairs.cjkWithoutEnglishNext >= 3) {
    reasons.push("cjk_paragraphs_missing_immediate_english_counterparts");
  }

  if (pairs.latinWithoutChinesePrev >= 3) {
    reasons.push("english_paragraphs_missing_immediate_chinese_counterparts");
  }

  if (pairs.englishLabelWithoutChineseCounterpart >= 2) {
    reasons.push("english_explanatory_labels_missing_chinese_counterparts");
  }

  if (pairs.maxLatinRun >= 4) {
    reasons.push("main_reading_path_contains_long_english_paragraph_run");
  }

  if (pairs.maxCjkRun >= 4) {
    reasons.push("main_reading_path_contains_long_chinese_paragraph_run");
  }

  if (tables.englishOnlyHeaderRows >= 2) {
    reasons.push("table_headers_english_only_in_governance_doc");
  }

  if (tables.longEnglishRows >= 4 && paragraphs.mixed < 4) {
    reasons.push("table_rows_contain_long_english_notes_without_chinese");
  }

  if (markerPresent && reasons.length > 0) {
    reasons.push("repair_marker_present_but_main_reading_path_still_suspicious");
  }

  if (isDec) {
    for (const term of REQUIRED_DEC_TERMS) {
      if (!mainText.includes(term)) {
        reasons.push(`dec_main_missing_${term.toLowerCase().replace(/\s+/g, "_")}`);
      }
    }
  }

  if (isMtr) {
    const mtrTerms = ["Summary", "Validation", "Redlines", "Next"];
    const present = mtrTerms.filter((term) => mainText.includes(term)).length;
    if (present < 2) {
      reasons.push("mtr_main_explanatory_sections_unclear");
    }
  }

  return { reasons, headings, paragraphs, pairs, tables, markerPresent };
}

function analyze(file) {
  const filePath = path.isAbsolute(file) ? file : path.join(ROOT, file);
  const text = fs.readFileSync(filePath, "utf8");
  const result = analyzeMainReadingPath(text, file);
  return {
    file,
    status: result.reasons.length === 0 ? "clean" : "suspicious",
    reasons: result.reasons,
    headings: result.headings,
    paragraphs: result.paragraphs,
    pairs: result.pairs,
    tables: result.tables,
    markerPresent: result.markerPresent,
  };
}

const explicitFiles = process.argv
  .filter((arg) => !arg.startsWith("--"))
  .slice(2);

const files = explicitFiles.length > 0
  ? explicitFiles
  : walk(path.join(ROOT, "Docs"))
      .filter((file) => file.endsWith(".md"))
      .filter(isDefaultScope)
      .sort();

const results = files.map(analyze);
const markerInfo = results.filter((result) => result.markerPresent);
const suspicious = results.filter((result) => result.status === "suspicious");
const clean = results.filter((result) => result.status === "clean");

console.log("Joi bilingual doc format check (warning-only)");
console.log("Repair marker pass override: disabled");
console.log(`Files checked: ${results.length}`);
console.log(`Files with explicit repair marker (informational only): ${markerInfo.length}`);
console.log(`Clean by main-reading-path heuristic: ${clean.length}`);
console.log(`Suspicious: ${suspicious.length}`);
console.log("Skip policy: code fences, JSON files, paths, hashes, commands, Docs/Manus_Reports, build outputs, artifacts.");

if (suspicious.length > 0) {
  console.log("");
  console.log("Suspicious files:");
  for (const result of suspicious) {
    console.log(`- ${result.file}: ${result.reasons.join(", ")}`);
  }
  console.log("");
  console.log("Status: WARN (report-first; not blocking after:verify)");
} else {
  console.log("Status: PASS (no suspicious files under current warning heuristic)");
}

if (STRICT && suspicious.length > 0) {
  process.exitCode = 1;
}
