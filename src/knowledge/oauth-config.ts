/**
 * Ring OAuth 2.0 configuration and account linking reference.
 */

export const OAUTH_CONFIG = {
  token_endpoint: 'https://oauth.ring.com/oauth/token',
  api_base: 'https://api.amazonvision.com',
  grant_type: 'refresh_token',
  scopes: ['ava.devices'],
  auth_type: 'ring_driven',
};

export const REQUIRED_ENDPOINTS = {
  token_exchange_url: {
    description:
      'Backend endpoint that receives OAuth authorization codes from Ring and exchanges them for access/refresh tokens.',
    protocol: 'HTTPS required',
    method: 'POST',
  },
  account_link_url: {
    description:
      'User-facing login page where Ring redirects users with nonce parameters. Users authenticate here and you complete the account link.',
    protocol: 'HTTPS required',
    method: 'GET',
  },
  webhook_url: {
    description:
      'Backend endpoint receiving real-time device event notifications (motion, device changes). Must respond with HTTP 200 within 5 seconds.',
    protocol: 'HTTPS required',
    method: 'POST',
  },
  app_homepage_url: {
    description:
      'Landing page where users can manage their application settings, permissions, and account connection.',
    protocol: 'HTTPS required',
    method: 'GET',
  },
};

export const APP_CONFIGURATION_FIELDS = {
  required: {
    name: 'Application name',
    description: 'One-sentence description (max 160 characters)',
    category: 'App category selection',
    features: 'Detailed feature description',
    company_website: 'Company website URL (HTTPS required)',
    support_email: 'Support email address',
    privacy_policy_url: 'Privacy policy URL (HTTPS required)',
    terms_of_service_url: 'Terms of service URL (HTTPS required)',
    app_icon: 'App icon (JPG/PNG, under 1MB)',
  },
  optional: {
    promotional_video: 'Promotional video (MPEG-4 or AVI format)',
  },
};

export const ENV_TEMPLATE = `# Ring Developer MCP - Environment Configuration
# ================================================
# SECURITY: Never commit this file to version control.
# Copy this to .env.local and fill in your credentials.

# Ring OAuth Credentials (from Ring Developer Portal)
RING_CLIENT_ID=your_client_id_here
RING_CLIENT_SECRET=your_client_secret_here
RING_REFRESH_TOKEN=your_refresh_token_here

# HMAC Signing Key (for webhook signature verification)
RING_HMAC_KEY=your_hmac_signing_key_here

# Ring Webhook Authentication
# Ring sends this Bearer token with webhook requests
RING_WEBHOOK_SECRET=your_webhook_secret_here

# Ring Device Configuration (optional, for testing)
RING_DEVICE_ID=your_device_id_here
RING_DEVICE_NAME=Camera

# Ring API Base URL
RING_API_BASE=https://api.amazonvision.com
`;

export const OAUTH_FLOW_STEPS = [
  {
    step: 1,
    title: 'User initiates connection',
    description:
      "User clicks 'Connect with Ring' in the Ring App. Ring redirects to your Account Link URL with a nonce parameter.",
  },
  {
    step: 2,
    title: 'User authenticates',
    description:
      'User logs into your application at your Account Link URL. You verify their identity and associate the nonce.',
  },
  {
    step: 3,
    title: 'Ring exchanges authorization code',
    description:
      'Ring sends an authorization code to your Token Exchange URL. Your backend exchanges it for access and refresh tokens.',
  },
  {
    step: 4,
    title: 'Account link confirmation',
    description:
      'Your backend calls POST /v1/account-links then PATCH /v1/account-links/{id} to confirm the connection.',
  },
  {
    step: 5,
    title: 'API access granted',
    description:
      'You can now call Ring APIs on behalf of the user. Use the access token (Bearer) for all API requests.',
  },
];

export function formatOAuthFlowGuide(): string {
  let output = '# Ring OAuth 2.0 Account Linking Flow\n\n';
  output += `**Token Endpoint:** ${OAUTH_CONFIG.token_endpoint}\n`;
  output += `**API Base:** ${OAUTH_CONFIG.api_base}\n`;
  output += `**Grant Type:** ${OAUTH_CONFIG.grant_type}\n`;
  output += `**Scopes:** ${OAUTH_CONFIG.scopes.join(', ')}\n\n`;

  output += '## Flow Steps\n\n';
  for (const step of OAUTH_FLOW_STEPS) {
    output += `### Step ${step.step}: ${step.title}\n${step.description}\n\n`;
  }

  output += '## Required Endpoints\n\n';
  for (const [key, endpoint] of Object.entries(REQUIRED_ENDPOINTS)) {
    output += `### ${key}\n`;
    output += `- **Description:** ${endpoint.description}\n`;
    output += `- **Protocol:** ${endpoint.protocol}\n`;
    output += `- **Method:** ${endpoint.method}\n\n`;
  }

  return output;
}
