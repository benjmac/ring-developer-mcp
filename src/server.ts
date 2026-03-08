/**
 * Ring Developer MCP Server
 *
 * Registers all tools and handles MCP protocol communication.
 * Each tool is defined in its own file under src/tools/<category>/.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ToolDefinition } from './tools/types.js';

// Documentation tools
import { searchDocsTool } from './tools/docs/search-docs.js';
import { refreshDocsTool } from './tools/docs/refresh-docs.js';

// API reference tools
import { getApiReferenceTool } from './tools/api/get-api-reference.js';
import { getWebhookSchemaTool } from './tools/api/get-webhook-schema.js';
import { getOAuthReferenceTool } from './tools/api/get-oauth-reference.js';

// Code generation tools
import { scaffoldProjectTool } from './tools/codegen/scaffold-project.js';
import { generateOAuthTool } from './tools/codegen/generate-oauth.js';
import { generateWebhookHandlerTool } from './tools/codegen/generate-webhook-handler.js';
import { generateDeviceClientTool } from './tools/codegen/generate-device-client.js';
import { generateStreamingClientTool } from './tools/codegen/generate-streaming-client.js';
import { generateVideoProcessorTool } from './tools/codegen/generate-video-processor.js';
import { generateEnvTemplateTool } from './tools/codegen/generate-env-template.js';

// Workflow tools
import { validateConfigTool } from './tools/workflow/validate-config.js';
import { getCertificationChecklistTool } from './tools/workflow/get-certification-checklist.js';
import { getTestingGuideTool } from './tools/workflow/get-testing-guide.js';
import { getPublishingGuideTool } from './tools/workflow/get-publishing-guide.js';

/**
 * All registered tools. Each tool is a self-contained module with its own
 * schema, handler, and metadata.
 */
const tools: ToolDefinition[] = [
  // Documentation
  searchDocsTool,
  refreshDocsTool,

  // API Reference
  getApiReferenceTool,
  getWebhookSchemaTool,
  getOAuthReferenceTool,

  // Code Generation
  scaffoldProjectTool,
  generateOAuthTool,
  generateWebhookHandlerTool,
  generateDeviceClientTool,
  generateStreamingClientTool,
  generateVideoProcessorTool,
  generateEnvTemplateTool,

  // Workflow
  validateConfigTool,
  getCertificationChecklistTool,
  getTestingGuideTool,
  getPublishingGuideTool,
];

export function createServer(): McpServer {
  const server = new McpServer({
    name: 'ring-developer-mcp',
    version: '1.0.0',
  });

  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
      },
      tool.handler
    );
  }

  return server;
}
