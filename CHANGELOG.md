# Changelog

All notable changes to `@adbpg-ai/openclaw-mem0` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This package is a fork of upstream
[`@mem0/openclaw-mem0`](https://www.npmjs.com/package/@mem0/openclaw-mem0)
(Apache License 2.0). Independent version numbering of `@adbpg-ai/openclaw-mem0`
starts at `1.0.0`. See `NOTICE` for the full attribution and modification log.

## [1.0.1] - 2026-05-28

### Fixed
- **Spurious "recall timed out" log noise (race condition)**: In the
  upstream auto-recall hook, `Promise.race([recallWork(), timeoutPromise])`
  did not clear the underlying `setTimeout`. When `recallWork()` resolved
  first (the common path), the timer kept ticking and eventually logged
  `openclaw-mem0: recall timed out after Nms, skipping` even though the
  recall had completed and injected memories successfully. The fix adds
  a `recallDone` flag that is set when `recallWork()` resolves and is
  checked inside the timeout's resolve callback. Affects every user of
  this plugin path (not specific to ADBPG); especially noisy in
  cross-region deployments where recall latency is non-trivial.

### Changed
- **Default `RECALL_TIMEOUT_MS` raised from 8s to 30s.** ADBPG cross-region
  deployments (e.g. ECS in Beijing → Long-Term Memory service in Chengdu)
  occasionally exceeded the upstream 8s budget when the server-side
  embedding pipeline cold-started. 30s gives ample headroom while still
  ensuring stuck calls don't block the agent loop indefinitely.

## [1.0.0] - 2026-05-28

Initial release. Forked from upstream `@mem0/openclaw-mem0` v1.0.11.

### Added
- AnalyticDB for PostgreSQL Long-Term Memory as the primary documented
  configuration target (`baseUrl` in `openclaw.json`).
- `uiHints.baseUrl` entry in `openclaw.plugin.json` so the OpenClaw setup
  wizard surfaces the `baseUrl` field for self-hosted endpoints.

### Changed
- `PlatformProvider._init()` (in `providers.ts`) now pre-sets
  `client.telemetryId` to `"external"` when the configured `baseUrl`
  resolves to a host other than `api.mem0.ai`. This bypasses the upstream
  SDK's internal `GET /v1/ping/` probe (which expects a Mem0-cloud-shaped
  response) and is required for compatibility with self-hosted, Mem0
  protocol-compatible services such as ADBPG Long-Term Memory.
- As a side effect of the above, PostHog telemetry phone-home is disabled
  for non-`api.mem0.ai` deployments.
- `openclaw.plugin.json`: `configSchema.baseUrl.description` rewritten
  to document the ADBPG / self-hosted use case.
- `README.md`: rewritten so the ADBPG configuration is the primary
  documented path. Mem0 Cloud configuration is preserved as an alternative.
- npm package metadata: name → `@adbpg-ai/openclaw-mem0`,
  version → `1.0.0`, repository / homepage / author / install spec all
  updated.

### Compatibility
- OpenClaw gateway: `>=2026.4.24` (unchanged from upstream).
- mem0ai SDK pinned at `3.0.3` (unchanged from upstream).
- The plugin id remains `openclaw-mem0`. This means
  `plugins.slots.memory: "openclaw-mem0"` in `openclaw.json` continues to
  work without modification — installing this fork is a drop-in
  replacement for `@mem0/openclaw-mem0`.

### Provenance
- Upstream commit base: `add6aad4` (mem0ai/mem0 main, 2026-05-28).
- Files modified relative to upstream: `providers.ts`,
  `openclaw.plugin.json`, `README.md`. Full diff recorded in `NOTICE`.
