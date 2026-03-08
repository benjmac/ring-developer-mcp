/**
 * Tool: get_ring_certification_checklist
 *
 * Get the complete Ring App Store certification checklist.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { formatCertificationChecklist } from '../../knowledge/guides.js';

const inputSchema = {
  section: z
    .enum(['all', 'endpoints', 'oauth', 'security', 'metadata', 'functionality'])
    .default('all')
    .describe("Specific certification section, or 'all' for the complete checklist"),
};

const schema = z.object(inputSchema);

export const getCertificationChecklistTool: ToolDefinition = {
  name: 'get_ring_certification_checklist',
  title: 'Ring Certification Checklist',
  description:
    'Get the complete Ring App Store certification checklist. Covers endpoint ' +
    'configuration, OAuth setup, security requirements, app metadata, and ' +
    'functionality testing. Includes common rejection reasons and how to ' +
    'avoid them.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const result = formatCertificationChecklist(input.section);
      return { content: [{ type: 'text', text: result }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to get checklist: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
