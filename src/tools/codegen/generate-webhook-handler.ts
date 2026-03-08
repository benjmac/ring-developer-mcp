/**
 * Tool: generate_ring_webhook_handler
 *
 * Generate a webhook handler with HMAC-SHA256 verification and idempotency.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { generateWebhookHandler } from '../../knowledge/templates.js';

const inputSchema = {
  framework: z
    .enum(['nextjs', 'express', 'standalone'])
    .default('nextjs')
    .describe(
      "Target framework: 'nextjs' for App Router, 'express' for Express.js, 'standalone' for plain Node.js"
    ),
};

const schema = z.object(inputSchema);

export const generateWebhookHandlerTool: ToolDefinition = {
  name: 'generate_ring_webhook_handler',
  title: 'Generate Ring Webhook Handler',
  description:
    'Generate a webhook handler with HMAC-SHA256 signature verification (X-Signature header), ' +
    'idempotency via request_id deduplication, and JSON:API payload normalization. ' +
    'Handles all Ring webhook event types: motion_detected, person_detected, button_press, ' +
    'device_added, device_removed, device_online, device_offline. ' +
    'Supports Next.js App Router, Express.js, and standalone Node.js HTTP server.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const code = generateWebhookHandler({ framework: input.framework });
      const filePath =
        input.framework === 'nextjs'
          ? 'app/api/webhook/route.ts'
          : input.framework === 'express'
            ? 'src/routes/webhook.ts'
            : 'src/webhook-server.ts';

      const text = `# Ring Webhook Handler

This is a **self-contained** handler. Drop it into your project at \`${filePath}\` and set your environment variables — no other files required.

## Required Environment Variables
\`\`\`
RING_HMAC_KEY=your_hmac_signing_key
\`\`\`

## Code

\`\`\`typescript
${code}
\`\`\`

## Features
- HMAC-SHA256 signature verification
- Idempotency via \`request_id\` deduplication
- JSON:API payload normalization
- Handles: motion_detected, person_detected, button_press, device_added, device_removed, device_online, device_offline

## Environment Variables
\`\`\`
RING_HMAC_KEY=your_hmac_signing_key
\`\`\`

## Testing
\`\`\`bash
curl -X POST http://localhost:3000/api/webhook \\
  -H "Content-Type: application/json" \\
  -d '{
    "meta": {"version": "1.0", "time": "2025-01-15T10:30:00Z", "request_id": "test-001"},
    "data": {
      "id": "evt_test",
      "type": "motion_detected",
      "attributes": {"source": "device-123", "source_type": "camera", "timestamp": 1705312200000}
    }
  }'
\`\`\`
`;

      return { content: [{ type: 'text', text }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to generate webhook handler: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
