/**
 * Tool: scaffold_ring_project
 *
 * Generate a complete project structure for a Ring integration.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { generateProjectScaffold } from '../../knowledge/templates.js';

const inputSchema = {
  framework: z
    .enum(['nextjs', 'express'])
    .default('nextjs')
    .describe("Framework to scaffold: 'nextjs' for Next.js App Router, 'express' for Express.js"),
  project_name: z.string().default('ring-integration').describe('Name for the new project'),
};

const schema = z.object(inputSchema);

export const scaffoldProjectTool: ToolDefinition = {
  name: 'scaffold_ring_project',
  title: 'Scaffold Ring Project',
  description:
    'Generate a complete project structure for a Ring integration. Includes ' +
    'directory layout, package.json, TypeScript configuration, setup ' +
    'instructions, and architecture overview for Next.js or Express frameworks.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const result = generateProjectScaffold({
        framework: input.framework,
        projectName: input.project_name,
      });
      return { content: [{ type: 'text', text: result }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to scaffold project: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
