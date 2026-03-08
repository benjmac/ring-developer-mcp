import { describe, it, expect } from 'vitest';
import { getApiReferenceTool } from '../src/tools/api/get-api-reference.js';
import { getWebhookSchemaTool } from '../src/tools/api/get-webhook-schema.js';
import { getOAuthReferenceTool } from '../src/tools/api/get-oauth-reference.js';

describe('get_ring_api_reference', () => {
  it('returns all endpoints when no filters are provided', async () => {
    const result = await getApiReferenceTool.handler({});
    expect(result.isError).toBeUndefined();
    const text = result.content[0].text;
    expect(text).toContain('Ring Partner API Reference');
    expect(text).toContain('https://api.amazonvision.com');
    expect(text).toContain('https://oauth.ring.com/oauth/token');
    expect(text).toContain('100 requests/second');
    expect(text).toContain('JSON:API');
  });

  it('filters endpoints by category', async () => {
    const result = await getApiReferenceTool.handler({ category: 'Devices' });
    const text = result.content[0].text;
    expect(text).toContain('/v1/devices');
    expect(text).not.toContain('POST /oauth/token');
    expect(text).not.toContain('/v1/account-links');
  });

  it('filters by category case-insensitively', async () => {
    const result = await getApiReferenceTool.handler({ category: 'devices' });
    const text = result.content[0].text;
    expect(text).toContain('/v1/devices');
  });

  it('searches endpoints by keyword', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: 'stream' });
    const text = result.content[0].text;
    expect(text).toContain('whep');
    expect(text).toContain('Video Streaming');
  });

  it('searches endpoints by path', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: '/v1/devices' });
    const text = result.content[0].text;
    expect(text).toContain('/v1/devices');
  });

  it('returns no-results message for unknown category', async () => {
    const result = await getApiReferenceTool.handler({ category: 'nonexistent' });
    const text = result.content[0].text;
    expect(text).toContain('No endpoints found');
    expect(text).toContain('Available categories');
  });

  it('returns no-results message for unmatched search', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: 'zzzznonexistent' });
    const text = result.content[0].text;
    expect(text).toContain('No endpoints found');
  });

  it('endpoint output contains method, path, category, and auth', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: '/oauth/token' });
    const text = result.content[0].text;
    expect(text).toContain('POST /oauth/token');
    expect(text).toContain('**Category:** Authentication');
    expect(text).toContain('**Auth:**');
  });

  it('includes request/response examples when available', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: '/oauth/token' });
    const text = result.content[0].text;
    expect(text).toContain('Request Body');
    expect(text).toContain('grant_type=refresh_token');
    expect(text).toContain('Response Example');
    expect(text).toContain('access_token');
  });

  it('includes notes when available', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: '/oauth/token' });
    const text = result.content[0].text;
    expect(text).toContain('Notes');
    expect(text).toContain('Never expose client_secret');
  });

  it('includes query parameters for device endpoints', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: '/v1/devices' });
    const text = result.content[0].text;
    expect(text).toContain('Query Parameters');
    expect(text).toContain('include');
  });

  it('includes path parameters for parameterized endpoints', async () => {
    const result = await getApiReferenceTool.handler({ endpoint: 'capabilities' });
    const text = result.content[0].text;
    expect(text).toContain('Path Parameters');
    expect(text).toContain('device_id');
  });
});

describe('get_ring_webhook_schema', () => {
  it('returns all 7 event types by default', async () => {
    const result = await getWebhookSchemaTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('motion_detected');
    expect(text).toContain('person_detected');
    expect(text).toContain('button_press');
    expect(text).toContain('device_added');
    expect(text).toContain('device_removed');
    expect(text).toContain('device_online');
    expect(text).toContain('device_offline');
  });

  it('returns a single event type when specified', async () => {
    const result = await getWebhookSchemaTool.handler({ event_type: 'motion_detected' });
    const text = result.content[0].text;
    expect(text).toContain('motion_detected');
    expect(text).toContain('confidence');
    expect(text).toContain('bounding_box');
    expect(text).toContain('thumbnail_url');
  });

  it('returns error for unknown event type', async () => {
    const result = await getWebhookSchemaTool.handler({ event_type: 'invalid_event' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Unknown event type');
    expect(result.content[0].text).toContain('Available types');
  });

  it('includes security documentation by default', async () => {
    const result = await getWebhookSchemaTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Webhook Security');
    expect(text).toContain('HMAC-SHA256');
    expect(text).toContain('X-Signature');
    expect(text).toContain('constant-time');
  });

  it('excludes security when include_security is false', async () => {
    const result = await getWebhookSchemaTool.handler({ include_security: false });
    const text = result.content[0].text;
    expect(text).not.toContain('Webhook Security');
    expect(text).not.toContain('HMAC-SHA256');
  });

  it('includes meta schema documentation', async () => {
    const result = await getWebhookSchemaTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Webhook Meta Schema');
    expect(text).toContain('request_id');
    expect(text).toContain('idempotency');
  });

  it('includes example payloads in JSON format', async () => {
    const result = await getWebhookSchemaTool.handler({ event_type: 'button_press' });
    const text = result.content[0].text;
    expect(text).toContain('Example Payload');
    expect(text).toContain('evt_button_001');
    expect(text).toContain('doorbell');
  });

  it('event attributes include required/optional markers', async () => {
    const result = await getWebhookSchemaTool.handler({ event_type: 'motion_detected' });
    const text = result.content[0].text;
    expect(text).toContain('required');
    expect(text).toContain('optional');
  });
});

describe('get_ring_oauth_reference', () => {
  it('returns all sections by default', async () => {
    const result = await getOAuthReferenceTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('OAuth 2.0 Account Linking Flow');
    expect(text).toContain('OAuth Configuration');
    expect(text).toContain('Required Endpoints');
    expect(text).toContain('Environment Variables Template');
  });

  it('returns only flow section', async () => {
    const result = await getOAuthReferenceTool.handler({ section: 'flow' });
    const text = result.content[0].text;
    expect(text).toContain('Step 1');
    expect(text).toContain('Step 5');
    expect(text).not.toContain('OAuth Configuration');
  });

  it('returns only config section', async () => {
    const result = await getOAuthReferenceTool.handler({ section: 'config' });
    const text = result.content[0].text;
    expect(text).toContain('Token Endpoint');
    expect(text).toContain('https://oauth.ring.com/oauth/token');
    expect(text).toContain('refresh_token');
    expect(text).toContain('ava.devices');
  });

  it('returns only endpoints section', async () => {
    const result = await getOAuthReferenceTool.handler({ section: 'endpoints' });
    const text = result.content[0].text;
    expect(text).toContain('token_exchange_url');
    expect(text).toContain('account_link_url');
    expect(text).toContain('webhook_url');
    expect(text).toContain('app_homepage_url');
    expect(text).toContain('HTTPS required');
  });

  it('returns only env section', async () => {
    const result = await getOAuthReferenceTool.handler({ section: 'env' });
    const text = result.content[0].text;
    expect(text).toContain('RING_CLIENT_ID');
    expect(text).toContain('RING_CLIENT_SECRET');
    expect(text).toContain('RING_REFRESH_TOKEN');
  });

  it('flow steps are in correct order', async () => {
    const result = await getOAuthReferenceTool.handler({ section: 'flow' });
    const text = result.content[0].text;
    const step1Pos = text.indexOf('Step 1');
    const step5Pos = text.indexOf('Step 5');
    expect(step1Pos).toBeLessThan(step5Pos);
  });
});
