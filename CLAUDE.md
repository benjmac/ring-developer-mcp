# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run

```bash
npm run build          # TypeScript compilation (tsc)
npm run dev            # Watch mode
npm run typecheck      # Type check without emit
npm run clean          # Remove dist/
npm run docker:build   # Multi-stage Docker build
npm run docker:run     # Run Docker container
npm start              # node dist/index.js (stdio transport)
npm run format         # Prettier format all files
npm run format:check   # Check formatting without writing
```

Prettier is configured (`.prettierrc`) and enforced via a husky pre-commit hook that runs lint-staged on `*.{ts,js,json,md}` files. No test framework is configured.

## Architecture

This is an MCP (Model Context Protocol) server for Amazon Ring developer integration. It communicates over stdio and provides 16 tools across 4 categories.

**Entry flow:** `index.ts` creates a stdio transport → `server.ts` imports all tool modules and registers them via `McpServer.registerTool()` in a loop.

**Two layers:**

- `src/tools/` — Tool definitions (one file per tool, organized in subfolders: `docs/`, `api/`, `codegen/`, `workflow/`)
- `src/knowledge/` — Data layer with typed endpoint definitions, webhook schemas, OAuth config, guides, and code generation templates

Tools never contain domain data directly. They import formatter/generator functions from `src/knowledge/` and wrap the output in a `ToolResult`.

## Tool File Pattern

Every tool file exports a `ToolDefinition` (defined in `src/tools/types.ts`):

```typescript
export const myTool: ToolDefinition = {
  name: 'tool_name',
  title: 'Human-Readable Title',
  description: 'Detailed description for LLM tool selection',
  inputSchema: {
    /* Zod raw shape */
  },
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    const input = schema.parse(args);
    // ... call knowledge layer ...
    return { content: [{ type: 'text', text: result }] };
  },
};
```

Key conventions:

- `inputSchema` uses Zod raw shapes (the framework converts to JSON Schema)
- Errors return `{ content: [...], isError: true }` — never throw from handlers
- Use `annotations` (`readOnlyHint`, `idempotentHint`, `destructiveHint`) per MCP best practices
- New tools must be imported and added to the `tools[]` array in `server.ts`

## Code Generation Philosophy

All generated code must be **self-contained and plug-and-play**. Each module includes its own inline OAuth token management and everything needed to run. No imports to files that don't exist in the developer's project (no `import from "./lib/auth"` etc.). This differentiates from Ring's official MCP which only searches docs.

## Key Constants

- Ring API base: `https://api.amazonvision.com`
- OAuth token URL: `https://oauth.ring.com/oauth/token`
- Ring's official MCP: `https://knowledge.appstore-mcp.ring.amazon.dev/mcp`
- Webhook signature header: `X-Signature` with `sha256=` prefix (HMAC-SHA256, hex encoded)
- Rate limit: 100 req/sec
- Streaming: WHEP protocol, battery devices 30s max, line-powered 60s max

## Ring Documentation Reference

The full list of Ring API doc links is in `README.md` under "Ring Developer Resources". Key doc pages for updating knowledge files:

- API docs root: `https://developer.amazon.com/docs/ring/api-documentation.html`
- Auth: `authentication.html`, `account-linking.html`, `refresh-tokens.html`, `access-tokens.html`
- Devices: `device-discovery.html`, `capabilities.html`, `status.html`, `locations.html`, `configurations.html`
- Webhooks: `notifications.html`, `motion-detection.html`, `button-press.html`, `device-addition.html`, `device-removal.html`, `device-online.html`, `device-offline.html`
- Other: `users.html`, `app-integrations.html`, `live-video.html`, `media-clips.html`, `error-handling.html`, `api-reference.html`

All under `https://developer.amazon.com/docs/ring/`.

## Dependencies

Only two runtime dependencies: `@modelcontextprotocol/sdk` and `zod`. Keep it minimal.
