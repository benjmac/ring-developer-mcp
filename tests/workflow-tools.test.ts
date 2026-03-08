import { describe, it, expect } from 'vitest';
import { validateConfigTool } from '../src/tools/workflow/validate-config.js';
import { getCertificationChecklistTool } from '../src/tools/workflow/get-certification-checklist.js';
import { getTestingGuideTool } from '../src/tools/workflow/get-testing-guide.js';
import { getPublishingGuideTool } from '../src/tools/workflow/get-publishing-guide.js';

describe('validate_ring_config', () => {
  it('passes all checks with a complete valid config', async () => {
    const result = await validateConfigTool.handler({
      config: {
        client_id: 'test-client-id',
        client_secret: 'test-secret',
        hmac_key: 'test-hmac-key',
        refresh_token: 'test-refresh-token',
        webhook_url: 'https://example.com/webhook',
        token_exchange_url: 'https://example.com/token',
        account_link_url: 'https://example.com/link',
        app_homepage_url: 'https://example.com',
        app_name: 'Test App',
        app_description: 'A test app for Ring',
        privacy_policy_url: 'https://example.com/privacy',
        terms_of_service_url: 'https://example.com/terms',
        support_email: 'support@example.com',
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('ALL CHECKS PASSED');
    expect(text).not.toContain('ISSUE');
  });

  it('reports missing credentials', async () => {
    const result = await validateConfigTool.handler({ config: {} });
    const text = result.content[0].text;
    expect(text).toContain('[MISSING] client_id');
    expect(text).toContain('[MISSING] client_secret');
    expect(text).toContain('[MISSING] hmac_key');
    expect(text).toContain('[MISSING] refresh_token');
  });

  it('reports missing URL fields', async () => {
    const result = await validateConfigTool.handler({ config: {} });
    const text = result.content[0].text;
    expect(text).toContain('Webhook URL');
    expect(text).toContain('Token Exchange URL');
    expect(text).toContain('Account Link URL');
    expect(text).toContain('App Homepage URL');
  });

  it('rejects non-HTTPS URLs', async () => {
    const result = await validateConfigTool.handler({
      config: {
        webhook_url: 'http://example.com/webhook',
        token_exchange_url: 'http://example.com/token',
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('[ERROR] Webhook URL must use HTTPS');
    expect(text).toContain('[ERROR] Token Exchange URL must use HTTPS');
  });

  it('validates HTTPS URLs pass correctly', async () => {
    const result = await validateConfigTool.handler({
      config: {
        webhook_url: 'https://example.com/webhook',
        token_exchange_url: 'https://example.com/token',
        account_link_url: 'https://example.com/link',
        app_homepage_url: 'https://example.com',
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('[OK] Webhook URL');
    expect(text).toContain('[OK] Token Exchange URL');
    expect(text).toContain('[OK] Account Link URL');
    expect(text).toContain('[OK] App Homepage URL');
  });

  it('detects webhook_url without hmac_key interdependency', async () => {
    const result = await validateConfigTool.handler({
      config: {
        webhook_url: 'https://example.com/webhook',
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('hmac_key is required when webhook_url is configured');
  });

  it('warns when webhook_url set without token_exchange_url', async () => {
    const result = await validateConfigTool.handler({
      config: {
        webhook_url: 'https://example.com/webhook',
        hmac_key: 'some-key',
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('webhook_url is set but token_exchange_url is missing');
  });

  it('warns on missing app_name', async () => {
    const result = await validateConfigTool.handler({ config: {} });
    const text = result.content[0].text;
    expect(text).toContain('[WARN] app_name not set');
  });

  it('warns on long app_description', async () => {
    const result = await validateConfigTool.handler({
      config: {
        app_description: 'x'.repeat(161),
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('exceeds 160 chars');
    expect(text).toContain('161');
  });

  it('accepts app_description at exactly 160 chars', async () => {
    const result = await validateConfigTool.handler({
      config: {
        app_description: 'x'.repeat(160),
      },
    });
    const text = result.content[0].text;
    expect(text).not.toContain('exceeds 160 chars');
  });

  it('rejects non-HTTPS privacy_policy_url', async () => {
    const result = await validateConfigTool.handler({
      config: { privacy_policy_url: 'http://example.com/privacy' },
    });
    const text = result.content[0].text;
    expect(text).toContain('[ERROR] privacy_policy_url must use HTTPS');
  });

  it('rejects non-HTTPS terms_of_service_url', async () => {
    const result = await validateConfigTool.handler({
      config: { terms_of_service_url: 'http://example.com/terms' },
    });
    const text = result.content[0].text;
    expect(text).toContain('[ERROR] terms_of_service_url must use HTTPS');
  });

  it('validates email format', async () => {
    const result = await validateConfigTool.handler({
      config: { support_email: 'not-an-email' },
    });
    const text = result.content[0].text;
    expect(text).toContain('[ERROR] support_email is not a valid email');
  });

  it('accepts valid email format', async () => {
    const result = await validateConfigTool.handler({
      config: { support_email: 'test@example.com' },
    });
    const text = result.content[0].text;
    expect(text).not.toContain('not a valid email');
  });

  it('categorizes output into Passed, Issues, and Warnings', async () => {
    const result = await validateConfigTool.handler({
      config: {
        client_id: 'test',
        webhook_url: 'https://example.com/webhook',
      },
    });
    const text = result.content[0].text;
    expect(text).toContain('### Passed');
    expect(text).toContain('### Issues (Must Fix)');
    expect(text).toContain('### Warnings');
  });

  it('shows issue count in result header', async () => {
    const result = await validateConfigTool.handler({ config: {} });
    const text = result.content[0].text;
    expect(text).toMatch(/\d+ ISSUE\(S\) FOUND/);
  });
});

describe('get_ring_certification_checklist', () => {
  it('returns complete checklist by default', async () => {
    const result = await getCertificationChecklistTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Certification Checklist');
    expect(text).toContain('Endpoint Configuration');
    expect(text).toContain('OAuth Configuration');
    expect(text).toContain('Security');
    expect(text).toContain('App Metadata');
    expect(text).toContain('Functionality');
  });

  it('returns complete checklist with section=all', async () => {
    const result = await getCertificationChecklistTool.handler({ section: 'all' });
    const text = result.content[0].text;
    expect(text).toContain('Endpoint Configuration');
    expect(text).toContain('Common Rejection Reasons');
  });

  it('filters to endpoints section only', async () => {
    const result = await getCertificationChecklistTool.handler({ section: 'endpoints' });
    const text = result.content[0].text;
    expect(text).toContain('Endpoint Configuration');
    expect(text).toContain('HTTPS');
    expect(text).not.toContain('Common Rejection Reasons');
  });

  it('filters to oauth section only', async () => {
    const result = await getCertificationChecklistTool.handler({ section: 'oauth' });
    const text = result.content[0].text;
    expect(text).toContain('OAuth Configuration');
    expect(text).toContain('ring_driven');
  });

  it('filters to security section only', async () => {
    const result = await getCertificationChecklistTool.handler({ section: 'security' });
    const text = result.content[0].text;
    expect(text).toContain('Security');
    expect(text).toContain('HMAC');
  });

  it('includes critical and recommended markers', async () => {
    const result = await getCertificationChecklistTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('[CRITICAL]');
    expect(text).toContain('[RECOMMENDED]');
  });

  it('includes timeline information', async () => {
    const result = await getCertificationChecklistTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Timeline');
    expect(text).toContain('14 days');
  });

  it('includes common rejection reasons in full view', async () => {
    const result = await getCertificationChecklistTool.handler({ section: 'all' });
    const text = result.content[0].text;
    expect(text).toContain('Common Rejection Reasons');
    expect(text).toContain('trailing slash');
    expect(text).toContain('self-signed');
  });
});

describe('get_ring_testing_guide', () => {
  it('returns testing guide with all sections', async () => {
    const result = await getTestingGuideTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Testing Guide');
    expect(text).toContain('Prerequisites');
    expect(text).toContain('Testing Workflow');
    expect(text).toContain('Validation Areas');
    expect(text).toContain('Best Practices');
  });

  it('includes max staging users limit', async () => {
    const result = await getTestingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('10');
  });

  it('includes specific testing workflow steps', async () => {
    const result = await getTestingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Ring account credentials');
    expect(text).toContain('two-factor authentication');
    expect(text).toContain('consent screen');
  });

  it('includes validation areas covering all integration points', async () => {
    const result = await getTestingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('OAuth');
    expect(text).toContain('Webhook');
    expect(text).toContain('WebRTC');
    expect(text).toContain('100 req/sec');
  });
});

describe('get_ring_publishing_guide', () => {
  it('returns publishing guide with all sections', async () => {
    const result = await getPublishingGuideTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Publishing Guide');
    expect(text).toContain('Beta Rollout');
    expect(text).toContain('Full Rollout');
    expect(text).toContain('Monetization');
  });

  it('includes prerequisites', async () => {
    const result = await getPublishingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Prerequisites');
    expect(text).toContain('Certification');
  });

  it('includes monetization details', async () => {
    const result = await getPublishingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Free');
    expect(text).toContain('10%');
    expect(text).toContain('revenue share');
  });

  it('includes rollout strategies with steps', async () => {
    const result = await getPublishingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Beta Enrollment URL');
    expect(text).toContain('Rollback');
  });

  it('beta rollout is limited to 10 users', async () => {
    const result = await getPublishingGuideTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('10');
    expect(text).toContain('beta');
  });
});
