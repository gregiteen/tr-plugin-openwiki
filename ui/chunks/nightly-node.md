---
type: ui-chunk:chunk
plugin: openwiki
id: nightly-node
title: Choose the nightly refresh node
description: See which mesh node runs the nightly wiki refresh, choose it or stop it, and read the harness and model its jobs use.
timestamp: "2026-12-03T13:34:00Z"
intents: [choose the nightly wiki refresh node, check whether the nightly refresh is ready, stop the scheduled wiki refresh]
surfaces: [page, right]
operations: [schedule]
data: ["schedule:/node", "schedule:/schedule", "schedule:/ready", "schedule:/agent", "schedule:/model"]
---

<section style="border-inline-start:3px solid var(--color-primary,#8d3e10);padding-inline-start:1rem">
  <h2>Choose the nightly refresh node</h2>
  <p>The nightly refresh stays idle until one mesh node is selected. Pick the node that holds the repository checkouts.</p>
  <ol>
    <li>Run <code>total-recall openwiki schedule --json</code> to read the selected node, the cron schedule, and the harness and model the wiki jobs use. <code>ready</code> is true only when a node is selected and a model resolves.</li>
    <li>Select a node with <code>schedule --node &lt;mesh hostname&gt;</code>, or <code>--node self</code> for this machine.</li>
    <li>Stop the nightly refresh on every node with <code>schedule --off</code>.</li>
  </ol>
  <p>When no model resolves, the result carries <code>runnerError</code> with the reason. Change the model through the ai-models profile <code>openwiki/wiki</code>.</p>
</section>
