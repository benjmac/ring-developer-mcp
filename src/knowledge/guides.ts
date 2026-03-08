/**
 * Ring development workflow guides — certification, testing, publishing.
 */

export const CERTIFICATION_CHECKLIST = {
  title: 'Ring App Certification Checklist',
  timeline: '1-2 business days typical, up to 14 days for complex integrations',
  sections: [
    {
      name: 'Endpoint Configuration',
      items: [
        { check: 'All endpoint URLs use HTTPS', critical: true },
        { check: 'Token Exchange URL is accessible and returns valid JSON', critical: true },
        { check: 'Token Exchange URL responds within 5 seconds', critical: true },
        { check: 'Account Link URL handles nonce parameters correctly', critical: true },
        { check: 'Webhook URL accepts POST requests with JSON body', critical: true },
        { check: 'Webhook URL returns HTTP 200 within 5 seconds', critical: true },
        { check: 'App Homepage URL is accessible', critical: true },
        { check: 'No trailing slash mismatches in redirect URLs', critical: true },
      ],
    },
    {
      name: 'OAuth Configuration',
      items: [
        { check: "authType is set correctly (typically 'ring_driven')", critical: true },
        { check: "oauthScopes are defined (e.g., ['ava.devices'])", critical: true },
        { check: 'Redirect URL exactly matches OAuth implementation', critical: true },
        { check: 'Token refresh flow handles expired tokens gracefully', critical: false },
      ],
    },
    {
      name: 'Security',
      items: [
        { check: 'Client Secret stored securely (never in source code)', critical: true },
        { check: 'HMAC webhook signature verification implemented', critical: true },
        { check: 'HTTPS certificates are valid and not self-signed', critical: true },
        { check: 'Webhook idempotency implemented using request_id', critical: false },
        { check: 'Proper error handling for all API calls', critical: false },
        { check: 'API requests stay within 100 req/sec rate limit', critical: false },
      ],
    },
    {
      name: 'App Metadata',
      items: [
        { check: 'App name and description are clear and accurate', critical: true },
        { check: 'App icon is PNG format, 512x512px recommended, under 1MB', critical: true },
        { check: 'Privacy policy URL is accessible (HTTPS)', critical: true },
        { check: 'Terms of service URL is accessible (HTTPS)', critical: true },
        { check: 'Support email is valid and monitored', critical: true },
        { check: 'Company website URL is accessible (HTTPS)', critical: true },
      ],
    },
    {
      name: 'Functionality',
      items: [
        { check: 'OAuth flow tested end-to-end with real credentials', critical: true },
        { check: 'Webhook endpoint tested with sample Ring payloads', critical: true },
        { check: 'All endpoints deployed to production environment', critical: true },
        { check: 'Endpoints verified as stable before submission', critical: true },
        { check: 'Privacy zones respected in video processing', critical: false },
        { check: 'Proper WebRTC session cleanup on stream end', critical: false },
        { check: 'Rate limiting implemented to stay within 100 req/sec', critical: false },
      ],
    },
  ],
  commonRejectionReasons: [
    'Endpoints not accessible or returning non-200 responses',
    'HTTPS certificate issues (expired, self-signed, or invalid)',
    "Redirect URL doesn't exactly match OAuth implementation (trailing slash mismatch)",
    'Webhook endpoint exceeds 5-second response timeout',
    'Missing or invalid OAuth scopes',
    'App icon wrong format or exceeds 1MB',
    'Privacy policy or Terms of Service URLs unreachable',
  ],
};

export const TESTING_GUIDE = {
  title: 'Ring App Testing Guide',
  maxStagingUsers: 10,
  sections: [
    {
      name: 'Prerequisites',
      items: [
        'Complete Configure Phase (app info, OAuth endpoints, logo)',
        'Implement OAuth flow in staging environment',
        'Deploy webhook endpoint with HTTPS accessibility',
        'Have an active Ring account with registered devices',
      ],
    },
    {
      name: 'Testing Workflow',
      steps: [
        "Navigate to Test section in Amazon Developer Portal's Ring section",
        "Click 'Log in with Ring' button",
        'Authenticate with Ring account credentials (email/password)',
        'Complete two-factor authentication if enabled',
        'Grant application permissions on consent screen',
        'Verify redirect back to Testing page with updated staging user count',
      ],
    },
    {
      name: 'Validation Areas',
      items: [
        'OAuth authorization code flow and token exchange',
        'API integration with real Ring devices',
        'Webhook delivery and event processing',
        'Endpoint HTTPS accessibility and response correctness',
        'Device discovery and permissions handling',
        'WebRTC streaming session lifecycle',
        'Error handling and edge cases',
        'Rate limiting behavior under load (100 req/sec limit)',
      ],
    },
    {
      name: 'Best Practices',
      items: [
        'Test with multiple Ring device types (cameras, doorbells)',
        'Verify webhook idempotency by replaying events',
        'Test token expiration and refresh flows',
        'Validate error responses for invalid tokens',
        'Test WebRTC cleanup when streams are interrupted',
        "Use 'Remove all' to clear staging users and restart testing if needed",
      ],
    },
  ],
};

export const PUBLISHING_GUIDE = {
  title: 'Ring App Publishing Guide',
  strategies: [
    {
      name: 'Beta Rollout',
      description: 'Deploy to specific Ring users for controlled testing',
      maxUsers: '10 (beta testers)',
      riskProfile: 'Low-exposure testing with limited user population',
      steps: [
        "Ensure certification is complete ('Certified version available for rollout')",
        'Navigate to Publish section in Apps Portal',
        'Select Beta Rollout strategy',
        'Share unique Beta Enrollment URL with testers',
        'Monitor endpoint metrics and error rates',
        'Use Rollback button if issues are discovered',
      ],
    },
    {
      name: 'Full Rollout',
      description: 'Deploy to all Ring users in production',
      maxUsers: 'Unlimited',
      riskProfile: 'Full production exposure — ensure thorough beta testing first',
      steps: [
        'Complete successful beta rollout with no critical issues',
        'Navigate to Publish section in Apps Portal',
        'Select Full Rollout strategy',
        'Monitor endpoint metrics, error rates, and user feedback',
        'Use Rollback button immediately if issues are discovered',
      ],
    },
  ],
  prerequisites: [
    "Certification completion with 'Certified version available for rollout' status",
    'Production endpoints stable and capable of handling expected traffic',
    'Customer support infrastructure and user documentation ready',
    'Comprehensive end-to-end and beta testing completed',
  ],
  monetization: {
    publishingFee: 'Free',
    revenueShare: 'Ring takes 10% revenue share on paid customer subscriptions',
    pricingModel: 'Monthly/annual customer subscriptions',
    support: 'Developer is responsible for supporting application users',
  },
  versionControl: {
    description: 'Each certified configuration receives a version number (v1, v2, etc.)',
    history: 'Portal maintains complete submission history with timestamps and reviewer feedback',
    updates: 'Configuration modifications require re-certification, creating new versions',
  },
};

const SECTION_MAP: Record<string, string> = {
  endpoints: 'Endpoint Configuration',
  oauth: 'OAuth Configuration',
  security: 'Security',
  metadata: 'App Metadata',
  functionality: 'Functionality',
};

export function formatCertificationChecklist(section?: string): string {
  let output = `# ${CERTIFICATION_CHECKLIST.title}\n\n`;
  output += `**Timeline:** ${CERTIFICATION_CHECKLIST.timeline}\n\n`;

  const filteredSections =
    section && section !== 'all'
      ? CERTIFICATION_CHECKLIST.sections.filter((s) => s.name === SECTION_MAP[section])
      : CERTIFICATION_CHECKLIST.sections;

  for (const s of filteredSections) {
    output += `## ${s.name}\n`;
    for (const item of s.items) {
      const marker = item.critical ? '[CRITICAL]' : '[RECOMMENDED]';
      output += `- [ ] ${marker} ${item.check}\n`;
    }
    output += '\n';
  }

  if (!section || section === 'all') {
    output += `## Common Rejection Reasons\n`;
    for (const reason of CERTIFICATION_CHECKLIST.commonRejectionReasons) {
      output += `- ${reason}\n`;
    }
  }
  return output;
}

export function formatTestingGuide(): string {
  let output = `# ${TESTING_GUIDE.title}\n\n`;
  output += `**Max Staging Users:** ${TESTING_GUIDE.maxStagingUsers}\n\n`;

  for (const section of TESTING_GUIDE.sections) {
    output += `## ${section.name}\n`;
    const items = (
      'items' in section ? section.items : 'steps' in section ? section.steps : []
    ) as string[];
    for (let i = 0; i < items.length; i++) {
      output += `${i + 1}. ${items[i]}\n`;
    }
    output += '\n';
  }
  return output;
}

export function formatPublishingGuide(): string {
  let output = `# ${PUBLISHING_GUIDE.title}\n\n`;

  output += `## Prerequisites\n`;
  for (const p of PUBLISHING_GUIDE.prerequisites) {
    output += `- ${p}\n`;
  }
  output += '\n';

  for (const strategy of PUBLISHING_GUIDE.strategies) {
    output += `## ${strategy.name}\n`;
    output += `${strategy.description}\n`;
    output += `**Max Users:** ${String(strategy.maxUsers)}\n`;
    output += `**Risk:** ${strategy.riskProfile}\n\n`;
    output += `### Steps\n`;
    for (let i = 0; i < strategy.steps.length; i++) {
      output += `${i + 1}. ${strategy.steps[i]}\n`;
    }
    output += '\n';
  }

  output += `## Monetization\n`;
  output += `- **Publishing Fee:** ${PUBLISHING_GUIDE.monetization.publishingFee}\n`;
  output += `- **Revenue Share:** ${PUBLISHING_GUIDE.monetization.revenueShare}\n`;
  output += `- **Pricing Model:** ${PUBLISHING_GUIDE.monetization.pricingModel}\n`;
  output += `- **Support:** ${PUBLISHING_GUIDE.monetization.support}\n`;

  return output;
}
