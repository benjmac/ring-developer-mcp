import { describe, it, expect } from 'vitest';
import {
  API_ENDPOINTS,
  API_BASE_URL,
  OAUTH_TOKEN_URL,
  getEndpointsByCategory,
  searchEndpoints,
  formatEndpoint,
  getAllCategories,
} from '../src/knowledge/api-endpoints.js';
import {
  WEBHOOK_EVENT_TYPES,
  WEBHOOK_META_SCHEMA,
  WEBHOOK_SECURITY,
  getWebhookEventType,
  formatWebhookSchema,
  formatWebhookSecurity,
} from '../src/knowledge/webhook-schemas.js';
import {
  OAUTH_CONFIG,
  REQUIRED_ENDPOINTS,
  OAUTH_FLOW_STEPS,
  ENV_TEMPLATE,
  formatOAuthFlowGuide,
} from '../src/knowledge/oauth-config.js';
import {
  CERTIFICATION_CHECKLIST,
  TESTING_GUIDE,
  PUBLISHING_GUIDE,
  formatCertificationChecklist,
  formatTestingGuide,
  formatPublishingGuide,
} from '../src/knowledge/guides.js';
import {
  generateOAuthModule,
  generateWebhookHandler,
  generateDeviceClient,
  generateStreamingClient,
  generateVideoProcessor,
  generateProjectScaffold,
} from '../src/knowledge/templates.js';

// === API Endpoints ===

describe('API Endpoints Knowledge', () => {
  it('API_BASE_URL is correct Ring API URL', () => {
    expect(API_BASE_URL).toBe('https://api.amazonvision.com');
  });

  it('OAUTH_TOKEN_URL is correct Ring OAuth URL', () => {
    expect(OAUTH_TOKEN_URL).toBe('https://oauth.ring.com/oauth/token');
  });

  it('contains expected number of endpoints', () => {
    expect(API_ENDPOINTS.length).toBeGreaterThanOrEqual(13);
  });

  it('every endpoint has required fields', () => {
    for (const ep of API_ENDPOINTS) {
      expect(ep.method).toMatch(/^(GET|POST|PUT|PATCH|DELETE)$/);
      expect(ep.path).toMatch(/^\//);
      expect(ep.description.length).toBeGreaterThan(0);
      expect(ep.category.length).toBeGreaterThan(0);
      expect(ep.auth.length).toBeGreaterThan(0);
    }
  });

  it('covers all 6 API categories', () => {
    const categories = getAllCategories();
    expect(categories).toContain('Authentication');
    expect(categories).toContain('Users');
    expect(categories).toContain('Devices');
    expect(categories).toContain('Video Streaming');
    expect(categories).toContain('Account Linking');
    expect(categories).toContain('Media Clips');
  });

  it('getEndpointsByCategory returns correct results', () => {
    const deviceEndpoints = getEndpointsByCategory('Devices');
    expect(deviceEndpoints.length).toBeGreaterThanOrEqual(5);
    for (const ep of deviceEndpoints) {
      expect(ep.category).toBe('Devices');
    }
  });

  it('searchEndpoints matches by path', () => {
    const results = searchEndpoints('/v1/devices');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((e) => e.path.includes('/v1/devices'))).toBe(true);
  });

  it('searchEndpoints matches by description keyword', () => {
    const results = searchEndpoints('streaming');
    expect(results.length).toBeGreaterThan(0);
  });

  it('searchEndpoints is case-insensitive', () => {
    const lower = searchEndpoints('whep');
    const upper = searchEndpoints('WHEP');
    expect(lower.length).toBe(upper.length);
  });

  it('formatEndpoint produces markdown with method and path', () => {
    const ep = API_ENDPOINTS[0];
    const formatted = formatEndpoint(ep);
    expect(formatted).toContain(`## ${ep.method} ${ep.path}`);
    expect(formatted).toContain(`**Category:** ${ep.category}`);
  });
});

// === Webhook Schemas ===

describe('Webhook Schemas Knowledge', () => {
  it('contains exactly 7 event types', () => {
    expect(WEBHOOK_EVENT_TYPES).toHaveLength(7);
  });

  it('event types have correct names', () => {
    const types = WEBHOOK_EVENT_TYPES.map((e) => e.type);
    expect(types).toContain('motion_detected');
    expect(types).toContain('person_detected');
    expect(types).toContain('button_press');
    expect(types).toContain('device_added');
    expect(types).toContain('device_removed');
    expect(types).toContain('device_online');
    expect(types).toContain('device_offline');
  });

  it('every event type has required fields', () => {
    for (const event of WEBHOOK_EVENT_TYPES) {
      expect(event.type.length).toBeGreaterThan(0);
      expect(event.description.length).toBeGreaterThan(0);
      expect(event.payloadExample).toBeDefined();
      expect(event.attributes).toBeDefined();
      // All events have these common required attributes
      expect(event.attributes.source).toBeDefined();
      expect(event.attributes.source.required).toBe(true);
      expect(event.attributes.source_type).toBeDefined();
      expect(event.attributes.timestamp).toBeDefined();
    }
  });

  it('motion_detected has detection-specific attributes', () => {
    const motion = getWebhookEventType('motion_detected');
    expect(motion).toBeDefined();
    expect(motion!.attributes.confidence).toBeDefined();
    expect(motion!.attributes.confidence.required).toBe(false);
    expect(motion!.attributes.bounding_box).toBeDefined();
    expect(motion!.attributes.thumbnail_url).toBeDefined();
  });

  it('payload examples follow JSON:API format', () => {
    for (const event of WEBHOOK_EVENT_TYPES) {
      const payload = event.payloadExample as Record<string, unknown>;
      expect(payload).toHaveProperty('meta');
      expect(payload).toHaveProperty('data');
      const data = payload.data as Record<string, unknown>;
      expect(data).toHaveProperty('id');
      expect(data).toHaveProperty('type');
      expect(data).toHaveProperty('attributes');
    }
  });

  it('meta schema documents all required fields', () => {
    expect(WEBHOOK_META_SCHEMA).toHaveProperty('version');
    expect(WEBHOOK_META_SCHEMA).toHaveProperty('time');
    expect(WEBHOOK_META_SCHEMA).toHaveProperty('request_id');
    expect(WEBHOOK_META_SCHEMA).toHaveProperty('account_id');
  });

  it('security documentation mentions HMAC-SHA256 and X-Signature', () => {
    expect(WEBHOOK_SECURITY.authentication).toContain('HMAC-SHA256');
    expect(WEBHOOK_SECURITY.authentication).toContain('X-Signature');
    expect(WEBHOOK_SECURITY.hmac_verification).toContain('sha256=');
    expect(WEBHOOK_SECURITY.hmac_verification).toContain('constant-time');
  });

  it('security requirements include response time and HTTPS', () => {
    const reqs = WEBHOOK_SECURITY.requirements;
    expect(reqs.some((r) => r.includes('200'))).toBe(true);
    expect(reqs.some((r) => r.includes('5 seconds'))).toBe(true);
    expect(reqs.some((r) => r.includes('HTTPS'))).toBe(true);
    expect(reqs.some((r) => r.includes('idempotency'))).toBe(true);
  });

  it('getWebhookEventType returns undefined for unknown types', () => {
    expect(getWebhookEventType('nonexistent')).toBeUndefined();
  });

  it('formatWebhookSchema produces valid markdown', () => {
    const event = WEBHOOK_EVENT_TYPES[0];
    const formatted = formatWebhookSchema(event);
    expect(formatted).toContain(`## Webhook Event: ${event.type}`);
    expect(formatted).toContain('Attributes');
    expect(formatted).toContain('Example Payload');
  });

  it('formatWebhookSecurity produces valid markdown', () => {
    const formatted = formatWebhookSecurity();
    expect(formatted).toContain('## Webhook Security');
    expect(formatted).toContain('Authentication');
    expect(formatted).toContain('Requirements');
  });
});

// === OAuth Config ===

describe('OAuth Config Knowledge', () => {
  it('OAUTH_CONFIG has correct values', () => {
    expect(OAUTH_CONFIG.token_endpoint).toBe('https://oauth.ring.com/oauth/token');
    expect(OAUTH_CONFIG.api_base).toBe('https://api.amazonvision.com');
    expect(OAUTH_CONFIG.grant_type).toBe('refresh_token');
    expect(OAUTH_CONFIG.scopes).toContain('ava.devices');
    expect(OAUTH_CONFIG.auth_type).toBe('ring_driven');
  });

  it('REQUIRED_ENDPOINTS has all 4 required URLs', () => {
    expect(REQUIRED_ENDPOINTS).toHaveProperty('token_exchange_url');
    expect(REQUIRED_ENDPOINTS).toHaveProperty('account_link_url');
    expect(REQUIRED_ENDPOINTS).toHaveProperty('webhook_url');
    expect(REQUIRED_ENDPOINTS).toHaveProperty('app_homepage_url');
  });

  it('all required endpoints specify HTTPS', () => {
    for (const ep of Object.values(REQUIRED_ENDPOINTS)) {
      expect(ep.protocol).toContain('HTTPS');
    }
  });

  it('OAUTH_FLOW_STEPS has 5 steps in order', () => {
    expect(OAUTH_FLOW_STEPS).toHaveLength(5);
    for (let i = 0; i < OAUTH_FLOW_STEPS.length; i++) {
      expect(OAUTH_FLOW_STEPS[i].step).toBe(i + 1);
    }
  });

  it('ENV_TEMPLATE contains required variables', () => {
    expect(ENV_TEMPLATE).toContain('RING_CLIENT_ID');
    expect(ENV_TEMPLATE).toContain('RING_CLIENT_SECRET');
    expect(ENV_TEMPLATE).toContain('RING_REFRESH_TOKEN');
    expect(ENV_TEMPLATE).toContain('RING_HMAC_KEY');
    expect(ENV_TEMPLATE).toContain('RING_API_BASE');
  });

  it('formatOAuthFlowGuide produces complete guide', () => {
    const guide = formatOAuthFlowGuide();
    expect(guide).toContain('Account Linking Flow');
    expect(guide).toContain('Step 1');
    expect(guide).toContain('Step 5');
    expect(guide).toContain('Required Endpoints');
  });
});

// === Guides ===

describe('Guides Knowledge', () => {
  it('certification checklist has 5 sections', () => {
    expect(CERTIFICATION_CHECKLIST.sections).toHaveLength(5);
  });

  it('certification items are marked critical or not', () => {
    for (const section of CERTIFICATION_CHECKLIST.sections) {
      for (const item of section.items) {
        expect(typeof item.critical).toBe('boolean');
        expect(item.check.length).toBeGreaterThan(0);
      }
    }
  });

  it('has common rejection reasons', () => {
    expect(CERTIFICATION_CHECKLIST.commonRejectionReasons.length).toBeGreaterThan(0);
  });

  it('testing guide limits to 10 staging users', () => {
    expect(TESTING_GUIDE.maxStagingUsers).toBe(10);
  });

  it('publishing guide has beta and full rollout strategies', () => {
    const names = PUBLISHING_GUIDE.strategies.map((s) => s.name);
    expect(names).toContain('Beta Rollout');
    expect(names).toContain('Full Rollout');
  });

  it('monetization is free to publish with 10% revenue share', () => {
    expect(PUBLISHING_GUIDE.monetization.publishingFee).toBe('Free');
    expect(PUBLISHING_GUIDE.monetization.revenueShare).toContain('10%');
  });

  it('formatCertificationChecklist filters by section', () => {
    const security = formatCertificationChecklist('security');
    expect(security).toContain('Security');
    expect(security).not.toContain('Common Rejection Reasons');
  });

  it('formatTestingGuide produces numbered items', () => {
    const guide = formatTestingGuide();
    expect(guide).toMatch(/1\./);
    expect(guide).toMatch(/2\./);
  });

  it('formatPublishingGuide includes monetization section', () => {
    const guide = formatPublishingGuide();
    expect(guide).toContain('Monetization');
    expect(guide).toContain('Free');
    expect(guide).toContain('10%');
  });
});

// === Templates ===

describe('Code Templates', () => {
  it('generateOAuthModule produces valid TypeScript', () => {
    const code = generateOAuthModule();
    expect(code).toContain('export async function getAccessToken');
    expect(code).toContain('export function clearTokenCache');
    expect(code).toContain('interface TokenCache');
    expect(code).toContain('https://oauth.ring.com/oauth/token');
  });

  it('generateWebhookHandler supports all 3 frameworks', () => {
    const nextjs = generateWebhookHandler({ framework: 'nextjs' });
    expect(nextjs).toContain('NextRequest');

    const express = generateWebhookHandler({ framework: 'express' });
    expect(express).toContain('express.Router');

    const standalone = generateWebhookHandler({ framework: 'standalone' });
    expect(standalone).toContain('createServer');
  });

  it('generateDeviceClient includes all device API methods', () => {
    const code = generateDeviceClient();
    expect(code).toContain('getDevices');
    expect(code).toContain('getDeviceStatus');
    expect(code).toContain('getDeviceCapabilities');
    expect(code).toContain('RingDevice');
  });

  it('generateStreamingClient includes WHEP protocol', () => {
    const code = generateStreamingClient();
    expect(code).toContain('startStream');
    expect(code).toContain('stopStream');
    expect(code).toContain('whep/sessions');
    expect(code).toContain('application/sdp');
  });

  it('generateVideoProcessor includes interface and example', () => {
    const code = generateVideoProcessor();
    expect(code).toContain('interface VideoProcessor');
    expect(code).toContain('interface ProcessorResult');
    expect(code).toContain('MotionDeltaProcessor');
    expect(code).toContain('BoundingBox');
  });

  it('generateProjectScaffold supports nextjs and express', () => {
    const nextjs = generateProjectScaffold({ framework: 'nextjs', projectName: 'test' });
    expect(nextjs).toContain('Next.js');
    expect(nextjs).toContain('test');

    const express = generateProjectScaffold({ framework: 'express', projectName: 'test' });
    expect(express).toContain('Express');
  });

  it('all generated code references Ring API base URL', () => {
    const deviceCode = generateDeviceClient();
    const streamCode = generateStreamingClient();
    expect(deviceCode).toContain('api.amazonvision.com');
    expect(streamCode).toContain('api.amazonvision.com');
  });

  it('all generated modules with OAuth include credential checks', () => {
    const oauthCode = generateOAuthModule();
    const deviceCode = generateDeviceClient();
    const streamCode = generateStreamingClient();

    for (const code of [oauthCode, deviceCode, streamCode]) {
      expect(code).toContain('RING_CLIENT_ID');
      expect(code).toContain('RING_CLIENT_SECRET');
      expect(code).toContain('RING_REFRESH_TOKEN');
    }
  });
});
