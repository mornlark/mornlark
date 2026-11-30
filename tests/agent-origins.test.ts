import assert from "node:assert/strict";
import { test } from "node:test";
import { checkOrigin } from "../lib/agents/http";
import { handleMcp } from "../lib/agents/mcp";

test("standalone MCP accepts the configured public Host and browser origin", async (t) => {
  const previous = process.env.AGENT_PUBLIC_ORIGIN;
  process.env.AGENT_PUBLIC_ORIGIN = "https://catalog-example.run.app";
  t.after(() => {
    if (previous === undefined) delete process.env.AGENT_PUBLIC_ORIGIN;
    else process.env.AGENT_PUBLIC_ORIGIN = previous;
  });

  const url = "http://0.0.0.0:8080/mcp";
  const response = await handleMcp(
    new Request(url, {
      method: "POST",
      headers: {
        Host: "catalog-example.run.app",
        Origin: "https://catalog-example.run.app",
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-11-25",
          capabilities: {},
          clientInfo: { name: "origin-test", version: "1" },
        },
      }),
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(
    (await response.json()).result.serverInfo.name,
    "com.mornlark/catalog",
  );

  const check = (headers: HeadersInit) =>
    checkOrigin(new Request(url, { headers }), { requireKnownHost: true });
  check({ Host: "mornlark.com:443", Origin: "https://mornlark.com" });
  check({ Host: "127.0.0.1:3100", Origin: "http://127.0.0.1:3100" });
  check({ Host: "[::1]:8080" });
  assert.throws(
    () => check({ Host: "catalog-example.run.app", Origin: "https://other.run.app" }),
    /Cross-origin/,
  );
  assert.throws(
    () => check({ Host: "localhost:3100", Origin: "http://localhost:3101" }),
    /Cross-origin/,
  );
  assert.throws(
    () => check({ Host: "other.run.app", "X-Forwarded-Host": "catalog-example.run.app" }),
    /Unsupported host/,
  );
  assert.throws(() => check({ Host: "0.0.0.0:8080" }), /Unsupported host/);
});
