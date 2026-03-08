/**
 * Tool: generate_ring_env_template
 *
 * Generate an environment variables template for Ring development.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';

const inputSchema = {
  framework: z
    .enum(['nextjs', 'express', 'standalone'])
    .default('nextjs')
    .describe('Target framework for the environment template'),
};

const schema = z.object(inputSchema);

export const generateEnvTemplateTool: ToolDefinition = {
  name: 'generate_ring_env_template',
  title: 'Generate Ring Environment Template',
  description:
    'Generate an environment variables template (.env) for Ring development. ' +
    'Includes all required credentials (client_id, client_secret, refresh_token, ' +
    'HMAC key) with security reminders. Tailored for Next.js, ' +
    'Express, or standalone Node.js projects.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);

      let template = `# Ring Developer - Environment Configuration
# ================================================
# SECURITY: Never commit this file to version control.
# Add this file to .gitignore immediately.

# Ring OAuth Credentials (from Ring Developer Portal)
# These are displayed only once when you create your application.
RING_CLIENT_ID=
RING_CLIENT_SECRET=
RING_REFRESH_TOKEN=

# HMAC Signing Key (for webhook X-Signature verification)
# Used to verify that webhooks genuinely come from Ring via HMAC-SHA256
RING_HMAC_KEY=

# Ring API Configuration
RING_API_BASE=https://api.amazonvision.com
`;

      if (input.framework === 'nextjs') {
        template += `
# Next.js Public Variables (safe to expose to browser)
NEXT_PUBLIC_RING_DEVICE_ID=
NEXT_PUBLIC_RING_DEVICE_NAME=Camera
`;
      }

      if (input.framework === 'express' || input.framework === 'standalone') {
        template += `
# Server Configuration
PORT=3000
NODE_ENV=development

# Ring Device (for testing)
RING_DEVICE_ID=
RING_DEVICE_NAME=Camera
`;
      }

      const text = `# Environment Variables Template

## File: \`.env.local\` (Next.js) or \`.env\` (other frameworks)

\`\`\`env
${template}
\`\`\`

## Security Reminders
- **NEVER** commit \`.env\`, \`.env.local\`, or credentials to version control
- Add to \`.gitignore\`: \`.env\`, \`.env.local\`, \`.env.*.local\`
- Store \`client_secret\` and \`hmac_key\` in secure vault (AWS Secrets Manager, etc.) for production
- Rotate \`refresh_token\` regularly — it may change on each token refresh
`;

      return { content: [{ type: 'text', text }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to generate env template: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
