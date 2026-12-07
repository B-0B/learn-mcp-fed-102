https://learn-mcp-step-01.mcp-bootcamp-b0b.workers.dev/mcp

# Step 01: Hello World MCP server

A minimal remote MCP server on Cloudflare Workers (Worker `learn-mcp-step-01`), served at `/mcp` with Cloudflare's stateless `createMcpHandler` and MCP SDK v2. No auth yet.

## Tools

- `greet`: takes a required `name` (1 to 100 characters) and returns a greeting.
- `get_time`: takes an optional IANA `timezone` (for example `Asia/Karachi`) and returns the current time. Empty or missing means UTC. An unknown zone returns a clear, recoverable error.

## Run, test and deploy

Run these inside `step-01-hello-world/`:

- `npm install`: install the pinned packages.
- `npm run typecheck`: generate `worker-configuration.d.ts` with `wrangler types`, then type-check with `tsc`.
- `npm test`: run the Vitest test in the Workers runtime (20 concurrent `greet` calls must each get their own name back).
- `npm run dev`: run locally at `http://localhost:8787/mcp`, then test with `npx @modelcontextprotocol/inspector` (Streamable HTTP).
- `npm run deploy`: deploy to Cloudflare.

Windows tip: if `npm test` fails with "Cannot find native binding", stop `npm run dev` first, then delete `node_modules` and `package-lock.json` and run `npm install` again (a known npm bug with optional packages).

## Clients tested

- Claude: works. `claude.png` shows Claude calling `greet` and `get_time` through the "Stockroom step 1" connector.
- ChatGPT: not tested. Custom MCP servers in ChatGPT need a paid plan, which I don't have, so there is no `chatgpt.png`.

## What would break with one McpServer at module level (README instruction 5)

Now all requests will share a server and will cause responses to contain data from other requests. They share it because now a Worker, which handles many requests, is not creating a server for every request, but only one server at the beginning, and has to reuse it. In my own experiment with the concurrency test, the request of Person-1 was replied to with Person-20's name. Now, tied to many connections instead of one, the mcp server can also end up replying to the wrong request entirely.

## Practice questions

Practice: 1 B, 2 D, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C (10/10)

## Reflection

- **What I learned:** How to build mcp servers, inspect and deploy them on Cloudflare Workers, the relationship of the server with requests, and the importance of good descriptions in helping a model select a tool.
- **What was hard and how I got past it:** Working with the Inspector after opening it and understanding what was going on. I got past it by researching it on the internet.
- **What I will learn next on my own:** Create another tool and test it in Claude and ChatGPT. I will learn it using the MCP Tools spec page and the book's lesson 17.2.
