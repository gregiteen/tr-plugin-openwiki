# OpenWiki quick start

Discover, inspect and bootstrap source-linked Markdown hubs. The installed plugin also supports generating and ingesting documentation.

[Plugin overview](../README.md)

## Prerequisites and limits

Local bootstrap needs an existing writable destination for real writes. It works without credentials, a server or a provider. Wiki generation runs as a Metaharness job and needs the ai-models profile `openwiki/wiki` and a signed-in Codex or Claude; mesh search needs reachable peers.

## First workflow

```sh
demo_brain=$(mktemp -d)
total-recall openwiki bootstrap --brain "$demo_brain" --dry-run --json
```

The preview reports `dry_run: true`, planned pages and zero files created. Use an empty directory for the first run.

## Next workflow

```sh
total-recall openwiki bootstrap --brain "$demo_brain" --json
```

This writes missing documentation pages to the selected disposable brain and reports created and preserved counts. Ingestion into a project is a separate, explicit memory write. Verify a page’s source references before relying on it.

## Local verification

Executed `total-recall openwiki bootstrap --brain "$demo_brain" --dry-run --json` on the Mac. Six pages planned and zero files created in an empty absolute temporary brain (exit 0). An initial relative path was correctly rejected.

The bootstrap preview uses an empty disposable brain. No provider, generation or ingestion was exercised.

The image shows captured CLI or test output in a local viewer. Temporary paths may be abbreviated.

![Actual OpenWiki command output](evidence/quickstart-cli.png)
