import { execSync } from "node:child_process";
import { runRegressionSuite } from "./selfCheck.js";

const runAll = process.argv.includes("--all");

async function main(): Promise<void> {
  await runRegressionSuite();

  if (runAll) {
    console.log("\n--- Running Demo Beats ---");
    execSync("npx tsx src/tools/demoBeats.ts", { stdio: "inherit", cwd: process.cwd() });

    console.log("\n--- Running Principle Tests ---");
    execSync("npx tsx src/tools/principleTests.ts", { stdio: "inherit", cwd: process.cwd() });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
