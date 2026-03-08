/**
 * Tool: generate_ring_oauth
 *
 * Generate production-ready OAuth 2.0 token management code.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { generateOAuthModule } from '../../knowledge/templates.js';

const inputSchema = {
  framework: z
    .enum(['nextjs', 'express', 'standalone'])
    .default('nextjs')
    .describe('Target framework for the OAuth module'),
};

const schema = z.object(inputSchema);

export const generateOAuthTool: ToolDefinition = {
  name: 'generate_ring_oauth',
  title: 'Generate Ring OAuth Module',
  description:
    'Generate production-ready OAuth 2.0 token management code for Ring API ' +
    'integration. Includes token caching in memory, automatic refresh 60 ' +
    'seconds before expiration, and security best practices. The generated ' +
    "module handles the refresh_token grant type per Ring's OAuth specification.",
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const code = generateOAuthModule({ framework: input.framework });

      const text = `# Ring OAuth 2.0 Token Management Module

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

## Usage

Once you've saved the code above, call \`getAccessToken()\` anywhere you need an authenticated Ring API request:

\`\`\`typescript
const token = await getAccessToken();
const response = await fetch("https://api.amazonvision.com/v1/devices", {
  headers: { Authorization: \`Bearer \${token}\` },
});
\`\`\`

## Security Notes
- Never expose \`RING_CLIENT_SECRET\` in client-side code
- Tokens are cached in memory and refreshed 60 seconds before expiration
- The refresh token may rotate on each use — update stored value accordingly
`;

      return { content: [{ type: 'text', text }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to generate OAuth module: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
