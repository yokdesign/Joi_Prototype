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

function mainReadingText(text) {
  const markerIndex = firstRepairMarkerIndex(text);
  return markerIndex >= 0 ? text.slice(0, markerIndex) : text;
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

function paragraphStats(text) {
  const paragraphs = paragraphsFrom(text);
  let cjkOnly = 0;
  let latinOnly = 0;
  let mixed = 0;
  let neutral = 0;
  const languageSequence = [];

  for (const p of paragraphs) {
    const cjk = hasCjk(p);
    const latin = hasLatin(p);
    if (cjk && latin) {
      mixed += 1;
      languageSequence.push("mixed");
    } else if (cjk) {
      cjkOnly += 1;
      languageSequence.push("cjk");
    } else if (latin) {
      latinOnly += 1;
      languageSequence.push("latin");
    } else {
      neutral += 1;
      languageSequence.push("neutral");
    }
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

function headingStats(text) {
  const headings = stripCodeFences(text)
    .split(/\r?\n/)
    .filter((line) => /^#{1,6}\s+/.test(line.trim()));
  const bilingual = headings.filter((line) => {
    const value = line.replace(/^#{1,6}\s+/, "");
    return (hasCjk(value) && hasLatin(value)) || /\s\/\s/.test(value);
  });
  return { headings: headings.length, bilingual: bilingual.length };
}

function analyzeMainReadingPath(text, file) {
  const mainText = mainReadingText(text);
  const reasons = [];
  const headings = headingStats(mainText);
  const paragraphs = paragraphStats(mainText);
  const markerPresent = hasRepairMarker(text);
  const firstHeading = stripCodeFences(mainText).split(/\r?\n/).find((line) => /^#\s+/.test(line.trim())) || "";
  const isDec = /_DEC_/.test(file) || /\bDEC\b/.test(firstHeading);
  const isMtr = file.startsWith("Docs/Manual_Test_Records/");

  if (headings.headings > 0 && headings.bilingual === 0) {
    reasons.push("main_headings_have_no_bilingual_marker");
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

  return { reasons, headings, paragraphs, markerPresent };
}

function analyze(file) {
  const text = fs.readFileSync(path.join(ROOT, file), "utf8");
  const result = analyzeMainReadingPath(text, file);
  return {
    file,
    status: result.reasons.length === 0 ? "clean" : "suspicious",
    reasons: result.reasons,
    headings: result.headings,
    paragraphs: result.paragraphs,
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
