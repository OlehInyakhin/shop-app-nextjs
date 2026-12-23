// Thin wrapper around `shopify store execute` (Admin API through Shopify CLI).
// Auth comes from `shopify store auth`; no tokens live in this repo.
import { execSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const STORE =
  process.env.SHOPIFY_STORE ?? "nextjs-headless-store-bgs2ipvn.myshopify.com";

// Run the CLI's entry script with node directly: spawning `shopify.cmd` on
// Windows would need `shell: true`.
function resolveCli() {
  const globalRoot = execSync("npm root -g", { encoding: "utf8" }).trim();
  const runJs = join(globalRoot, "@shopify", "cli", "bin", "run.js");
  if (!existsSync(runJs)) {
    throw new Error(
      `Shopify CLI not found at ${runJs}. Install @shopify/cli globally.`,
    );
  }
  return runJs;
}
const CLI = resolveCli();

/**
 * Runs an Admin API GraphQL document and returns `data`.
 * Throws on transport errors, GraphQL errors and (by default) userErrors.
 */
export function admin(query, variables = {}, { allowUserErrors = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "seed-"));
  try {
    const queryFile = join(dir, "q.graphql");
    const varsFile = join(dir, "v.json");
    const outFile = join(dir, "out.json");
    writeFileSync(queryFile, query);
    writeFileSync(varsFile, JSON.stringify(variables));

    const isMutation = /^\s*mutation\b/.test(query.replace(/^\s*#.*$/gm, ""));
    const result = spawnSync(
      process.execPath,
      [
        CLI,
        "store",
        "execute",
        "-s",
        STORE,
        "--no-input",
        "-j",
        "--query-file",
        queryFile,
        "--variable-file",
        varsFile,
        "--output-file",
        outFile,
        ...(isMutation ? ["--allow-mutations"] : []),
      ],
      { encoding: "utf8" },
    );

    let raw;
    try {
      raw = JSON.parse(readFileSync(outFile, "utf8"));
    } catch {
      const tail = `${result.stdout ?? ""}\n${result.stderr ?? ""}`
        .split("\n")
        .filter((l) => l.includes('"error"'))
        .join("\n");
      throw new Error(
        `shopify store execute failed:\n${tail || result.stderr}`,
      );
    }

    if (raw.errors?.length) {
      throw new Error(`GraphQL errors: ${JSON.stringify(raw.errors, null, 2)}`);
    }
    const data = raw.data ?? raw;

    if (!allowUserErrors) {
      for (const [field, value] of Object.entries(data)) {
        if (
          value &&
          Array.isArray(value.userErrors) &&
          value.userErrors.length
        ) {
          throw new Error(
            `${field} userErrors: ${JSON.stringify(value.userErrors, null, 2)}`,
          );
        }
      }
    }
    return data;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function log(...args) {
  console.log("[seed]", ...args);
}
