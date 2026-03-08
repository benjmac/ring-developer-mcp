/**
 * Ring webhook event schemas and documentation.
 * Based on official Ring Partner API webhook specification.
 */

export interface WebhookEventType {
  type: string;
  description: string;
  payloadExample: object;
  attributes: Record<string, { type: string; description: string; required: boolean }>;
}

export const WEBHOOK_EVENT_TYPES: WebhookEventType[] = [
  {
    type: 'motion_detected',
    description:
      'Triggered when a Ring camera detects motion in its field of view. Includes confidence score and optional bounding box.',
    attributes: {
      source: { type: 'string', description: 'Device ID that generated the event', required: true },
      source_type: {
        type: 'string',
        description: "Type of device (e.g., 'camera', 'doorbell')",
        required: true,
      },
      timestamp: {
        type: 'number | string',
        description: 'Unix timestamp or ISO 8601 string when motion was detected',
        required: true,
      },
      confidence: {
        type: 'number',
        description: 'Detection confidence score (0-1)',
        required: false,
      },
      bounding_box: {
        type: 'object',
        description: 'Bounding box of detected motion: { x, y, width, height }',
        required: false,
      },
      thumbnail_url: {
        type: 'string',
        description: 'URL to event thumbnail image',
        required: false,
      },
    },
    payloadExample: {
      meta: {
        version: '1.0',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_abc123def456',
      },
      data: {
        id: 'evt_motion_001',
        type: 'motion_detected',
        attributes: {
          source: 'device-uuid-123',
          source_type: 'camera',
          timestamp: 1705312200000,
          confidence: 0.95,
          bounding_box: { x: 120, y: 80, width: 200, height: 300 },
          thumbnail_url: 'https://api.amazonvision.com/v1/media/thumbnails/thumb_123.jpg',
        },
        relationships: {
          devices: {
            links: { self: '/v1/devices/device-uuid-123' },
          },
        },
      },
    },
  },
  {
    type: 'person_detected',
    description:
      'Triggered when a Ring camera detects a person. Similar to motion_detected but specifically identifies human presence.',
    attributes: {
      source: { type: 'string', description: 'Device ID that generated the event', required: true },
      source_type: { type: 'string', description: 'Type of device', required: true },
      timestamp: {
        type: 'number | string',
        description: 'When the person was detected',
        required: true,
      },
      confidence: {
        type: 'number',
        description: 'Person detection confidence score (0-1)',
        required: false,
      },
      bounding_box: {
        type: 'object',
        description: 'Bounding box around detected person',
        required: false,
      },
      thumbnail_url: { type: 'string', description: 'URL to event thumbnail', required: false },
    },
    payloadExample: {
      meta: {
        version: '1.0',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_person_789',
      },
      data: {
        id: 'evt_person_001',
        type: 'person_detected',
        attributes: {
          source: 'device-uuid-123',
          source_type: 'camera',
          timestamp: 1705312200000,
          confidence: 0.88,
          bounding_box: { x: 150, y: 50, width: 180, height: 350 },
        },
      },
    },
  },
  {
    type: 'device_added',
    description:
      "Triggered when a new Ring device is added to the user's account or becomes accessible to your application.",
    attributes: {
      source: { type: 'string', description: 'ID of the newly added device', required: true },
      source_type: { type: 'string', description: 'Type of device added', required: true },
      timestamp: {
        type: 'number | string',
        description: 'When the device was added',
        required: true,
      },
    },
    payloadExample: {
      meta: {
        version: '1.0',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_added_456',
      },
      data: {
        id: 'evt_added_001',
        type: 'device_added',
        attributes: {
          source: 'device-uuid-new',
          source_type: 'doorbell',
          timestamp: '2025-01-15T10:30:00Z',
        },
      },
    },
  },
  {
    type: 'device_removed',
    description:
      "Triggered when a Ring device is removed from the user's account or your application loses access.",
    attributes: {
      source: { type: 'string', description: 'ID of the removed device', required: true },
      source_type: { type: 'string', description: 'Type of device removed', required: true },
      timestamp: {
        type: 'number | string',
        description: 'When the device was removed',
        required: true,
      },
    },
    payloadExample: {
      meta: {
        version: '1.0',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_removed_789',
      },
      data: {
        id: 'evt_removed_001',
        type: 'device_removed',
        attributes: {
          source: 'device-uuid-old',
          source_type: 'camera',
          timestamp: '2025-01-15T10:30:00Z',
        },
      },
    },
  },
  {
    type: 'button_press',
    description: 'Triggered when a visitor physically presses a Ring doorbell button.',
    attributes: {
      source: {
        type: 'string',
        description: 'Device ID of the doorbell that was pressed',
        required: true,
      },
      source_type: {
        type: 'string',
        description: "Type of device (always 'devices')",
        required: true,
      },
      timestamp: {
        type: 'number',
        description: 'Epoch milliseconds when the button was pressed',
        required: true,
      },
    },
    payloadExample: {
      meta: {
        version: '1.1',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_button_001',
        account_id: 'acct-uuid-123',
      },
      data: {
        id: 'evt_button_001',
        type: 'button_press',
        attributes: {
          source: 'device-uuid-doorbell',
          source_type: 'devices',
          timestamp: 1705312200000,
        },
      },
    },
  },
  {
    type: 'device_online',
    description: 'Triggered when a Ring device comes online and is reachable on the network.',
    attributes: {
      source: {
        type: 'string',
        description: 'Device ID that came online',
        required: true,
      },
      source_type: {
        type: 'string',
        description: "Type of device (always 'devices')",
        required: true,
      },
      timestamp: {
        type: 'number',
        description: 'Epoch milliseconds when the device came online',
        required: true,
      },
    },
    payloadExample: {
      meta: {
        version: '1.1',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_online_001',
        account_id: 'acct-uuid-123',
      },
      data: {
        id: 'evt_online_001',
        type: 'device_online',
        attributes: {
          source: 'device-uuid-456',
          source_type: 'devices',
          timestamp: 1705312200000,
        },
      },
    },
  },
  {
    type: 'device_offline',
    description: 'Triggered when a Ring device goes offline and is no longer reachable.',
    attributes: {
      source: {
        type: 'string',
        description: 'Device ID that went offline',
        required: true,
      },
      source_type: {
        type: 'string',
        description: "Type of device (always 'devices')",
        required: true,
      },
      timestamp: {
        type: 'number',
        description: 'Epoch milliseconds when the device went offline',
        required: true,
      },
    },
    payloadExample: {
      meta: {
        version: '1.1',
        time: '2025-01-15T10:30:00Z',
        request_id: 'req_offline_001',
        account_id: 'acct-uuid-123',
      },
      data: {
        id: 'evt_offline_001',
        type: 'device_offline',
        attributes: {
          source: 'device-uuid-789',
          source_type: 'devices',
          timestamp: 1705312200000,
        },
      },
    },
  },
];

export const WEBHOOK_META_SCHEMA = {
  version: "API version string (e.g., '1.0')",
  time: 'ISO 8601 timestamp of when Ring sent the webhook',
  request_id: 'Unique ID for idempotency — deduplicate using this field',
  account_id: 'Ring account identifier (present in version 1.1+ payloads)',
};

export const WEBHOOK_SECURITY = {
  authentication:
    'Ring uses HMAC-SHA256 signature verification via the X-Signature header. No Bearer token authentication is used for webhooks.',
  hmac_verification:
    "Verify the X-Signature header value. Strip the 'sha256=' prefix, then compare against HMAC-SHA256 of the raw request body using your signing key. The signature is hex-encoded. Use constant-time comparison to prevent timing attacks.",
  requirements: [
    'Respond with HTTP 200 within 5 seconds',
    'Implement idempotency using the request_id field in meta',
    'Use HTTPS endpoint only',
    'Verify X-Signature header using HMAC-SHA256 with constant-time comparison',
  ],
};

export function getWebhookEventType(type: string): WebhookEventType | undefined {
  return WEBHOOK_EVENT_TYPES.find((e) => e.type === type);
}

export function formatWebhookSchema(eventType: WebhookEventType): string {
  let output = `## Webhook Event: ${eventType.type}\n\n`;
  output += `${eventType.description}\n\n`;
  output += `### Attributes\n`;
  for (const [name, attr] of Object.entries(eventType.attributes)) {
    output += `- \`${name}\` (${attr.type}, ${attr.required ? 'required' : 'optional'}): ${attr.description}\n`;
  }
  output += `\n### Example Payload\n\`\`\`json\n${JSON.stringify(eventType.payloadExample, null, 2)}\n\`\`\`\n\n`;
  return output;
}

export function formatWebhookSecurity(): string {
  let output = `## Webhook Security\n\n`;
  output += `**Authentication:** ${WEBHOOK_SECURITY.authentication}\n\n`;
  output += `**HMAC Verification:** ${WEBHOOK_SECURITY.hmac_verification}\n\n`;
  output += `### Requirements\n`;
  for (const req of WEBHOOK_SECURITY.requirements) {
    output += `- ${req}\n`;
  }
  return output;
}
