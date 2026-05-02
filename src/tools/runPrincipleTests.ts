/**
 * Principle Tests Entry Point — 14_Principle_Tests_Automation compliant.
 *
 * Usage:
 *   npx tsx src/tools/runPrincipleTests.ts                          # mock mode (default)
 *   npx tsx src/tools/runPrincipleTests.ts --provider real           # real LLM mode
 *   npx tsx src/tools/runPrincipleTests.ts --retries 3               # with flaky retry
 *   npx tsx src/tools/runPrincipleTests.ts --report                  # save JSON report
 *   npx tsx src/tools/runPrincipleTests.ts --domain presence         # single domain
 *   npx tsx src/tools/runPrincipleTests.ts --provider real --retries 3 --report  # combined
 *
 * Environment variables for real LLM mode:
 *   OPENAI_API_KEY       (required)
 *   OPENAI_BASE_URL      (default: https://api.openai.com/v1)
 *   LLM_MODEL            (primary model, default: gpt-4o)
 *   LLM_TEMPERATURE      (default: 0.7)
 *   LLM_MAX_TOKENS       (default: 512)
 *   LLM_PROVIDER         (alternative to --provider flag)
 *
 * Multi-model routing (15_Runtime_Multi_Model_Routing):
 *   ESCALATION_MODEL     (escalation model, default: same as LLM_MODEL)
 *   ESCALATION_BASE_URL  (escalation API base, default: same as OPENAI_BASE_URL)
 *   ESCALATION_API_KEY   (escalation API key, default: same as OPENAI_API_KEY)
 *   UTILITY_MODEL        (async utility model, default: gpt-4o-mini)
 */

import { runPrincipleScenarios } from "./principleRunner.js";
import { ALL_SCENARIOS } from "./principleScenarios.js";
import { resolveProviderMode, resolveProviders } from "../providers/providerFactory.js";

const args = process.argv.slice(2);
const retries = args.includes("--retries") ? parseInt(args[args.indexOf("--retries") + 1] || "3", 10) : 1;
const saveReport = args.includes("--report");
const domainFilter = args.includes("--domain") ? args[args.indexOf("--domain") + 1] : undefined;
const providerFlag = args.includes("--provider") ? args[args.indexOf("--provider") + 1] : undefined;

const providerMode = resolveProviderMode(providerFlag);
const providers = resolveProviders(providerMode);

const scenarios = domainFilter
  ? ALL_SCENARIOS.filter((s) => s.domain === domainFilter)
  : ALL_SCENARIOS;

if (scenarios.length === 0) {
  console.error(`No scenarios found for domain: ${domainFilter}`);
  process.exit(1);
}

const modeLabel = providerMode === "real"
  ? ` [REAL: primary=${process.env.LLM_MODEL ?? "gpt-4o"}, escalation=${process.env.ESCALATION_MODEL ?? process.env.LLM_MODEL ?? "gpt-4o"}, utility=${process.env.UTILITY_MODEL ?? "gpt-4o-mini"}]`
  : " [MOCK]";
console.log(`Running ${scenarios.length} principle scenarios${modeLabel}${retries > 1 ? ` (retries=${retries})` : ""}${domainFilter ? ` [domain=${domainFilter}]` : ""}...\n`);

const report = await runPrincipleScenarios(scenarios, {
  retries,
  reportPath: saveReport ? `artifacts/principle-report-${providerMode}-${Date.now()}.json` : undefined,
  providers,
});

const hardFails = report.failed + report.errors;
if (hardFails > 0) {
  process.exit(1);
}
