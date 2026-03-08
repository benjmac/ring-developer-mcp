/**
 * Shared types for tool definitions.
 *
 * Each tool file exports a ToolDefinition that server.ts uses
 * to register tools via McpServer.registerTool().
 */

import type { z } from 'zod';

export interface ToolDefinition<TSchema extends z.ZodRawShape = z.ZodRawShape> {
  name: string;
  title: string;
  description: string;
  inputSchema: TSchema;
  annotations?: {
    readOnlyHint?: boolean;
    idempotentHint?: boolean;
    destructiveHint?: boolean;
  };
  handler: (args: Record<string, unknown>) => Promise<ToolResult>;
}

export interface ToolResult {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}
