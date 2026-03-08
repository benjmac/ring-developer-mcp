/**
 * Tool: get_ring_oauth_reference
 *
 * Get Ring OAuth 2.0 account linking documentation.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import {
  OAUTH_CONFIG,
  REQUIRED_ENDPOINTS,
  formatOAuthFlowGuide,
  ENV_TEMPLATE,
} from '../../knowledge/oauth-config.js';

const inputSchema = {
  section: z
    .enum(['flow', 'endpoints', 'config', 'env', 'all'])
    .default('all')
    .describe(
      "Which OAuth section: 'flow' for step-by-step, 'endpoints' for required URLs, " +
        "'config' for settings, 'env' for environment template, 'all' for everything"
    ),
};

const schema = z.object(inputSchema);

export const getOAuthReferenceTool: ToolDefinition = {
  name: 'get_ring_oauth_reference',
  title: 'Ring OAuth Reference',
  description:
    'Get Ring OAuth 2.0 account linking documentation. Covers the complete ' +
    'authorization flow step-by-step, required endpoint URLs your app must ' +
    'implement, OAuth configuration settings, and environment variable templates. ' +
    'Use generate_ring_oauth for ready-to-use token management code.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const sections: string[] = [];

      if (input.section === 'all' || input.section === 'flow') {
        sections.push(formatOAuthFlowGuide());
      }

      if (input.section === 'all' || input.section === 'config') {
        sections.push('## OAuth Configuration\n');
        sections.push(`- **Token Endpoint:** ${OAUTH_CONFIG.token_endpoint}`);
        sections.push(`- **API Base:** ${OAUTH_CONFIG.api_base}`);
        sections.push(`- **Grant Type:** ${OAUTH_CONFIG.grant_type}`);
        sections.push(`- **Scopes:** ${OAUTH_CONFIG.scopes.join(', ')}`);
        sections.push(`- **Auth Type:** ${OAUTH_CONFIG.auth_type}\n`);
      }

      if (input.section === 'all' || input.section === 'endpoints') {
        sections.push('## Required Endpoints\n');
        for (const [key, ep] of Object.entries(REQUIRED_ENDPOINTS)) {
          sections.push(`### ${key}`);
          sections.push(`- **Description:** ${ep.description}`);
          sections.push(`- **Protocol:** ${ep.protocol}`);
          sections.push(`- **Method:** ${ep.method}\n`);
        }
      }

      if (input.section === 'all' || input.section === 'env') {
        sections.push('## Environment Variables Template\n');
        sections.push('```env');
        sections.push(ENV_TEMPLATE);
        sections.push('```');
      }

      return { content: [{ type: 'text', text: sections.join('\n') }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to get OAuth reference: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
