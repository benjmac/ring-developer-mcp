/**
 * Ring Partner API endpoint definitions.
 * Based on official Ring Partner API documentation.
 * Base URL: https://api.amazonvision.com
 */

export interface ApiEndpoint {
  method: string;
  path: string;
  description: string;
  category: string;
  auth: string;
  parameters?: Record<string, ParameterDef>;
  queryParams?: Record<string, ParameterDef>;
  headers?: Record<string, string>;
  requestBody?: string;
  responseExample?: string;
  notes?: string[];
}

interface ParameterDef {
  type: string;
  required: boolean;
  description: string;
}

export const API_BASE_URL = 'https://api.amazonvision.com';
export const OAUTH_TOKEN_URL = 'https://oauth.ring.com/oauth/token';

export const API_ENDPOINTS: ApiEndpoint[] = [
  // === Authentication ===
  {
    method: 'POST',
    path: '/oauth/token',
    description:
      'Exchange refresh token for access token. Uses OAuth 2.0 refresh_token grant type.',
    category: 'Authentication',
    auth: 'Client credentials (client_id, client_secret)',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    requestBody: `grant_type=refresh_token&refresh_token=<REFRESH_TOKEN>&client_id=<CLIENT_ID>&client_secret=<CLIENT_SECRET>`,
    responseExample: JSON.stringify(
      {
        access_token: 'eyJ...',
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: 'new_refresh_token',
      },
      null,
      2
    ),
    notes: [
      'Token endpoint is at https://oauth.ring.com/oauth/token',
      'Access tokens expire — cache them and refresh before expiration',
      'Store refresh tokens securely; rotate on each use',
      'Never expose client_secret in client-side code',
    ],
  },

  // === Users ===
  {
    method: 'GET',
    path: '/v1/users/me',
    description:
      'Retrieve the Ring Account ID for the authenticated user. Used for nonce verification and event correlation.',
    category: 'Users',
    auth: 'Bearer token',
    responseExample: JSON.stringify(
      {
        data: {
          id: 'user-uuid',
          type: 'users',
          attributes: {
            account_id: 'ring-account-id',
          },
        },
      },
      null,
      2
    ),
  },

  // === Devices ===
  {
    method: 'GET',
    path: '/v1/devices',
    description: 'Discover all Ring devices the authenticated user has authorized access to.',
    category: 'Devices',
    auth: 'Bearer token',
    queryParams: {
      include: {
        type: 'string',
        required: false,
        description:
          'Comma-separated relationships to include: status, capabilities, location, configurations',
      },
    },
    responseExample: JSON.stringify(
      {
        data: [
          {
            id: 'device-uuid',
            type: 'devices',
            attributes: {
              name: 'Front Door Camera',
              device_type: 'camera',
            },
            relationships: {
              status: { data: { id: 'status-id', type: 'device-status' } },
              capabilities: {
                data: { id: 'cap-id', type: 'device-capabilities' },
              },
            },
          },
        ],
        included: [],
      },
      null,
      2
    ),
    notes: [
      'Uses JSON:API specification',
      "Use the 'include' parameter to fetch related resources in one request",
      'Cache device info to reduce API calls (100 req/sec rate limit)',
    ],
  },
  {
    method: 'GET',
    path: '/v1/devices/{device_id}',
    description: 'Get details for a specific Ring device.',
    category: 'Devices',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
    queryParams: {
      include: {
        type: 'string',
        required: false,
        description:
          'Comma-separated relationships: status, capabilities, location, configurations',
      },
    },
  },
  {
    method: 'GET',
    path: '/v1/devices/{device_id}/status',
    description:
      "Get the current online/offline status of a device. Returns the 'online' attribute.",
    category: 'Devices',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
    responseExample: JSON.stringify(
      {
        data: {
          id: 'status-id',
          type: 'device-status',
          attributes: {
            online: true,
          },
        },
      },
      null,
      2
    ),
  },
  {
    method: 'GET',
    path: '/v1/devices/{device_id}/capabilities',
    description:
      'Get device capabilities (video streaming, motion detection, night vision, HDR, etc.).',
    category: 'Devices',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
    responseExample: JSON.stringify(
      {
        data: {
          id: 'cap-id',
          type: 'device-capabilities',
          attributes: {
            video_streaming: true,
            motion_detection: true,
            night_vision: true,
            hdr: true,
          },
        },
      },
      null,
      2
    ),
  },
  {
    method: 'GET',
    path: '/v1/devices/{device_id}/location',
    description: 'Get the location information for a device.',
    category: 'Devices',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
  },
  {
    method: 'GET',
    path: '/v1/devices/{device_id}/configurations',
    description: 'Get configuration data for a device.',
    category: 'Devices',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
  },

  // === Video Streaming ===
  {
    method: 'POST',
    path: '/v1/devices/{device_id}/media/streaming/whep/sessions',
    description:
      'Initiate a live video stream using WebRTC/WHEP protocol. Send an SDP offer and receive an SDP answer.',
    category: 'Video Streaming',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
    headers: {
      'Content-Type': 'application/sdp',
      Authorization: 'Bearer <ACCESS_TOKEN>',
    },
    requestBody: 'v=0\\r\\no=- ... (SDP offer string)',
    responseExample:
      'v=0\\r\\no=- ... (SDP answer string)\n\nResponse headers include Location header with session URL for cleanup.',
    notes: [
      'Uses WHEP (WebRTC-HTTP Egress Protocol)',
      'Battery-powered devices: max 30-second streams',
      'Line-powered devices: max 60-second streams',
      'Request body is raw SDP text, not JSON',
      'Response Location header contains session URL for DELETE cleanup',
      'Configure ICE servers (STUN) for NAT traversal',
    ],
  },
  {
    method: 'DELETE',
    path: '/v1/devices/{device_id}/media/streaming/whep/sessions/{session_id}',
    description:
      'Close an active WHEP streaming session. Use the Location URL from the POST response.',
    category: 'Video Streaming',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
      session_id: {
        type: 'string',
        required: true,
        description: 'Session ID from Location header of stream creation',
      },
    },
    notes: [
      'Always clean up sessions to free device resources',
      'Use the full URL from the Location header returned by POST',
    ],
  },

  // === Account Linking ===
  {
    method: 'POST',
    path: '/v1/account-links',
    description:
      'Initiate account linking between a Ring user and your application after OAuth authorization.',
    category: 'Account Linking',
    auth: 'Bearer token',
    notes: [
      'Part of the one-way account linking flow',
      'Called after receiving OAuth authorization code',
      'Must be followed by a PATCH to confirm the link',
    ],
  },
  {
    method: 'PATCH',
    path: '/v1/account-links/{link_id}',
    description: 'Confirm an account link after initial creation.',
    category: 'Account Linking',
    auth: 'Bearer token',
    parameters: {
      link_id: {
        type: 'string',
        required: true,
        description: 'The account link ID from the POST response',
      },
    },
    notes: [
      'Completes the account linking process',
      "After this, the user's devices become accessible via the API",
    ],
  },

  // === Media Clips ===
  {
    method: 'POST',
    path: '/v1/devices/{device_id}/media/video/download',
    description:
      'Download recorded video footage from a Ring device. Retrieves existing recordings only — does not trigger new recordings.',
    category: 'Media Clips',
    auth: 'Bearer token',
    parameters: {
      device_id: {
        type: 'string',
        required: true,
        description: 'The unique device identifier',
      },
    },
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer <ACCESS_TOKEN>',
    },
    requestBody: JSON.stringify(
      {
        timestamp: 1771027372393,
        duration: 30000,
        video_options: {
          codec: 'avc',
          frame_rate: 25,
          resolution: { width: 1920, height: 1080 },
        },
        audio_options: {
          audio_enabled: true,
        },
      },
      null,
      2
    ),
    notes: [
      'timestamp (required): Start time in epoch milliseconds, must be ≤ current time',
      'duration (required): Video length in milliseconds, max 900,000 (15 minutes)',
      "video_options.codec: 'avc' or 'hevc'",
      'video_options.frame_rate: Max 25 FPS',
      'video_options.resolution: Max 1920x1080',
      'Returns video/mp4 with Content-Type header',
      'HTTP 200 for full content, 206 for partial footage',
      'HTTP 416 when no recording exists for the given timestamp',
      'Retrieves existing recorded footage only — does not trigger recording',
    ],
  },
];

export function getEndpointsByCategory(category: string): ApiEndpoint[] {
  return API_ENDPOINTS.filter((e) => e.category.toLowerCase() === category.toLowerCase());
}

export function searchEndpoints(query: string): ApiEndpoint[] {
  const q = query.toLowerCase();
  return API_ENDPOINTS.filter(
    (e) =>
      e.path.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.method.toLowerCase().includes(q)
  );
}

export function formatEndpoint(endpoint: ApiEndpoint): string {
  let output = `## ${endpoint.method} ${endpoint.path}\n\n`;
  output += `**Category:** ${endpoint.category}\n`;
  output += `**Auth:** ${endpoint.auth}\n`;
  output += `**Description:** ${endpoint.description}\n\n`;

  if (endpoint.parameters) {
    output += `### Path Parameters\n`;
    for (const [name, param] of Object.entries(endpoint.parameters)) {
      output += `- \`${name}\` (${param.type}, ${param.required ? 'required' : 'optional'}): ${param.description}\n`;
    }
    output += '\n';
  }

  if (endpoint.queryParams) {
    output += `### Query Parameters\n`;
    for (const [name, param] of Object.entries(endpoint.queryParams)) {
      output += `- \`${name}\` (${param.type}, ${param.required ? 'required' : 'optional'}): ${param.description}\n`;
    }
    output += '\n';
  }

  if (endpoint.headers) {
    output += `### Headers\n`;
    for (const [key, val] of Object.entries(endpoint.headers)) {
      output += `- \`${key}: ${val}\`\n`;
    }
    output += '\n';
  }

  if (endpoint.requestBody) {
    output += `### Request Body\n\`\`\`\n${endpoint.requestBody}\n\`\`\`\n\n`;
  }

  if (endpoint.responseExample) {
    output += `### Response Example\n\`\`\`json\n${endpoint.responseExample}\n\`\`\`\n\n`;
  }

  if (endpoint.notes?.length) {
    output += `### Notes\n`;
    for (const note of endpoint.notes) {
      output += `- ${note}\n`;
    }
    output += '\n';
  }

  return output;
}

export function getAllCategories(): string[] {
  return [...new Set(API_ENDPOINTS.map((e) => e.category))];
}
