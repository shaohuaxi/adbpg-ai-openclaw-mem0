# @adbpg-ai/openclaw-mem0

OpenClaw memory plugin for [AnalyticDB for PostgreSQL Long-Term Memory](https://help.aliyun.com/zh/analyticdb/analyticdb-for-postgresql/) service.

Lets your OpenClaw agent use ADBPG Long-Term Memory as its persistent, cross-session memory backend — auto-recall before each turn, auto-capture after, and a CLI for direct read/write.

> [!IMPORTANT]
> **Disclaimer.** This package is an Apache-2.0 fork of the upstream
> [`@mem0/openclaw-mem0`](https://www.npmjs.com/package/@mem0/openclaw-mem0)
> plugin (Copyright 2023 Taranjeet Singh and the Mem0 contributors), modified
> by Alibaba Cloud to add self-hosted endpoint compatibility. "Mem0" and
> "mem-zero" are trademarks of [mem0.ai](https://mem0.ai); this package is
> not endorsed by, sponsored by, or otherwise affiliated with mem0.ai.
> See [`NOTICE`](./NOTICE) for the full attribution and modification log.

## Why this fork

Upstream `@mem0/openclaw-mem0` is designed for the Mem0 SaaS platform at
`api.mem0.ai`. Its embedded SDK probes `GET /v1/ping/` before any
`add` / `search` call and parses the response in a Mem0-cloud-specific
shape. That probe blocks the plugin from talking to other Mem0 protocol-
compatible services that expose the same `/v3/memories/...` surface but
don't return a Mem0-cloud-shaped ping body.

This fork adds a 9-line guard to `PlatformProvider._init()` so the probe
is skipped whenever `baseUrl` points at a non-`api.mem0.ai` host. The
upstream `add` / `search` codepaths (which use the same `/v3/memories/add/`
and `/v3/memories/search/` endpoints, the same `Authorization: Token`
header, and the same `{query, filters, top_k}` request body that ADBPG
Long-Term Memory implements) work unmodified. Telemetry phone-home is
also disabled for non-`api.mem0.ai` deployments as a privacy side benefit.

The plugin id remains `openclaw-mem0`, so this is a **drop-in replacement**
for the upstream package. Existing `plugins.slots.memory: "openclaw-mem0"`
configuration continues to work without changes.

## Requirements

- OpenClaw gateway `>= 2026.4.24` (recommended: latest)
- Node.js `>= 22.19` (recommended: 24 LTS)
- An ADBPG Long-Term Memory endpoint and API key — see
  [the ADBPG documentation](https://help.aliyun.com/zh/analyticdb/analyticdb-for-postgresql/)
  for how to provision one

## Install

```bash
openclaw plugins install @adbpg-ai/openclaw-mem0
```

Because the plugin id remains `openclaw-mem0`, OpenClaw will refuse to
install this alongside the upstream `@mem0/openclaw-mem0`. If you have
the upstream package installed, uninstall it first:

```bash
openclaw plugins uninstall openclaw-mem0
openclaw plugins install @adbpg-ai/openclaw-mem0
```

## Configure (ADBPG Long-Term Memory)

Add the following to `~/.openclaw/openclaw.json`:

```json5
{
  "plugins": {
    "slots": { "memory": "openclaw-mem0" },
    "entries": {
      "openclaw-mem0": {
        "enabled": true,
        "config": {
          "mode": "platform",
          "apiKey": "${ADBPG_LONGMEMORY_TOKEN}",
          "baseUrl": "https://api-longmemory-cn-chengdu.opentrust.net",
          "userId": "alice"
        }
      }
    }
  }
}
```

Replace `userId` with your application's per-user identifier (any stable
string you choose). Replace `baseUrl` with the regional endpoint shown in
your ADBPG console. Inject the API token as an environment variable, e.g.
in `~/.bashrc`:

```bash
export ADBPG_LONGMEMORY_TOKEN=sk-xxxxxxxxxxxxx
```

OpenClaw resolves `${ADBPG_LONGMEMORY_TOKEN}` at gateway startup before
the plugin sees it. The `~/.openclaw/openclaw.json` file is created with
mode `0600` (owner-readable only); avoid committing it to source control.

Restart the gateway:

```bash
openclaw gateway restart
```

## Verify

```bash
# Health
openclaw mem0 status                                # → "Connected to Mem0"

# Write
openclaw mem0 add "User prefers dark mode" --user-id alice

# (ADBPG processes asynchronously; allow a few seconds)
sleep 8

# Search
openclaw mem0 search "UI preferences" --user-id alice

# List
openclaw mem0 list --user-id alice
```

## Configure (Mem0 Cloud, alternative)

This fork also works against the upstream Mem0 Cloud — simply omit
`baseUrl`:

```json5
"openclaw-mem0": {
  "enabled": true,
  "config": {
    "mode": "platform",
    "apiKey": "${MEM0_API_KEY}",
    "userId": "alice"
  }
}
```

When `baseUrl` is unset (or set to `api.mem0.ai`), the upstream codepath
runs unchanged — including telemetry phone-home and `/v1/ping/` probing.

## Open-source mode (in-process)

The upstream open-source mode (running mem0's in-process SDK with your
own LLM, embedder, and vector store) is preserved unchanged. See
[`docs.mem0.ai/open-source/node-quickstart`](https://docs.mem0.ai/open-source/node-quickstart)
for upstream documentation.

```json5
"openclaw-mem0": {
  "enabled": true,
  "config": {
    "mode": "open-source",
    "userId": "alice"
  }
}
```

## CLI reference

All upstream `openclaw mem0 <subcommand>` commands work unchanged. See
upstream README for full coverage. Common ones:

```bash
openclaw mem0 status
openclaw mem0 add "..."        --user-id <uid>
openclaw mem0 search "..."     --user-id <uid>
openclaw mem0 list             --user-id <uid>
openclaw mem0 get   <memory_id>
openclaw mem0 update <memory_id> "..."
openclaw mem0 delete <memory_id>
openclaw mem0 delete --all     --user-id <uid> --confirm
```

## Architecture

```
                        ┌─────────────────────────┐
   OpenClaw  ─────────► │   openclaw-mem0 plugin  │
   gateway     hooks    │   (this package)        │
                        └────────────┬────────────┘
                                     │ uses mem0ai SDK
                                     ▼
                        ┌─────────────────────────┐
                        │ ADBPG Long-Term Memory  │
                        │ POST /v3/memories/add/  │
                        │ POST /v3/memories/search/
                        │ Authorization: Token …  │
                        └─────────────────────────┘
```

## Building from source

```bash
git clone https://github.com/aliyun/adbpg-ai-openclaw-mem0
cd adbpg-ai-openclaw-mem0
pnpm install
pnpm run build       # → dist/
pnpm run test        # vitest
```

## License

Apache License 2.0 — see [`LICENSE`](./LICENSE) for the full text and
[`NOTICE`](./NOTICE) for attribution and modification log relative to the
upstream `@mem0/openclaw-mem0` package.

## Trademark

"Mem0" and "mem-zero" are trademarks of mem0.ai. "OpenClaw" is a
trademark of its respective owner. Use of those marks in this package is
limited to reasonable and customary descriptive reference, as permitted
by Section 6 of the Apache License, Version 2.0. This package is not
endorsed by, sponsored by, or otherwise affiliated with mem0.ai.

"AnalyticDB" and "AnalyticDB for PostgreSQL" are trademarks of Alibaba
Cloud Computing Co., Ltd.
