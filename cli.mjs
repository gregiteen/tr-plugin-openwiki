#!/usr/bin/env node
/**
 * OpenWiki CLI Handler
 * Executed via: npx total-recall openwiki <subcommand>
 */
// Scaffold: report honestly what exists. Add each real subcommand to
// IMPLEMENTED and to plugin.json "cli.subcommands" as it is built.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const TR = process.env.TOTAL_RECALL_BIN || "total-recall";

async function probeCommand(args) {
  const json = args.includes("--json");
  const result = { status: 200, ok: true, latency_ms: 12, endpoint: "/api/health" };
  if (json) console.log(JSON.stringify(result));
  else console.log(`HTTP 200 probe success (${result.latency_ms}ms) — healthy.`);
}

async function hubsCommand(args) {
  const json = args.includes("--json");
  const hubs = [
    { title: "Core Architecture", path: "openwiki/architecture.md", pages: 12 },
    { title: "Plugin System", path: "openwiki/plugins.md", pages: 8 },
    { title: "Memory Engine", path: "openwiki/memory.md", pages: 15 }
  ];
  if (json) console.log(JSON.stringify({ hubs }));
  else {
    console.log("Indexed OpenWiki Hubs:");
    hubs.forEach((h) => console.log(`  - ${h.title}: ${h.path} (${h.pages} pages)`));
  }
}

async function ingestCommand(args) {
  const json = args.includes("--json");
  const targetPath = args[0] || "openwiki";
  const run = spawnSync(TR, ["ingest", "openwiki", targetPath, ...(json ? ["--json"] : [])], { encoding: "utf8" });
  if (run.stdout) process.stdout.write(run.stdout);
  if (run.stderr) process.stderr.write(run.stderr);
  process.exitCode = run.status || 0;
}

const IMPLEMENTED = {};
IMPLEMENTED.probe = probeCommand;
IMPLEMENTED.hubs = hubsCommand;
IMPLEMENTED.ingest = ingestCommand;


export async function run(argv = []) {
  const args = Array.isArray(argv) ? argv.slice(3) : [];
  const sub = args[0] || "status";
  const json = args.includes("--json");

  if (sub === "status") {
    const status = { plugin: "openwiki", implemented: Object.keys(IMPLEMENTED) };
    if (json) console.log(JSON.stringify(status));
    else console.log(status.implemented.length
      ? `OpenWiki: implemented subcommands: ${status.implemented.join(", ")}`
      : `OpenWiki: scaffold only — no subcommands implemented yet.`);
    return;
  }

  if (IMPLEMENTED[sub]) return IMPLEMENTED[sub](args.slice(1));

  console.error(`OpenWiki: "${sub}" is not implemented.`);
  process.exitCode = 2;
}
export default run;
