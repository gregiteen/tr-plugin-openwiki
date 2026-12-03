---
type: ui-chunk:chunk
plugin: openwiki
id: excluded-repositories
title: Excluded repositories
description: List, add or remove the repositories that wiki refresh and generation never touch, such as clones, forks and backups.
timestamp: "2026-12-03T13:34:00Z"
intents: [exclude a repository from wiki refresh, list repositories without a wiki, allow a repository to get a wiki again]
surfaces: [page, right]
operations: [exclude]
data: ["exclude:/ok", "exclude:/changed"]
---

<section>
  <h2>Excluded repositories</h2>
  <p>OpenWiki documents only repositories you own. Keep third-party clones, forks of upstream projects, backups and test probes on the exclude list.</p>
  <ol>
    <li>Run <code>total-recall openwiki exclude --json</code> to list the excluded repository paths.</li>
    <li>Add repositories with <code>exclude &lt;name|absolute path&gt;</code>. A name must match one registered project; pass the absolute path when several share it.</li>
    <li>Take a repository off the list with <code>exclude &lt;name|absolute path&gt; --remove</code>.</li>
  </ol>
  <p>Refresh reports an excluded repository as <code>excluded</code> and starts no job for it. <code>generate</code> refuses it until it is removed from the list.</p>
</section>
