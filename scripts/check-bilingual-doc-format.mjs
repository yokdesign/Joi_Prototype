#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const STRICT = process.argv.includes("--strict");

const ROUND2_MARKERS = [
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

function hasCjk(text) {
  return /[\u3400-\u9fff]/.test(text);
}

function hasLatin(text) {
  return /[A-Za-z]/.test(text);
}

function paragraphStats(text) {
  const body = stripCodeFences(text);
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !p.startsWith("|"))
    .filter((p) => !p.startsWith("- "))
    .filter((p) => !p.startsWith("* "))
    .filter((p) => !/^#+\s/.test(p));

  let cjkOnly = 0;
  let latinOnly = 0;
  let mixed = 0;
  for (const p of paragraphs) {
    const cjk = hasCjk(p);
    const latin = hasLatin(p);
    if (cjk && latin) mixed += 1;
    else if (cjk) cjkOnly += 1;
    else if (latin) latinOnly += 1;
  }
  return { paragraphs: paragraphs.length, cjkOnly, latinOnly, mixed };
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

function hasCoverageMarker(text) {
  return ROUND2_MARKERS.some((marker) => text.includes(marker));
}

function analyze(file) {
  const text = fs.readFileSync(path.join(ROOT, file), "utf8");
  const reasons = [];
  const coverage = hasCoverageMarker(text);
  const headings = headingStats(text);
  const paragraphs = paragraphStats(text);
  const isDec = /_DEC_/.test(file) || text.includes("Decision class") || text.includes("DEC-");
  const isMtr = file.startsWith("Docs/Manual_Test_Records/");

  if (coverage) {
    return { file, status: "covered", reasons, headings, paragraphs };
  }

  if (headings.headings > 0 && headings.bilingual === 0) {
    reasons.push("headings_have_no_bilingual_marker");
  }

  if (paragraphs.paragraphs >= 4 && paragraphs.cjkOnly === 0 && paragraphs.mixed < 2) {
    reasons.push("english_primary_body_without_cjk_coverage");
  }

  if (paragraphs.paragraphs >= 4 && paragraphs.latinOnly === 0 && paragraphs.mixed < 2) {
    reasons.push("chinese_primary_body_without_english_coverage");
  }

  if (headings.bilingual > 0 && paragraphs.mixed <= 1 && (paragraphs.cjkOnly > 3 || paragraphs.latinOnly > 3)) {
    reasons.push("heading_only_bilingual_suspicion");
  }

  if (isDec) {
    for (const term of REQUIRED_DEC_TERMS) {
      if (!text.includes(term)) {
        reasons.push(`dec_missing_${term.toLowerCase().replace(/\s+/g, "_")}`);
      }
    }
  }

  if (isMtr) {
    const mtrTerms = ["Summary", "Validation", "Redlines", "Next"];
    const present = mtrTerms.filter((term) => text.includes(term)).length;
    if (present < 2) {
      reasons.push("mtr_explanatory_sections_unclear");
    }
  }

  return {
    file,
    status: reasons.length === 0 ? "clean" : "suspicious",
    reasons,
    headings,
    paragraphs,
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
const covered = results.filter((result) => result.status === "covered");
const suspicious = results.filter((result) => result.status === "suspicious");
const clean = results.filter((result) => result.status === "clean");

console.log("Joi bilingual doc format check (warning-only)");
console.log(`Files checked: ${results.length}`);
console.log(`Covered by explicit bilingual repair marker: ${covered.length}`);
console.log(`Clean by heuristic: ${clean.length}`);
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
