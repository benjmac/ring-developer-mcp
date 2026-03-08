/**
 * Tool: search_ring_docs
 *
 * Search Ring developer documentation using the local knowledge base
 * and optionally proxy to Ring's official Appstore Knowledge MCP server.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { RING_MCP_SERVER_URL } from './cache.js';
import { searchEndpoints, formatEndpoint } from '../../knowledge/api-endpoints.js';
import {
  WEBHOOK_EVENT_TYPES,
  formatWebhookSchema,
  formatWebhookSecurity,
} from '../../knowledge/webhook-schemas.js';
import { formatOAuthFlowGuide } from '../../knowledge/oauth-config.js';
import {
  formatCertificationChecklist,
  formatTestingGuide,
  formatPublishingGuide,
} from '../../knowledge/guides.js';

const inputSchema = {
  query: z
    .string()
    .describe(
      "Search query about Ring development (e.g., 'how to authenticate', 'webhook events', 'WebRTC streaming')"
    ),
  source: z
    .enum(['local', 'remote', 'both'])
    .default('local')
    .describe(
      "Search source: 'local' for built-in knowledge, 'remote' to proxy to Ring's MCP, 'both' for combined results"
    ),
};

function queryMatches(query: string, ...keywords: string[]): boolean {
  const words = query.split(/\s+/).filter(Boolean);
  return keywords.some((kw) => words.some((w) => w.includes(kw) || kw.includes(w)));
}

function searchLocalKnowledge(query: string): string {
  const sections: string[] = [];

  const matchingEndpoints = searchEndpoints(query);
  if (matchingEndpoints.length > 0) {
    sections.push('# API Endpoints\n\n' + matchingEndpoints.map(formatEndpoint).join('\n'));
  }

  const queryWords = query.split(/\s+/).filter(Boolean);
  const matchingWebhooks = WEBHOOK_EVENT_TYPES.filter((e) => {
    const typeLower = e.type.toLowerCase();
    const descLower = e.description.toLowerCase();
    return queryWords.some((word) => typeLower.includes(word) || descLower.includes(word));
  });
  if (matchingWebhooks.length > 0) {
    sections.push(matchingWebhooks.map(formatWebhookSchema).join('\n'));
  }

  if (queryMatches(query, 'oauth', 'auth', 'token', 'login')) {
    sections.push(formatOAuthFlowGuide());
  }
  if (queryMatches(query, 'certif', 'review', 'submit')) {
    sections.push(formatCertificationChecklist());
  }
  if (queryMatches(query, 'test', 'staging')) {
    sections.push(formatTestingGuide());
  }
  if (queryMatches(query, 'publish', 'deploy', 'rollout', 'monetiz')) {
    sections.push(formatPublishingGuide());
  }
  if (queryMatches(query, 'webhook', 'hmac', 'signature', 'security')) {
    sections.push(formatWebhookSecurity());
  }
  if (queryMatches(query, 'stream', 'video', 'webrtc', 'whep')) {
    const streamEndpoints = searchEndpoints('streaming');
    if (streamEndpoints.length > 0) {
      sections.push('# Video Streaming\n\n' + streamEndpoints.map(formatEndpoint).join('\n'));
    }
  }
  if (queryMatches(query, 'device', 'discover', 'camera', 'doorbell')) {
    const deviceEndpoints = searchEndpoints('device');
    if (deviceEndpoints.length > 0) {
      sections.push('# Devices\n\n' + deviceEndpoints.map(formatEndpoint).join('\n'));
    }
  }

  return sections.length > 0
    ? '## Local Knowledge Base Results\n\n' + sections.join('\n\n---\n\n')
    : '';
}

async function searchRemoteKnowledge(query: string): Promise<string> {
  try {
    const response = await fetch(RING_MCP_SERVER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'search_docs',
          arguments: { query, max_results: '5', min_confidence: '0.2' },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return `*Remote search unavailable (HTTP ${response.status}). Showing local results only.*`;
    }

    const result = await response.json();
    const content = result?.result?.content;
    if (content && Array.isArray(content) && content.length > 0) {
      return (
        '## Ring Official Knowledge Base Results\n\n' +
        content.map((c: Record<string, unknown>) => (c.text as string) || '').join('\n')
      );
    }
    return '*No remote results found.*';
  } catch {
    return (
      '*Remote Ring MCP server unreachable. Showing local results only. The server URL is: ' +
      RING_MCP_SERVER_URL +
      '*'
    );
  }
}

const schema = z.object(inputSchema);

export const searchDocsTool: ToolDefinition = {
  name: 'search_ring_docs',
  title: 'Search Ring Documentation',
  description:
    'Search Ring developer documentation. Queries the built-in knowledge base ' +
    "and optionally proxies to Ring's official Appstore Knowledge MCP server " +
    "for the latest information. Use source 'local' for offline access, " +
    "'remote' for latest docs, or 'both' for combined results.",
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const results: string[] = [];
      const query = input.query.toLowerCase();

      if (input.source === 'local' || input.source === 'both') {
        results.push(searchLocalKnowledge(query));
      }

      if (input.source === 'remote' || input.source === 'both') {
        const remoteResult = await searchRemoteKnowledge(input.query);
        if (remoteResult) results.push(remoteResult);
      }

      const combined = results.filter(Boolean).join('\n\n---\n\n');
      const text =
        combined ||
        `No results found for "${input.query}". Try different search terms or use source: "remote" to query Ring's official knowledge base.`;

      return { content: [{ type: 'text', text }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Search failed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
