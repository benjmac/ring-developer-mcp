#!/usr/bin/env node

/**
 * Ring Developer MCP Server
 *
 * An MCP server that provides AI-powered tools for building
 * Amazon Ring integrations. Covers OAuth, webhooks, device management,
 * video streaming, code generation, and certification workflows.
 *
 * Usage:
 *   npx ring-developer-mcp          # stdio transport (default)
 *   npx ring-developer-mcp --sse    # SSE transport for web clients
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';

async function main() {
  const server = createServer();
  const transport = new StdioServerTransport();

  await server.connect(transport);

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    await server.close();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await server.close();
    process.exit(0);
  });
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
