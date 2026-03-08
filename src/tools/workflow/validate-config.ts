/**
 * Tool: validate_ring_config
 *
 * Validate Ring application configuration for certification readiness.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';

const inputSchema = {
  config: z
    .object({
      client_id: z.string().optional(),
      client_secret: z.string().optional(),
      hmac_key: z.string().optional(),
      refresh_token: z.string().optional(),
      webhook_url: z.string().optional(),
      token_exchange_url: z.string().optional(),
      account_link_url: z.string().optional(),
      app_homepage_url: z.string().optional(),
      app_name: z.string().optional(),
      app_description: z.string().optional(),
      privacy_policy_url: z.string().optional(),
      terms_of_service_url: z.string().optional(),
      support_email: z.string().optional(),
    })
    .describe('Ring application configuration to validate'),
};

const schema = z.object(inputSchema);

export const validateConfigTool: ToolDefinition = {
  name: 'validate_ring_config',
  title: 'Validate Ring Configuration',
  description:
    'Validate your Ring application configuration for certification readiness. ' +
    'Checks credentials (client_id, client_secret, HMAC key, refresh_token), ' +
    'endpoint URLs (HTTPS requirement), and app metadata (privacy policy, ' +
    'terms of service, support email). Returns a detailed report with issues ' +
    'and warnings categorized by severity.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const issues: string[] = [];
      const warnings: string[] = [];
      const passed: string[] = [];
      const config = input.config;

      // Credential checks
      if (!config.client_id) {
        issues.push('[MISSING] client_id — required from Ring Developer Portal');
      } else {
        passed.push('[OK] client_id is set');
      }

      if (!config.client_secret) {
        issues.push('[MISSING] client_secret — required from Ring Developer Portal');
      } else {
        passed.push('[OK] client_secret is set');
      }

      if (!config.hmac_key) {
        issues.push('[MISSING] hmac_key — required for webhook signature verification');
      } else {
        passed.push('[OK] hmac_key is set');
      }

      if (!config.refresh_token) {
        issues.push('[MISSING] refresh_token — required for API access');
      } else {
        passed.push('[OK] refresh_token is set');
      }

      // Endpoint URL checks
      const urlFields = [
        { key: 'webhook_url', name: 'Webhook URL' },
        { key: 'token_exchange_url', name: 'Token Exchange URL' },
        { key: 'account_link_url', name: 'Account Link URL' },
        { key: 'app_homepage_url', name: 'App Homepage URL' },
      ] as const;

      for (const field of urlFields) {
        const value = config[field.key];
        if (!value) {
          issues.push(`[MISSING] ${field.name} — required for Ring certification`);
        } else {
          if (!value.startsWith('https://')) {
            issues.push(`[ERROR] ${field.name} must use HTTPS — got: ${value}`);
          } else {
            try {
              new URL(value);
              passed.push(`[OK] ${field.name}: ${value}`);
            } catch {
              issues.push(`[ERROR] ${field.name} is not a valid URL — got: ${value}`);
            }
          }
        }
      }

      // Interdependency checks
      if (config.webhook_url && !config.hmac_key) {
        issues.push(
          '[ERROR] hmac_key is required when webhook_url is configured — webhooks use HMAC-SHA256 verification'
        );
      }
      if (config.webhook_url && !config.token_exchange_url) {
        warnings.push(
          '[WARN] webhook_url is set but token_exchange_url is missing — both are typically required together'
        );
      }

      // App metadata checks
      if (!config.app_name) {
        warnings.push('[WARN] app_name not set');
      }
      if (config.app_description && config.app_description.length > 160) {
        warnings.push(
          `[WARN] app_description exceeds 160 chars (${config.app_description.length})`
        );
      }
      if (!config.privacy_policy_url) {
        issues.push('[MISSING] privacy_policy_url — required for certification');
      } else if (!config.privacy_policy_url.startsWith('https://')) {
        issues.push('[ERROR] privacy_policy_url must use HTTPS');
      }
      if (!config.terms_of_service_url) {
        issues.push('[MISSING] terms_of_service_url — required for certification');
      } else if (!config.terms_of_service_url.startsWith('https://')) {
        issues.push('[ERROR] terms_of_service_url must use HTTPS');
      }
      if (!config.support_email) {
        warnings.push('[WARN] support_email not set — required for certification');
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.support_email)) {
        issues.push('[ERROR] support_email is not a valid email address');
      }

      // Build report
      const lines: string[] = ['# Ring Configuration Validation Report\n'];

      if (issues.length === 0 && warnings.length === 0) {
        lines.push('## Result: ALL CHECKS PASSED\n');
      } else if (issues.length > 0) {
        lines.push(`## Result: ${issues.length} ISSUE(S) FOUND\n`);
      } else {
        lines.push(`## Result: PASSED WITH ${warnings.length} WARNING(S)\n`);
      }

      if (passed.length > 0) {
        lines.push('### Passed');
        lines.push(...passed.map((p) => `- ${p}`));
        lines.push('');
      }
      if (issues.length > 0) {
        lines.push('### Issues (Must Fix)');
        lines.push(...issues.map((i) => `- ${i}`));
        lines.push('');
      }
      if (warnings.length > 0) {
        lines.push('### Warnings');
        lines.push(...warnings.map((w) => `- ${w}`));
        lines.push('');
      }

      return { content: [{ type: 'text', text: lines.join('\n') }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Validation failed: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
