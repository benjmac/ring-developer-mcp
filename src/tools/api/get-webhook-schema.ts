/**
 * Tool: get_ring_webhook_schema
 *
 * Get webhook event payload schemas with examples and security documentation.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import {
  WEBHOOK_EVENT_TYPES,
  WEBHOOK_META_SCHEMA,
  formatWebhookSchema,
  formatWebhookSecurity,
  getWebhookEventType,
} from '../../knowledge/webhook-schemas.js';

const inputSchema = {
  event_type: z
    .string()
    .optional()
    .describe(
      'Specific event type: motion_detected, person_detected, button_press, device_added, device_removed, device_online, device_offline. Leave empty for all.'
    ),
  include_security: z
    .boolean()
    .default(true)
    .describe('Include webhook security/HMAC verification documentation'),
};

const schema = z.object(inputSchema);

export const getWebhookSchemaTool: ToolDefinition = {
  name: 'get_ring_webhook_schema',
  title: 'Ring Webhook Schemas',
  description:
    'Get Ring webhook event payload schemas with examples. Covers all 7 event types: ' +
    'motion_detected, person_detected, button_press, device_added, device_removed, ' +
    'device_online, device_offline. Includes HMAC-SHA256 verification documentation, ' +
    'payload structure in JSON:API format, and the meta schema for request deduplication. ' +
    'Use generate_ring_webhook_handler for ready-to-use handler code.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const sections: string[] = [];

      if (input.event_type) {
        const eventType = getWebhookEventType(input.event_type);
        if (!eventType) {
          return {
            content: [
              {
                type: 'text',
                text: `Unknown event type: "${input.event_type}". Available types: ${WEBHOOK_EVENT_TYPES.map((e) => e.type).join(', ')}`,
              },
            ],
            isError: true,
          };
        }
        sections.push(formatWebhookSchema(eventType));
      } else {
        sections.push('# Ring Webhook Event Schemas\n');
        sections.push(
          `Available event types: ${WEBHOOK_EVENT_TYPES.map((e) => `\`${e.type}\``).join(', ')}\n`
        );
        for (const eventType of WEBHOOK_EVENT_TYPES) {
          sections.push(formatWebhookSchema(eventType));
        }
      }

      if (input.include_security) {
        sections.push(formatWebhookSecurity());
      }

      sections.push('## Webhook Meta Schema\n');
      sections.push('Every webhook includes a `meta` object:\n');
      for (const [key, desc] of Object.entries(WEBHOOK_META_SCHEMA)) {
        sections.push(`- \`${key}\`: ${desc}`);
      }

      return { content: [{ type: 'text', text: sections.join('\n') }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to get webhook schema: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
