/**
 * Tool: get_ring_api_reference
 *
 * Browse Ring Partner API endpoints by category or search by keyword.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import {
  API_ENDPOINTS,
  API_BASE_URL,
  OAUTH_TOKEN_URL,
  getEndpointsByCategory,
  searchEndpoints,
  formatEndpoint,
  getAllCategories,
} from '../../knowledge/api-endpoints.js';

const inputSchema = {
  category: z
    .string()
    .optional()
    .describe(
      'Filter by category: Authentication, Users, Devices, Video Streaming, Account Linking, Media Clips. Leave empty for all.'
    ),
  endpoint: z
    .string()
    .optional()
    .describe(
      "Search for a specific endpoint by path or keyword (e.g., '/v1/devices', 'stream', 'whep')"
    ),
};

const schema = z.object(inputSchema);

export const getApiReferenceTool: ToolDefinition = {
  name: 'get_ring_api_reference',
  title: 'Ring API Reference',
  description:
    'Get Ring Partner API endpoint documentation. Browse by category ' +
    '(Authentication, Devices, Video Streaming, etc.) or search for specific ' +
    'endpoints. Returns detailed endpoint information including method, path, ' +
    'headers, request/response examples, and error codes. ' +
    'Use the code generation tools (generate_ring_*) for ready-to-use client code.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      let endpoints = API_ENDPOINTS;

      if (input.endpoint) {
        endpoints = searchEndpoints(input.endpoint);
      } else if (input.category) {
        endpoints = getEndpointsByCategory(input.category);
      }

      if (endpoints.length === 0) {
        const categories = getAllCategories();
        return {
          content: [
            {
              type: 'text',
              text: `No endpoints found. Available categories: ${categories.join(', ')}.\nTry searching with a keyword like 'devices', 'stream', 'token', or 'webhook'.`,
            },
          ],
        };
      }

      let output = `# Ring Partner API Reference\n\n`;
      output += `**Base URL:** ${API_BASE_URL}\n`;
      output += `**OAuth Token URL:** ${OAUTH_TOKEN_URL}\n`;
      output += `**Rate Limit:** 100 requests/second\n`;
      output += `**Spec:** JSON:API\n\n`;
      output += `Showing ${endpoints.length} endpoint(s):\n\n`;
      output += endpoints.map(formatEndpoint).join('\n---\n\n');

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to get API reference: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
