import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// The factory: builds a brand-new MCP server for ONE request, then it is thrown away.
// Nothing here is shared between requests, so one caller can never see another's data.
function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      title: "Greet someone",
      // The description is a prompt for the model: it decides when this tool is picked.
      description:
        "Say hello to a person by name on behalf of Stockroom. Use this when the user asks you to greet, welcome or say hi to someone.",
      // Zod schema: the SDK turns it into JSON Schema for the client and rejects bad input before our code runs.
      inputSchema: z.object({
        name: z.string().trim().min(1).max(100).describe('The name of the person to greet, for example "Ali".'),
      }),
      outputSchema: z.object({ greeting: z.string() }),
      // Hints for the client: this tool only reads, and touches nothing outside this server.
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom's MCP server.`;
      // Short text for the model to read, plus structured data a program can use.
      return { content: [{ type: "text", text: greeting }], structuredContent: { greeting } };
    },
  );

  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Get the current date and time from the Stockroom server, in UTC or in a given time zone. Use this tool whenever the user asks what time or date it is anywhere in the world, instead of guessing or using another clock.",
      inputSchema: z.object({
        timezone: z
          .string()
          .max(64)
          .optional()
          .describe('An IANA time zone name such as "Asia/Karachi" or "Europe/London". Leave it out for UTC.'),
      }),
      outputSchema: z.object({ timezone: z.string(), time: z.string(), iso: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      const zone = timezone?.trim() || "UTC"; // "" or spaces count as missing, so they fall back to UTC
      const now = new Date();
      let time: string;
      try {
        time = new Intl.DateTimeFormat("en-GB", { timeZone: zone, dateStyle: "full", timeStyle: "long" }).format(now);
      } catch {
        // A clear, recoverable error: the model can read it and try again with a valid zone.
        return {
          isError: true,
          content: [{ type: "text", text: `"${zone}" is not a valid IANA time zone. Try one like "Asia/Karachi" or "America/New_York".` }],
        };
      }
      const result = { timezone: zone, time, iso: now.toISOString() };
      return { content: [{ type: "text", text: `It is ${time} in ${zone}.` }], structuredContent: result };
    },
  );

  return server;
}

// Created ONCE, when the Worker starts. It holds no request data, only the recipe
// (the factory above), and calls that recipe on every request to /mcp.
const mcpHandler = createMcpHandler(createServer);

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") return mcpHandler(request, env, ctx);
    return new Response("Stockroom MCP server (step 01). The MCP endpoint is /mcp.", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
