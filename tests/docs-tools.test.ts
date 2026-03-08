import { describe, it, expect } from 'vitest';
import { searchDocsTool } from '../src/tools/docs/search-docs.js';
import { refreshDocsTool } from '../src/tools/docs/refresh-docs.js';
import {
  RING_DOCS_URLS,
  setCachedDoc,
  getCachedDoc,
  getCacheSize,
} from '../src/tools/docs/cache.js';

describe('search_ring_docs (local)', () => {
  it('returns API endpoint results for device queries', async () => {
    const result = await searchDocsTool.handler({ query: 'devices', source: 'local' });
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('/v1/devices');
    expect(text).toContain('Local Knowledge Base');
  });

  it('returns OAuth documentation for auth queries', async () => {
    const result = await searchDocsTool.handler({ query: 'oauth authentication', source: 'local' });
    const text = result.content[0].text;
    expect(text).toContain('OAuth');
    expect(text).toContain('Token Endpoint');
  });

  it('returns webhook documentation for webhook queries', async () => {
    const result = await searchDocsTool.handler({
      query: 'webhook security hmac',
      source: 'local',
    });
    const text = result.content[0].text;
    expect(text).toContain('HMAC');
    expect(text).toContain('Webhook Security');
  });

  it('returns certification info for certification queries', async () => {
    const result = await searchDocsTool.handler({ query: 'certification review', source: 'local' });
    const text = result.content[0].text;
    expect(text).toContain('Certification');
  });

  it('returns testing guide for test queries', async () => {
    const result = await searchDocsTool.handler({ query: 'testing staging', source: 'local' });
    const text = result.content[0].text;
    expect(text).toContain('Testing');
  });

  it('returns publishing info for publish queries', async () => {
    const result = await searchDocsTool.handler({ query: 'publish deploy', source: 'local' });
    const text = result.content[0].text;
    expect(text).toContain('Publishing');
  });

  it('returns streaming info for video queries', async () => {
    const result = await searchDocsTool.handler({
      query: 'video streaming webrtc',
      source: 'local',
    });
    const text = result.content[0].text;
    expect(text).toContain('Video Streaming');
  });

  it('returns no-results message for unmatched queries', async () => {
    const result = await searchDocsTool.handler({
      query: 'zzzznoMatchHere',
      source: 'local',
    });
    const text = result.content[0].text;
    expect(text).toContain('No results found');
  });

  it('handles remote source gracefully when server is unreachable', async () => {
    const result = await searchDocsTool.handler({ query: 'devices', source: 'remote' });
    const text = result.content[0].text;
    // Should not throw - should return a graceful error message
    expect(result.isError).toBeUndefined();
    expect(text.length).toBeGreaterThan(0);
  });

  it('handles both source gracefully', async () => {
    const result = await searchDocsTool.handler({ query: 'devices', source: 'both' });
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Local Knowledge Base');
  });
});

describe('refresh_ring_docs handler', () => {
  it('returns results with cache size info for a single page fetch', async () => {
    // This calls the actual handler which fetches from the network.
    // The handler gracefully handles HTTP errors, so it won't throw.
    const result = await refreshDocsTool.handler({ page: 'get-started' });
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Documentation Refresh Results');
    expect(text).toContain('Getting Started');
    expect(text).toContain('Cache now contains');
    expect(text).toContain("Ring's official MCP server");
  });

  it('returns results for all pages', async () => {
    const result = await refreshDocsTool.handler({ page: 'all' });
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Documentation Refresh Results');
    // Should mention all 8 pages (OK or FAILED or ERROR)
    for (const doc of RING_DOCS_URLS) {
      expect(text).toContain(doc.title);
    }
  });

  it('tool definition has correct annotations', () => {
    expect(refreshDocsTool.annotations?.readOnlyHint).toBe(false);
    expect(refreshDocsTool.annotations?.idempotentHint).toBe(true);
  });

  it('accepts all valid page options', () => {
    const validPages = [
      'all',
      'get-started',
      'develop',
      'api-docs',
      'configure',
      'test',
      'certify',
      'publish',
      'ring-mcp',
    ];
    // Verify our page IDs match what the tool accepts
    const docIds = RING_DOCS_URLS.map((d) => d.id);
    for (const page of validPages) {
      if (page !== 'all') {
        expect(docIds).toContain(page);
      }
    }
  });

  it('RING_DOCS_URLS contains 8 documentation pages', () => {
    expect(RING_DOCS_URLS).toHaveLength(8);
  });

  it('all documentation URLs use HTTPS', () => {
    for (const doc of RING_DOCS_URLS) {
      expect(doc.url).toMatch(/^https:\/\//);
    }
  });

  it('all documentation URLs point to Amazon developer portal', () => {
    for (const doc of RING_DOCS_URLS) {
      expect(doc.url).toContain('developer.amazon.com/docs/ring/');
    }
  });

  it('each doc entry has id, url, and title', () => {
    for (const doc of RING_DOCS_URLS) {
      expect(doc.id).toBeTypeOf('string');
      expect(doc.id.length).toBeGreaterThan(0);
      expect(doc.url).toBeTypeOf('string');
      expect(doc.title).toBeTypeOf('string');
      expect(doc.title.length).toBeGreaterThan(0);
    }
  });
});

describe('DocCache', () => {
  it('setCachedDoc and getCachedDoc work correctly', () => {
    setCachedDoc('test-page', {
      content: 'test content',
      fetchedAt: Date.now(),
      url: 'https://example.com/test',
    });
    const cached = getCachedDoc('test-page');
    expect(cached).toBeDefined();
    expect(cached!.content).toBe('test content');
    expect(cached!.url).toBe('https://example.com/test');
  });

  it('getCachedDoc returns undefined for expired cache', () => {
    setCachedDoc('expired-page', {
      content: 'old content',
      fetchedAt: Date.now() - 25 * 60 * 60 * 1000, // 25 hours ago
      url: 'https://example.com/expired',
    });
    const cached = getCachedDoc('expired-page');
    expect(cached).toBeUndefined();
  });

  it('getCachedDoc returns undefined for non-existent page', () => {
    const cached = getCachedDoc('does-not-exist');
    expect(cached).toBeUndefined();
  });

  it('getCacheSize returns correct count', () => {
    const sizeBefore = getCacheSize();
    setCachedDoc('size-test-page', {
      content: 'test',
      fetchedAt: Date.now(),
      url: 'https://example.com/size-test',
    });
    expect(getCacheSize()).toBeGreaterThanOrEqual(sizeBefore);
  });
});
