/**
 * Shared documentation cache for docs tools.
 */

export interface DocCache {
  content: string;
  fetchedAt: number;
  url: string;
}

const docsCache = new Map<string, DocCache>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export const RING_DOCS_URLS = [
  {
    id: 'get-started',
    url: 'https://developer.amazon.com/docs/ring/get-started.html',
    title: 'Getting Started',
  },
  {
    id: 'develop',
    url: 'https://developer.amazon.com/docs/ring/develop.html',
    title: 'Development Guide',
  },
  {
    id: 'api-docs',
    url: 'https://developer.amazon.com/docs/ring/api-documentation.html',
    title: 'API Documentation',
  },
  {
    id: 'configure',
    url: 'https://developer.amazon.com/docs/ring/configure.html',
    title: 'Configuration Guide',
  },
  { id: 'test', url: 'https://developer.amazon.com/docs/ring/test.html', title: 'Testing Guide' },
  {
    id: 'certify',
    url: 'https://developer.amazon.com/docs/ring/certify.html',
    title: 'Certification Guide',
  },
  {
    id: 'publish',
    url: 'https://developer.amazon.com/docs/ring/publish.html',
    title: 'Publishing Guide',
  },
  {
    id: 'ring-mcp',
    url: 'https://developer.amazon.com/docs/ring/ring-mcp.html',
    title: 'Ring MCP Server',
  },
] as const;

export const RING_MCP_SERVER_URL = 'https://knowledge.appstore-mcp.ring.amazon.dev/mcp';

export function getCachedDoc(pageId: string): DocCache | undefined {
  const cached = docsCache.get(pageId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }
  return undefined;
}

export function setCachedDoc(pageId: string, doc: DocCache): void {
  docsCache.set(pageId, doc);
}

export function getCacheSize(): number {
  return docsCache.size;
}
