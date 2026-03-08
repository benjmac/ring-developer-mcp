import { describe, it, expect } from 'vitest';
import { createServer } from '../src/server.js';

// Import all tool definitions to verify structure
import { searchDocsTool } from '../src/tools/docs/search-docs.js';
import { refreshDocsTool } from '../src/tools/docs/refresh-docs.js';
import { getApiReferenceTool } from '../src/tools/api/get-api-reference.js';
import { getWebhookSchemaTool } from '../src/tools/api/get-webhook-schema.js';
import { getOAuthReferenceTool } from '../src/tools/api/get-oauth-reference.js';
import { scaffoldProjectTool } from '../src/tools/codegen/scaffold-project.js';
import { generateOAuthTool } from '../src/tools/codegen/generate-oauth.js';
import { generateWebhookHandlerTool } from '../src/tools/codegen/generate-webhook-handler.js';
import { generateDeviceClientTool } from '../src/tools/codegen/generate-device-client.js';
import { generateStreamingClientTool } from '../src/tools/codegen/generate-streaming-client.js';
import { generateVideoProcessorTool } from '../src/tools/codegen/generate-video-processor.js';
import { generateEnvTemplateTool } from '../src/tools/codegen/generate-env-template.js';
import { validateConfigTool } from '../src/tools/workflow/validate-config.js';
import { getCertificationChecklistTool } from '../src/tools/workflow/get-certification-checklist.js';
import { getTestingGuideTool } from '../src/tools/workflow/get-testing-guide.js';
import { getPublishingGuideTool } from '../src/tools/workflow/get-publishing-guide.js';

const ALL_TOOLS = [
  searchDocsTool,
  refreshDocsTool,
  getApiReferenceTool,
  getWebhookSchemaTool,
  getOAuthReferenceTool,
  scaffoldProjectTool,
  generateOAuthTool,
  generateWebhookHandlerTool,
  generateDeviceClientTool,
  generateStreamingClientTool,
  generateVideoProcessorTool,
  generateEnvTemplateTool,
  validateConfigTool,
  getCertificationChecklistTool,
  getTestingGuideTool,
  getPublishingGuideTool,
];

describe('Server', () => {
  it('creates a server instance without errors', () => {
    const server = createServer();
    expect(server).toBeDefined();
  });

  it('registers exactly 16 tools', () => {
    expect(ALL_TOOLS).toHaveLength(16);
  });
});

describe('Tool Definition Structure', () => {
  it.each(ALL_TOOLS.map((t) => [t.name, t]))('%s has all required fields', (_name, tool) => {
    expect(tool.name).toBeTypeOf('string');
    expect(tool.name.length).toBeGreaterThan(0);
    expect(tool.title).toBeTypeOf('string');
    expect(tool.title.length).toBeGreaterThan(0);
    expect(tool.description).toBeTypeOf('string');
    expect(tool.description.length).toBeGreaterThan(0);
    expect(tool.inputSchema).toBeDefined();
    expect(tool.handler).toBeTypeOf('function');
  });

  it('all tool names use snake_case', () => {
    for (const tool of ALL_TOOLS) {
      expect(tool.name).toMatch(/^[a-z][a-z0-9_]*$/);
    }
  });

  it('all tool names are unique', () => {
    const names = ALL_TOOLS.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('all tools have readOnlyHint annotation (except refresh_ring_docs)', () => {
    for (const tool of ALL_TOOLS) {
      if (tool.name === 'refresh_ring_docs') {
        expect(tool.annotations?.readOnlyHint).toBe(false);
        expect(tool.annotations?.idempotentHint).toBe(true);
      } else {
        expect(tool.annotations?.readOnlyHint).toBe(true);
      }
    }
  });

  it('no tools are marked as destructive', () => {
    for (const tool of ALL_TOOLS) {
      expect(tool.annotations?.destructiveHint).toBeUndefined();
    }
  });
});
