import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Under the 2026-07-28 spec there is no handshake: every request carries the
// protocol version and the client's capabilities itself, in params._meta,
// plus matching MCP-Protocol-Version / Mcp-Method / Mcp-Name headers.
const PROTOCOL_VERSION = "2026-07-28";

async function callGreet(name: string, id: number): Promise<string> {
  const response = await exports.default.fetch("http://localhost/mcp", {
    method: "POST",
    headers: {
      // The handler checks the Host header to block DNS-rebinding attacks.
      host: "localhost",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": PROTOCOL_VERSION,
      "mcp-method": "tools/call",
      "mcp-name": "greet",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name: "greet",
        arguments: { name },
        _meta: {
          "io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "concurrency-test", version: "1.0.0" },
        },
      },
    }),
  });
  if (response.status !== 200) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  const text = await response.text();
  // The reply may come as plain JSON or as one server-sent event ("data: {...}").
  const json = text.startsWith("{") ? text : text.split("\n").find((line) => line.startsWith("data:"))!.slice(5);
  const message = JSON.parse(json) as { id: number; result: { structuredContent: { greeting: string } } };
  expect(message.id).toBe(id);
  return message.result.structuredContent.greeting;
}

describe("stateless server", () => {
  it("keeps 20 concurrent greet calls apart", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Person-${i + 1}`);
    // Fire all 20 at once, so any shared state would show up as a mixed-up reply.
    const greetings = await Promise.all(names.map((name, i) => callGreet(name, i + 1)));
    // "Person-1!" with the "!" so it can't accidentally match "Person-10".
    greetings.forEach((greeting, i) => expect(greeting).toContain(`${names[i]}!`));
  });
});
