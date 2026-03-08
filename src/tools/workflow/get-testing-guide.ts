/**
 * Tool: get_ring_testing_guide
 *
 * Get the Ring app testing guide for staging environment setup.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { formatTestingGuide } from '../../knowledge/guides.js';

const inputSchema = {};

const schema = z.object(inputSchema);

export const getTestingGuideTool: ToolDefinition = {
  name: 'get_ring_testing_guide',
  title: 'Ring Testing Guide',
  description:
    'Get the Ring app testing guide. Covers staging environment setup, test ' +
    'user management (maximum 10 test users), testing workflow from sandbox ' +
    'to production, and validation areas including OAuth flow, webhook ' +
    'delivery, device API integration, and video streaming.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      schema.parse(args);
      const result = formatTestingGuide();
      return { content: [{ type: 'text', text: result }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to get testing guide: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
