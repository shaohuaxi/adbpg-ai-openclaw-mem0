/**
 * Tests for PlatformProvider._init — verifies that the SDK's auto-ping is
 * skipped when pointing at a non-mem0.ai host (self-hosted server, ADBPG, or
 * any mem0-protocol-compatible service that may not implement `/v1/ping/`).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// `mem0ai` mock — captures every constructed MemoryClient so tests can assert
// on the post-construction state without doing real HTTP.
const constructedClients: Array<{
  apiKey: string;
  host?: string;
  telemetryId: string;
}> = [];

vi.mock("mem0ai", () => {
  return {
    default: class MockMemoryClient {
      apiKey: string;
      host?: string;
      telemetryId = "";
      constructor(opts: { apiKey: string; host?: string }) {
        this.apiKey = opts.apiKey;
        this.host = opts.host;
        constructedClients.push(this);
      }
      // The real client lazily calls these; we just stub them so the test
      // can drive _init via a method call.
      async add() {
        return [];
      }
      async search() {
        return { results: [] };
      }
      async getAll() {
        return [];
      }
    },
  };
});

const fakeApi = {
  resolvePath: (p: string) => p,
  logger: { info: () => {}, warn: () => {}, error: () => {} },
} as any;

beforeEach(() => {
  constructedClients.length = 0;
});

describe("PlatformProvider — auto-ping skip for non-mem0.ai hosts", () => {
  it("pre-sets telemetryId when baseUrl points at a self-hosted/ADBPG host", async () => {
    const { createProvider } = await import("../providers.ts");
    const provider = createProvider(
      {
        mode: "platform",
        apiKey: "sk-test",
        baseUrl: "https://api-longmemory-cn-chengdu.opentrust.net",
        userId: "alice",
        autoCapture: true,
        autoRecall: true,
        customInstructions: "",
        customCategories: {},
        searchThreshold: 0.3,
        topK: 5,
      } as any,
      fakeApi,
    );
    // Trigger lazy init via a no-op call
    await provider.search("hello", { user_id: "alice" } as any);
    expect(constructedClients).toHaveLength(1);
    const c = constructedClients[0];
    expect(c.host).toBe("https://api-longmemory-cn-chengdu.opentrust.net");
    expect(c.telemetryId).toBe("external");
  });

  it("leaves telemetryId untouched when baseUrl is mem0 cloud (api.mem0.ai)", async () => {
    const { createProvider } = await import("../providers.ts");
    const provider = createProvider(
      {
        mode: "platform",
        apiKey: "sk-test",
        baseUrl: "https://api.mem0.ai",
        userId: "alice",
        autoCapture: true,
        autoRecall: true,
        customInstructions: "",
        customCategories: {},
        searchThreshold: 0.3,
        topK: 5,
      } as any,
      fakeApi,
    );
    await provider.search("hello", { user_id: "alice" } as any);
    expect(constructedClients).toHaveLength(1);
    expect(constructedClients[0].telemetryId).toBe("");
  });

  it("leaves telemetryId untouched when baseUrl is omitted (default mem0 cloud)", async () => {
    const { createProvider } = await import("../providers.ts");
    const provider = createProvider(
      {
        mode: "platform",
        apiKey: "sk-test",
        userId: "alice",
        autoCapture: true,
        autoRecall: true,
        customInstructions: "",
        customCategories: {},
        searchThreshold: 0.3,
        topK: 5,
      } as any,
      fakeApi,
    );
    await provider.search("hello", { user_id: "alice" } as any);
    expect(constructedClients).toHaveLength(1);
    expect(constructedClients[0].host).toBeUndefined();
    expect(constructedClients[0].telemetryId).toBe("");
  });
});
