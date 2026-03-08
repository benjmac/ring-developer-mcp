import { describe, it, expect } from 'vitest';
import { scaffoldProjectTool } from '../src/tools/codegen/scaffold-project.js';
import { generateOAuthTool } from '../src/tools/codegen/generate-oauth.js';
import { generateWebhookHandlerTool } from '../src/tools/codegen/generate-webhook-handler.js';
import { generateDeviceClientTool } from '../src/tools/codegen/generate-device-client.js';
import { generateStreamingClientTool } from '../src/tools/codegen/generate-streaming-client.js';
import { generateVideoProcessorTool } from '../src/tools/codegen/generate-video-processor.js';
import { generateEnvTemplateTool } from '../src/tools/codegen/generate-env-template.js';

describe('scaffold_ring_project', () => {
  it('generates Next.js scaffold by default', async () => {
    const result = await scaffoldProjectTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('Next.js');
    expect(text).toContain('app/');
    expect(text).toContain('route.ts');
    expect(text).toContain('npx create-next-app');
  });

  it('generates Express scaffold when requested', async () => {
    const result = await scaffoldProjectTool.handler({ framework: 'express' });
    const text = result.content[0].text;
    expect(text).toContain('Express');
    expect(text).toContain('src/');
    expect(text).toContain('routes/');
  });

  it('uses custom project name in scaffold', async () => {
    const result = await scaffoldProjectTool.handler({ project_name: 'my-ring-app' });
    const text = result.content[0].text;
    expect(text).toContain('my-ring-app');
  });

  it('Next.js scaffold includes required Ring-specific files', async () => {
    const result = await scaffoldProjectTool.handler({ framework: 'nextjs' });
    const text = result.content[0].text;
    expect(text).toContain('webhook');
    expect(text).toContain('devices');
    expect(text).toContain('stream');
    expect(text).toContain('.env.local');
  });

  it('Express scaffold includes middleware directory', async () => {
    const result = await scaffoldProjectTool.handler({ framework: 'express' });
    const text = result.content[0].text;
    expect(text).toContain('middleware/');
    expect(text).toContain('hmac-verify');
  });

  it('includes setup instructions', async () => {
    const result = await scaffoldProjectTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Setup Instructions');
    expect(text).toContain('npm');
  });

  it('includes key implementation notes about Ring constraints', async () => {
    const result = await scaffoldProjectTool.handler({ framework: 'nextjs' });
    const text = result.content[0].text;
    expect(text).toContain('100 requests/second');
    expect(text).toContain('HMAC-SHA256');
    expect(text).toContain('WHEP');
  });
});

describe('generate_ring_oauth', () => {
  it('generates OAuth module with all required components', async () => {
    const result = await generateOAuthTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('getAccessToken');
    expect(text).toContain('clearTokenCache');
    expect(text).toContain('OAUTH_TOKEN_URL');
    expect(text).toContain('https://oauth.ring.com/oauth/token');
  });

  it('generates self-contained code (no external imports from project)', async () => {
    const result = await generateOAuthTool.handler({});
    const text = result.content[0].text;
    // Should not import from any relative paths like ./lib or ./auth
    expect(text).not.toMatch(/from\s+["']\.\//);
  });

  it('includes environment variable documentation', async () => {
    const result = await generateOAuthTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('RING_CLIENT_ID');
    expect(text).toContain('RING_CLIENT_SECRET');
    expect(text).toContain('RING_REFRESH_TOKEN');
  });

  it('includes token caching and 60-second early refresh', async () => {
    const result = await generateOAuthTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('60');
    expect(text).toContain('tokenCache');
    expect(text).toContain('expiresAt');
  });

  it('includes security notes', async () => {
    const result = await generateOAuthTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Never expose');
    expect(text).toContain('client_secret');
  });

  it('includes usage example with Bearer token', async () => {
    const result = await generateOAuthTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Bearer');
    expect(text).toContain('Authorization');
  });
});

describe('generate_ring_webhook_handler', () => {
  it('generates Next.js handler by default', async () => {
    const result = await generateWebhookHandlerTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('NextRequest');
    expect(text).toContain('NextResponse');
    expect(text).toContain('app/api/webhook/route.ts');
  });

  it('generates Express handler', async () => {
    const result = await generateWebhookHandlerTool.handler({ framework: 'express' });
    const text = result.content[0].text;
    expect(text).toContain('express');
    expect(text).toContain('Router');
    expect(text).toContain('src/routes/webhook.ts');
  });

  it('generates standalone handler', async () => {
    const result = await generateWebhookHandlerTool.handler({ framework: 'standalone' });
    const text = result.content[0].text;
    expect(text).toContain('createServer');
    expect(text).toContain('IncomingMessage');
    expect(text).toContain('src/webhook-server.ts');
  });

  it('all frameworks include HMAC-SHA256 verification', async () => {
    for (const framework of ['nextjs', 'express', 'standalone'] as const) {
      const result = await generateWebhookHandlerTool.handler({ framework });
      const text = result.content[0].text;
      expect(text).toContain('verifyHmacSignature');
      expect(text).toContain('sha256=');
      expect(text).toContain('timingSafeEqual');
      expect(text).toContain('RING_HMAC_KEY');
    }
  });

  it('all frameworks include idempotency via request_id', async () => {
    for (const framework of ['nextjs', 'express', 'standalone'] as const) {
      const result = await generateWebhookHandlerTool.handler({ framework });
      const text = result.content[0].text;
      expect(text).toContain('request_id');
      expect(text).toContain('processedRequests');
      expect(text).toContain('already_processed');
    }
  });

  it('all frameworks include X-Signature header reference', async () => {
    for (const framework of ['nextjs', 'express', 'standalone'] as const) {
      const result = await generateWebhookHandlerTool.handler({ framework });
      const text = result.content[0].text;
      expect(text).toContain('x-signature');
    }
  });

  it('includes all 7 event types in feature list', async () => {
    const result = await generateWebhookHandlerTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('motion_detected');
    expect(text).toContain('person_detected');
    expect(text).toContain('button_press');
    expect(text).toContain('device_added');
    expect(text).toContain('device_removed');
    expect(text).toContain('device_online');
    expect(text).toContain('device_offline');
  });

  it('is self-contained (no relative imports)', async () => {
    const result = await generateWebhookHandlerTool.handler({});
    const text = result.content[0].text;
    // The generated code block should not import from relative project paths
    const codeBlock = text.split('```typescript')[1]?.split('```')[0] || '';
    expect(codeBlock).not.toMatch(/from\s+["']\.\//);
  });
});

describe('generate_ring_device_client', () => {
  it('generates device client with all API methods', async () => {
    const result = await generateDeviceClientTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('getDevices');
    expect(text).toContain('getDeviceStatus');
    expect(text).toContain('getDeviceCapabilities');
  });

  it('includes inline OAuth token management', async () => {
    const result = await generateDeviceClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('getAccessToken');
    expect(text).toContain('tokenCache');
    expect(text).toContain('OAUTH_TOKEN_URL');
  });

  it('uses JSON:API include parameter for efficient requests', async () => {
    const result = await generateDeviceClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('include=status,capabilities');
  });

  it('includes usage examples by default', async () => {
    const result = await generateDeviceClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Usage');
    expect(text).toContain('getDevices()');
    expect(text).toContain('getDeviceStatus');
  });

  it('excludes usage examples when include_examples is false', async () => {
    const result = await generateDeviceClientTool.handler({ include_examples: false });
    const text = result.content[0].text;
    expect(text).not.toContain('## Usage');
  });

  it('is self-contained', async () => {
    const result = await generateDeviceClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('RING_CLIENT_ID');
    expect(text).toContain('RING_CLIENT_SECRET');
    expect(text).toContain('RING_REFRESH_TOKEN');
  });
});

describe('generate_ring_streaming_client', () => {
  it('generates WHEP streaming client', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('startStream');
    expect(text).toContain('stopStream');
    expect(text).toContain('WHEP');
  });

  it('includes SDP exchange documentation', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('application/sdp');
    expect(text).toContain('sdpOffer');
    expect(text).toContain('sdpAnswer');
  });

  it('documents stream duration limits', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('30-second');
    expect(text).toContain('60-second');
    expect(text).toContain('Battery');
    expect(text).toContain('Line-powered');
  });

  it('includes session cleanup via DELETE', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('DELETE');
    expect(text).toContain('sessionUrl');
    expect(text).toContain('stopStream');
  });

  it('includes architecture diagram', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('Browser');
    expect(text).toContain('Your Server');
    expect(text).toContain('Ring API');
  });

  it('includes inline OAuth token management', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('getAccessToken');
    expect(text).toContain('tokenCache');
  });

  it('includes browser WebRTC example', async () => {
    const result = await generateStreamingClientTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('RTCPeerConnection');
    expect(text).toContain('stun');
    expect(text).toContain('createOffer');
  });
});

describe('generate_ring_video_processor', () => {
  it('generates video processor with interface and example', async () => {
    const result = await generateVideoProcessorTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('VideoProcessor');
    expect(text).toContain('ProcessorResult');
    expect(text).toContain('BoundingBox');
    expect(text).toContain('MotionDeltaProcessor');
  });

  it('uses custom processor name', async () => {
    const result = await generateVideoProcessorTool.handler({
      processor_name: 'FaceDetector',
      processor_id: 'face-detector',
      description: 'Detects faces in video frames',
    });
    const text = result.content[0].text;
    expect(text).toContain('FaceDetector');
    expect(text).toContain('face-detector');
    expect(text).toContain('Detects faces in video frames');
  });

  it('generates custom processor scaffold', async () => {
    const result = await generateVideoProcessorTool.handler({
      processor_name: 'MyProcessor',
      processor_id: 'my-processor',
    });
    const text = result.content[0].text;
    expect(text).toContain('class MyProcessor implements VideoProcessor');
    expect(text).toContain('id = "my-processor"');
  });

  it('includes processor registry code', async () => {
    const result = await generateVideoProcessorTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('getProcessors');
    expect(text).toContain('getEnabledProcessors');
    expect(text).toContain('setEnabled');
  });

  it('includes architecture notes', async () => {
    const result = await generateVideoProcessorTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('configurable FPS');
    expect(text).toContain('lifecycle');
  });
});

describe('generate_ring_env_template', () => {
  it('generates base env template with all common variables', async () => {
    const result = await generateEnvTemplateTool.handler({});
    const text = result.content[0].text;
    expect(result.isError).toBeUndefined();
    expect(text).toContain('RING_CLIENT_ID');
    expect(text).toContain('RING_CLIENT_SECRET');
    expect(text).toContain('RING_REFRESH_TOKEN');
    expect(text).toContain('RING_HMAC_KEY');
    expect(text).toContain('RING_API_BASE');
    expect(text).toContain('https://api.amazonvision.com');
  });

  it('includes Next.js-specific variables for nextjs framework', async () => {
    const result = await generateEnvTemplateTool.handler({ framework: 'nextjs' });
    const text = result.content[0].text;
    expect(text).toContain('NEXT_PUBLIC_');
    expect(text).toContain('.env.local');
  });

  it('includes server-specific variables for express framework', async () => {
    const result = await generateEnvTemplateTool.handler({ framework: 'express' });
    const text = result.content[0].text;
    expect(text).toContain('PORT=3000');
    expect(text).toContain('NODE_ENV=development');
  });

  it('includes server-specific variables for standalone framework', async () => {
    const result = await generateEnvTemplateTool.handler({ framework: 'standalone' });
    const text = result.content[0].text;
    expect(text).toContain('PORT=3000');
    expect(text).toContain('NODE_ENV=development');
  });

  it('includes security reminders', async () => {
    const result = await generateEnvTemplateTool.handler({});
    const text = result.content[0].text;
    expect(text).toContain('NEVER');
    expect(text).toContain('.gitignore');
    expect(text).toContain('version control');
  });

  it('does not include actual credentials', async () => {
    const result = await generateEnvTemplateTool.handler({});
    const text = result.content[0].text;
    // Env values should be empty or placeholder, not real secrets
    expect(text).not.toMatch(/RING_CLIENT_ID=[a-zA-Z0-9]{10,}/);
    expect(text).not.toMatch(/RING_CLIENT_SECRET=[a-zA-Z0-9]{10,}/);
  });
});
