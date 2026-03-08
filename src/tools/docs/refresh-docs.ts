/**
 * Tool: refresh_ring_docs
 *
 * Fetch the latest Ring developer documentation from the official portal
 * and update the local cache.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { RING_DOCS_URLS, RING_MCP_SERVER_URL, setCachedDoc, getCacheSize } from './cache.js';

const inputSchema = {
  page: z
    .enum([
      'all',
      'get-started',
      'develop',
      'api-docs',
      'configure',
      'test',
      'certify',
      'publish',
      'ring-mcp',
    ])
    .default('all')
    .describe("Which documentation page to refresh, or 'all' to refresh everything"),
};

const schema = z.object(inputSchema);

export const refreshDocsTool: ToolDefinition = {
  name: 'refresh_ring_docs',
  title: 'Refresh Ring Documentation',
  description:
    'Fetch the latest Ring developer documentation from the official portal ' +
    'and update the local cache. Use this when documentation may have changed ' +
    'or for the most current information. Refreshes individual pages or all ' +
    '8 official Ring documentation pages at once.',
  inputSchema,
  annotations: { readOnlyHint: false, idempotentHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const pagesToRefresh =
        input.page === 'all' ? RING_DOCS_URLS : RING_DOCS_URLS.filter((d) => d.id === input.page);

      if (pagesToRefresh.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `Unknown page: ${input.page}. Available pages: ${RING_DOCS_URLS.map((d) => d.id).join(', ')}`,
            },
          ],
          isError: true,
        };
      }

      const results: string[] = [];

      for (const page of pagesToRefresh) {
        try {
          const response = await fetch(page.url, {
            signal: AbortSignal.timeout(15_000),
            headers: {
              'User-Agent': 'RingDeveloperMCP/1.0',
              Accept: 'text/html,application/xhtml+xml',
            },
          });

          if (response.ok) {
            const html = await response.text();
            const textContent = html
              .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
              .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 50_000);

            setCachedDoc(page.id, {
              content: textContent,
              fetchedAt: Date.now(),
              url: page.url,
            });
            results.push(`[OK] ${page.title} (${page.url})`);
          } else {
            results.push(`[FAILED] ${page.title}: HTTP ${response.status}`);
          }
        } catch (error) {
          const msg = error instanceof Error ? error.message : 'Unknown error';
          results.push(`[ERROR] ${page.title}: ${msg}`);
        }
      }

      const summary = [
        '# Documentation Refresh Results\n',
        ...results,
        '',
        `Cache now contains ${getCacheSize()} pages.`,
        "Use search_ring_docs with source: 'local' to search the updated knowledge base.",
        '',
        "**Tip:** Ring's official MCP server provides the most up-to-date documentation.",
        `Configure it in your IDE: ${RING_MCP_SERVER_URL}`,
      ];

      return { content: [{ type: 'text', text: summary.join('\n') }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Refresh failed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
