/**
 * Tool: generate_ring_device_client
 *
 * Generate a Ring device API client for device discovery, status, and capabilities.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { generateDeviceClient } from '../../knowledge/templates.js';

const inputSchema = {
  include_examples: z
    .boolean()
    .default(true)
    .describe('Include usage examples alongside the client code'),
};

const schema = z.object(inputSchema);

export const generateDeviceClientTool: ToolDefinition = {
  name: 'generate_ring_device_client',
  title: 'Generate Ring Device Client',
  description:
    'Generate a Ring device API client with methods for device discovery, ' +
    'status monitoring, and capability inspection. Uses the JSON:API include ' +
    'parameter for efficient requests. Covers GET /v1/devices, ' +
    'GET /v1/devices/{id}/status, and GET /v1/devices/{id}/capabilities endpoints.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const code = generateDeviceClient();
      let output = `# Ring Device API Client

This is a **self-contained** module. Drop it into your project and set your environment variables — no other files required.

## Required Environment Variables
\`\`\`
RING_CLIENT_ID=your_client_id
RING_CLIENT_SECRET=your_client_secret
RING_REFRESH_TOKEN=your_refresh_token
\`\`\`

## Code

\`\`\`typescript
${code}
\`\`\`
`;

      if (input.include_examples) {
        output += `
## Usage

Once you've saved the code above, call the exported functions directly:

\`\`\`typescript
// List all devices
const devices = await getDevices();
for (const device of devices) {
  console.log(\`\${device.name} (\${device.deviceType}): \${device.online ? "online" : "offline"}\`);
  console.log("  Capabilities:", device.capabilities);
}

// Check a specific device's status
const status = await getDeviceStatus("device-uuid-123");
console.log("Online:", status.online);

// Check a device's capabilities
const caps = await getDeviceCapabilities("device-uuid-123");
console.log("Capabilities:", caps);
\`\`\`
`;
      }

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to generate device client: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
