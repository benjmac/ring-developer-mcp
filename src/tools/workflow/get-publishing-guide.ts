/**
 * Tool: get_ring_publishing_guide
 *
 * Get the Ring app publishing guide for rollout and monetization.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { formatPublishingGuide } from '../../knowledge/guides.js';

const inputSchema = {};

const schema = z.object(inputSchema);

export const getPublishingGuideTool: ToolDefinition = {
  name: 'get_ring_publishing_guide',
  title: 'Ring Publishing Guide',
  description:
    'Get the Ring app publishing guide. Covers rollout strategies (beta, ' +
    'controlled, full release), monetization model (free to publish, 10% ' +
    'revenue share), version management, rollback procedures, and app ' +
    'lifecycle from submission to production.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      schema.parse(args);
      const result = formatPublishingGuide();
      return { content: [{ type: 'text', text: result }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to get publishing guide: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
