/**
 * Tool: generate_ring_streaming_client
 *
 * Generate a WebRTC/WHEP streaming client for live Ring camera video.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { generateStreamingClient } from '../../knowledge/templates.js';

const inputSchema = {
  include_browser_example: z
    .boolean()
    .default(true)
    .describe('Include browser-side WebRTC connection example'),
};

const schema = z.object(inputSchema);

export const generateStreamingClientTool: ToolDefinition = {
  name: 'generate_ring_streaming_client',
  title: 'Generate Ring Streaming Client',
  description:
    'Generate a WebRTC/WHEP streaming client for live Ring camera video. ' +
    'Includes server-side SDP exchange via POST /whep/sessions/{deviceId}, ' +
    'session cleanup via DELETE, and browser-side WebRTC setup example. ' +
    'Battery-powered devices support 30-second streams, line-powered up to 60 seconds.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const code = generateStreamingClient();

      const text = `# Ring WebRTC/WHEP Streaming Client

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

## Important Constraints
- **Battery-powered devices:** Maximum 30-second streams
- **Line-powered devices:** Maximum 60-second streams
- **Always call \`stopStream()\`** when done to free device resources
- **SDP exchange is server-side** — the browser sends offers through your backend
- **STUN servers** are needed for NAT traversal (Google STUN servers work)

## Architecture
\`\`\`
Browser                    Your Server              Ring API
  |                           |                        |
  |-- createOffer() --------->|                        |
  |                           |-- POST /whep/sessions->|
  |                           |<-- SDP answer ---------|
  |<-- setRemoteDescription --|                        |
  |                           |                        |
  |<========= WebRTC Media Stream ===================>|
  |                           |                        |
  |-- stop ------------------>|                        |
  |                           |-- DELETE session ----->|
\`\`\`
`;

      return { content: [{ type: 'text', text }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to generate streaming client: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
