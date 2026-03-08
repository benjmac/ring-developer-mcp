/**
 * Code generation templates for Ring integrations.
 * Each template is a function that returns complete, production-ready code.
 */

export interface TemplateOptions {
  framework?: 'nextjs' | 'express' | 'standalone';
  language?: 'typescript' | 'javascript';
  projectName?: string;
}

export function generateOAuthModule(opts: TemplateOptions = {}): string {
  return `/**
 * Ring OAuth 2.0 Token Management
 *
 * Handles access token caching, refresh, and rotation.
 * Access tokens are cached in memory and refreshed before expiration.
 *
 * Required environment variables:
 *   RING_CLIENT_ID     - From Ring Developer Portal
 *   RING_CLIENT_SECRET  - From Ring Developer Portal (keep secret!)
 *   RING_REFRESH_TOKEN  - Obtained during OAuth account linking
 */

const OAUTH_TOKEN_URL = "https://oauth.ring.com/oauth/token";

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

let tokenCache: TokenCache | null = null;

/**
 * Get a valid access token, refreshing if needed.
 * Tokens are cached and refreshed 60 seconds before expiration.
 */
export async function getAccessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.accessToken;
  }

  const clientId = process.env.RING_CLIENT_ID;
  const clientSecret = process.env.RING_CLIENT_SECRET;
  const refreshToken = process.env.RING_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Ring OAuth credentials. Set RING_CLIENT_ID, RING_CLIENT_SECRET, and RING_REFRESH_TOKEN."
    );
  }

  const params = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(\`Token refresh failed (\${response.status}): \${errorBody}\`);
  }

  const data = await response.json();
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000,
  };

  return data.access_token;
}

/**
 * Clear the token cache (useful for testing or forced re-auth).
 */
export function clearTokenCache(): void {
  tokenCache = null;
}
`;
}

export function generateWebhookHandler(opts: TemplateOptions = {}): string {
  const framework = opts.framework || 'nextjs';

  if (framework === 'nextjs') {
    return generateNextjsWebhookHandler();
  } else if (framework === 'express') {
    return generateExpressWebhookHandler();
  }
  return generateStandaloneWebhookHandler();
}

function generateNextjsWebhookHandler(): string {
  return `import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

/**
 * Ring Webhook Handler (Next.js App Router)
 *
 * Receives webhook events from Ring and processes them.
 * Implements HMAC-SHA256 signature verification and idempotency.
 *
 * Required environment variables:
 *   RING_HMAC_KEY        - HMAC signing key from Ring Developer Portal
 */

// Track processed requests for idempotency
const processedRequests = new Set<string>();
const MAX_PROCESSED = 10_000;

/**
 * Verify HMAC-SHA256 webhook signature.
 */
function verifyHmacSignature(payload: string, signatureHeader: string): boolean {
  const hmacKey = process.env.RING_HMAC_KEY;
  if (!hmacKey) return false;

  const signature = signatureHeader.replace("sha256=", "");
  const expected = crypto
    .createHmac("sha256", hmacKey)
    .update(payload)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expected, "hex")
  );
}

export async function POST(request: NextRequest) {
  try {
    // --- HMAC Signature Verification ---
    // Ring uses HMAC-SHA256 with the X-Signature header (format: sha256=<hex>).
    const rawBody = await request.text();
    const signature = request.headers.get("x-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing signature" }, { status: 403 });
    }

    if (!verifyHmacSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    const body = JSON.parse(rawBody);

    // --- Idempotency Check ---
    const requestId = body?.meta?.request_id;
    if (requestId) {
      if (processedRequests.has(requestId)) {
        return NextResponse.json({
          status: "already_processed",
          request_id: requestId,
        });
      }
      processedRequests.add(requestId);
      if (processedRequests.size > MAX_PROCESSED) {
        const toDelete = Array.from(processedRequests).slice(0, 1000);
        toDelete.forEach((id) => processedRequests.delete(id));
      }
    }

    // --- Process Event ---
    const event = normalizeEvent(body);
    await handleEvent(event);

    return NextResponse.json({
      status: "processed",
      event_id: event.event_id,
    });
  } catch (error) {
    console.error("[Ring Webhook] Error:", error);
    return NextResponse.json(
      { error: "Processing failed" },
      { status: 500 }
    );
  }
}

interface NormalizedEvent {
  event_id: string;
  event_type: string;
  timestamp: string;
  device_id: string;
  confidence: number | null;
  bounding_box: { x: number; y: number; width: number; height: number } | null;
  thumbnail_url: string | null;
  metadata: {
    ring_version?: string;
    ring_time?: string;
    request_id?: string;
    source_type?: string;
    device_link?: string;
  };
  raw: unknown;
}

function normalizeEvent(body: any): NormalizedEvent {
  const { meta, data } = body;
  return {
    event_id: data.id,
    event_type: data.type,
    timestamp:
      typeof data.attributes.timestamp === "number"
        ? new Date(data.attributes.timestamp).toISOString()
        : data.attributes.timestamp || meta.time,
    device_id: data.attributes.source,
    confidence: data.attributes.confidence ?? null,
    bounding_box: data.attributes.bounding_box ?? null,
    thumbnail_url: data.attributes.thumbnail_url ?? null,
    metadata: {
      ring_version: meta.version,
      ring_time: meta.time,
      request_id: meta.request_id,
      source_type: data.attributes.source_type,
      device_link: data.relationships?.devices?.links?.self,
    },
    raw: body,
  };
}

async function handleEvent(event: NormalizedEvent): Promise<void> {
  // TODO: Implement your event handling logic here.
  // Examples:
  //   - Store event in database
  //   - Trigger automations (lights, recordings)
  //   - Send push notifications
  //   - Broadcast via SSE/WebSocket to dashboards
  console.log(\`[Ring Event] \${event.event_type} from \${event.device_id}\`);
}
`;
}

function generateExpressWebhookHandler(): string {
  return `import express from "express";
import crypto from "crypto";

/**
 * Ring Webhook Handler (Express)
 *
 * Receives webhook events from Ring and processes them.
 * Implements HMAC-SHA256 signature verification and idempotency.
 */

const router = express.Router();

const processedRequests = new Set<string>();
const MAX_PROCESSED = 10_000;

function verifyHmacSignature(payload: string, signatureHeader: string): boolean {
  const hmacKey = process.env.RING_HMAC_KEY;
  if (!hmacKey) return false;

  const signature = signatureHeader.replace("sha256=", "");
  const expected = crypto
    .createHmac("sha256", hmacKey)
    .update(payload)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expected, "hex")
  );
}

// Use raw body parser for signature verification
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    try {
      // --- HMAC Verification ---
      // Ring uses HMAC-SHA256 with the X-Signature header (format: sha256=<hex>).
      const rawBody = req.body.toString();
      const signature = req.headers["x-signature"] as string | undefined;

      if (!signature) {
        return res.status(403).json({ error: "Missing signature" });
      }

      if (!verifyHmacSignature(rawBody, signature)) {
        return res.status(403).json({ error: "Invalid signature" });
      }

      const body = JSON.parse(rawBody);

      // --- Idempotency ---
      const requestId = body?.meta?.request_id;
      if (requestId) {
        if (processedRequests.has(requestId)) {
          return res.json({ status: "already_processed", request_id: requestId });
        }
        processedRequests.add(requestId);
        if (processedRequests.size > MAX_PROCESSED) {
          const toDelete = Array.from(processedRequests).slice(0, 1000);
          toDelete.forEach((id) => processedRequests.delete(id));
        }
      }

      // --- Process Event ---
      const event = {
        event_id: body.data.id,
        event_type: body.data.type,
        device_id: body.data.attributes.source,
        timestamp: body.meta.time,
      };

      console.log(\`[Ring Event] \${event.event_type} from \${event.device_id}\`);

      // TODO: Add your event handling logic here

      res.json({ status: "processed", event_id: event.event_id });
    } catch (error) {
      console.error("[Ring Webhook] Error:", error);
      res.status(500).json({ error: "Processing failed" });
    }
  }
);

export default router;
`;
}

function generateStandaloneWebhookHandler(): string {
  return `import { createServer, IncomingMessage, ServerResponse } from "http";
import crypto from "crypto";

/**
 * Ring Webhook Handler (Standalone Node.js)
 *
 * Simple HTTP server for receiving Ring webhook events.
 * For production, use behind a reverse proxy with HTTPS.
 */

const PORT = parseInt(process.env.PORT || "3000", 10);
const processedRequests = new Set<string>();

function verifyHmacSignature(payload: string, signatureHeader: string): boolean {
  const hmacKey = process.env.RING_HMAC_KEY;
  if (!hmacKey) return false;

  const signature = signatureHeader.replace("sha256=", "");
  const expected = crypto
    .createHmac("sha256", hmacKey)
    .update(payload)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expected, "hex")
  );
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  if (req.method !== "POST" || req.url !== "/webhook") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  try {
    const rawBody = await readBody(req);
    // Ring uses HMAC-SHA256 with the X-Signature header (format: sha256=<hex>).
    const signature = req.headers["x-signature"] as string | undefined;
    if (!signature) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Missing signature" }));
      return;
    }
    if (!verifyHmacSignature(rawBody, signature)) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid signature" }));
      return;
    }

    const body = JSON.parse(rawBody);
    const requestId = body?.meta?.request_id;
    if (requestId && processedRequests.has(requestId)) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "already_processed" }));
      return;
    }
    if (requestId) processedRequests.add(requestId);

    console.log(\`[Ring Event] \${body.data.type} from \${body.data.attributes.source}\`);

    // TODO: Add your event handling logic here

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "processed", event_id: body.data.id }));
  } catch (error) {
    console.error("[Ring Webhook] Error:", error);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Processing failed" }));
  }
});

server.listen(PORT, () => {
  console.log(\`Ring webhook server listening on port \${PORT}\`);
});
`;
}

export function generateDeviceClient(): string {
  return `/**
 * Ring Device API Client
 *
 * Self-contained module for device discovery, status monitoring,
 * and capability inspection. Includes its own OAuth token management.
 *
 * Required environment variables:
 *   RING_CLIENT_ID      - From Ring Developer Portal
 *   RING_CLIENT_SECRET   - From Ring Developer Portal
 *   RING_REFRESH_TOKEN   - Obtained during OAuth account linking
 */

const OAUTH_TOKEN_URL = "https://oauth.ring.com/oauth/token";
const API_BASE = process.env.RING_API_BASE || "https://api.amazonvision.com";

// --- Inline OAuth Token Management ---
let tokenCache: { accessToken: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.accessToken;
  }

  const clientId = process.env.RING_CLIENT_ID;
  const clientSecret = process.env.RING_CLIENT_SECRET;
  const refreshToken = process.env.RING_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Ring OAuth credentials. Set RING_CLIENT_ID, RING_CLIENT_SECRET, and RING_REFRESH_TOKEN."
    );
  }

  const params = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(\`Token refresh failed (\${response.status}): \${errorBody}\`);
  }

  const data = await response.json();
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000,
  };

  return data.access_token;
}

interface RingDevice {
  id: string;
  type: string;
  name: string;
  deviceType: string;
  online: boolean;
  capabilities: Record<string, boolean>;
}

/**
 * Fetch all devices the user has authorized access to.
 * Uses the 'include' parameter to fetch status and capabilities in one request.
 */
export async function getDevices(): Promise<RingDevice[]> {
  const token = await getAccessToken();

  const response = await fetch(
    \`\${API_BASE}/v1/devices?include=status,capabilities\`,
    {
      headers: { Authorization: \`Bearer \${token}\` },
    }
  );

  if (!response.ok) {
    throw new Error(\`Failed to fetch devices: \${response.status}\`);
  }

  const json = await response.json();
  const included = json.included || [];

  return json.data.map((device: any) => {
    const statusRef = device.relationships?.status?.data;
    const capsRef = device.relationships?.capabilities?.data;

    const status = statusRef
      ? included.find((i: any) => i.id === statusRef.id && i.type === statusRef.type)
      : null;
    const capabilities = capsRef
      ? included.find((i: any) => i.id === capsRef.id && i.type === capsRef.type)
      : null;

    return {
      id: device.id,
      type: device.type,
      name: device.attributes.name,
      deviceType: device.attributes.device_type,
      online: status?.attributes?.online ?? false,
      capabilities: capabilities?.attributes ?? {},
    };
  });
}

/**
 * Get status for a specific device.
 */
export async function getDeviceStatus(deviceId: string): Promise<{ online: boolean }> {
  const token = await getAccessToken();

  const response = await fetch(
    \`\${API_BASE}/v1/devices/\${encodeURIComponent(deviceId)}/status\`,
    {
      headers: { Authorization: \`Bearer \${token}\` },
    }
  );

  if (!response.ok) {
    throw new Error(\`Failed to fetch device status: \${response.status}\`);
  }

  const json = await response.json();
  return { online: json.data?.attributes?.online ?? false };
}

/**
 * Get capabilities for a specific device.
 */
export async function getDeviceCapabilities(
  deviceId: string
): Promise<Record<string, boolean>> {
  const token = await getAccessToken();

  const response = await fetch(
    \`\${API_BASE}/v1/devices/\${encodeURIComponent(deviceId)}/capabilities\`,
    {
      headers: { Authorization: \`Bearer \${token}\` },
    }
  );

  if (!response.ok) {
    throw new Error(\`Failed to fetch capabilities: \${response.status}\`);
  }

  const json = await response.json();
  return json.data?.attributes ?? {};
}
`;
}

export function generateStreamingClient(): string {
  return `/**
 * Ring WebRTC/WHEP Streaming Client
 *
 * Self-contained module for managing live video streaming sessions
 * using the WHEP protocol. Includes its own OAuth token management.
 *
 * Required environment variables:
 *   RING_CLIENT_ID      - From Ring Developer Portal
 *   RING_CLIENT_SECRET   - From Ring Developer Portal
 *   RING_REFRESH_TOKEN   - Obtained during OAuth account linking
 *
 * Notes:
 *   - Battery-powered devices: max 30-second streams
 *   - Line-powered devices: max 60-second streams
 *   - Always clean up sessions to free device resources
 */

const OAUTH_TOKEN_URL = "https://oauth.ring.com/oauth/token";
const API_BASE = process.env.RING_API_BASE || "https://api.amazonvision.com";

// --- Inline OAuth Token Management ---
let tokenCache: { accessToken: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.accessToken;
  }

  const clientId = process.env.RING_CLIENT_ID;
  const clientSecret = process.env.RING_CLIENT_SECRET;
  const refreshToken = process.env.RING_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Ring OAuth credentials. Set RING_CLIENT_ID, RING_CLIENT_SECRET, and RING_REFRESH_TOKEN."
    );
  }

  const params = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(\`Token refresh failed (\${response.status}): \${errorBody}\`);
  }

  const data = await response.json();
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000,
  };

  return data.access_token;
}

interface StreamSession {
  sdpAnswer: string;
  sessionUrl: string;
}

/**
 * Start a WHEP streaming session.
 * Send an SDP offer and receive an SDP answer.
 *
 * @param deviceId - The Ring device ID to stream from
 * @param sdpOffer - The SDP offer string from RTCPeerConnection.createOffer()
 * @returns SDP answer and session URL for cleanup
 */
export async function startStream(
  deviceId: string,
  sdpOffer: string
): Promise<StreamSession> {
  const token = await getAccessToken();
  const url = \`\${API_BASE}/v1/devices/\${encodeURIComponent(deviceId)}/media/streaming/whep/sessions\`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${token}\`,
      "Content-Type": "application/sdp",
    },
    body: sdpOffer,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(\`WHEP stream failed (\${response.status}): \${error}\`);
  }

  const sdpAnswer = await response.text();
  const sessionUrl = response.headers.get("Location");

  if (!sessionUrl) {
    throw new Error("No session URL returned in Location header");
  }

  return { sdpAnswer, sessionUrl };
}

/**
 * Close an active streaming session.
 * Always call this when done streaming to free device resources.
 *
 * @param sessionUrl - The session URL from startStream()
 */
export async function stopStream(sessionUrl: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(sessionUrl, {
    method: "DELETE",
    headers: { Authorization: \`Bearer \${token}\` },
  });

  if (!response.ok) {
    console.warn(\`Failed to close stream session: \${response.status}\`);
  }
}

/**
 * Example: Browser-side WebRTC setup (React/Next.js)
 *
 * This is a reference for how to use the streaming client
 * from a frontend application through a backend proxy.
 */
export const BROWSER_WEBRTC_EXAMPLE = \`
// Frontend code — call your backend API that wraps startStream/stopStream

async function connectToCamera(deviceId: string, videoElement: HTMLVideoElement) {
  const pc = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  });

  // Add transceivers
  pc.addTransceiver("audio", { direction: "sendrecv" });
  pc.addTransceiver("video", { direction: "recvonly" });

  // Handle incoming media
  pc.ontrack = (event) => {
    if (event.streams[0]) {
      videoElement.srcObject = event.streams[0];
    }
  };

  // Create and set local offer
  const offer = await pc.createOffer({
    offerToReceiveVideo: true,
    offerToReceiveAudio: true,
  });
  await pc.setLocalDescription(offer);

  // Wait for ICE gathering to complete
  await new Promise<void>((resolve) => {
    if (pc.iceGatheringState === "complete") return resolve();
    const timeout = setTimeout(resolve, 3000);
    pc.onicegatheringstatechange = () => {
      if (pc.iceGatheringState === "complete") {
        clearTimeout(timeout);
        resolve();
      }
    };
  });

  // Send offer to your backend proxy
  const response = await fetch("/api/ring/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sdpOffer: pc.localDescription!.sdp, deviceId }),
  });

  const { sdpAnswer, sessionUrl } = await response.json();
  await pc.setRemoteDescription({ type: "answer", sdp: sdpAnswer });

  // Return cleanup function
  return async () => {
    pc.close();
    videoElement.srcObject = null;
    await fetch("/api/ring/stream", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionUrl }),
    });
  };
}
\`;
`;
}

export function generateVideoProcessor(): string {
  return `/**
 * Video Processor Plugin Interface
 *
 * Create custom processors that analyze live Ring camera feeds.
 * Processors run on each video frame and can return detection results,
 * bounding boxes, and metrics for display.
 *
 * Usage:
 *   1. Implement the VideoProcessor interface
 *   2. Register with processorRegistry.register(new MyProcessor())
 *   3. Enable from UI or call processorRegistry.setEnabled('id', true)
 */

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  confidence?: number;
  color?: string;
}

export interface ProcessorResult {
  id: string;
  processorId: string;
  timestamp: number;
  boundingBoxes?: BoundingBox[];
  data?: Record<string, any>;
  message?: string;
}

export interface VideoProcessor {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  init?(): Promise<void>;
  process(
    frame: ImageData,
    canvas: HTMLCanvasElement,
    video: HTMLVideoElement
  ): Promise<ProcessorResult | null>;
  destroy?(): Promise<void>;
}

// --- Example: Motion Delta Processor ---

export class MotionDeltaProcessor implements VideoProcessor {
  id = "motion-delta";
  name = "Motion Delta";
  description = "Detects frame-to-frame pixel changes to identify motion regions";
  enabled = false;

  private previousFrame: Uint8ClampedArray | null = null;
  private readonly threshold = 30;

  async process(
    frame: ImageData,
    _canvas: HTMLCanvasElement,
    _video: HTMLVideoElement
  ): Promise<ProcessorResult | null> {
    if (!this.previousFrame) {
      this.previousFrame = new Uint8ClampedArray(frame.data);
      return null;
    }

    let changedPixels = 0;
    const totalPixels = frame.width * frame.height;

    for (let i = 0; i < frame.data.length; i += 4) {
      const diff =
        Math.abs(frame.data[i] - this.previousFrame[i]) +
        Math.abs(frame.data[i + 1] - this.previousFrame[i + 1]) +
        Math.abs(frame.data[i + 2] - this.previousFrame[i + 2]);

      if (diff > this.threshold * 3) changedPixels++;
    }

    this.previousFrame = new Uint8ClampedArray(frame.data);
    const motionPercentage = (changedPixels / totalPixels) * 100;

    return {
      id: \`motion-\${Date.now()}\`,
      processorId: this.id,
      timestamp: Date.now(),
      data: {
        motionPercentage: motionPercentage.toFixed(2) + "%",
        changedPixels,
        totalPixels,
      },
      message: motionPercentage > 5 ? "Motion detected!" : "No significant motion",
    };
  }

  async destroy() {
    this.previousFrame = null;
  }
}
`;
}

export function generateProjectScaffold(opts: TemplateOptions = {}): string {
  const framework = opts.framework || 'nextjs';
  const name = opts.projectName || 'ring-integration';

  if (framework === 'nextjs') {
    return generateNextjsScaffold(name);
  }
  return generateExpressScaffold(name);
}

function generateNextjsScaffold(name: string): string {
  return `# ${name} - Ring Integration (Next.js)

## Project Structure

\`\`\`
${name}/
├── app/
│   ├── layout.tsx                    # Root layout
│   ├── page.tsx                      # Main dashboard
│   ├── api/
│   │   ├── ring/
│   │   │   ├── devices/route.ts      # GET /api/ring/devices
│   │   │   ├── stream/route.ts       # POST/DELETE /api/ring/stream
│   │   │   ├── token/route.ts        # GET /api/ring/token
│   │   │   └── events/route.ts       # GET /api/ring/events
│   │   └── webhook/
│   │       └── route.ts              # POST /api/webhook (Ring webhooks)
│   ├── components/
│   │   ├── DeviceList.tsx            # Device discovery UI
│   │   ├── StreamViewer.tsx          # WebRTC video player
│   │   └── EventFeed.tsx             # Webhook event display
│   └── hooks/
│       ├── useWebRTCStream.ts        # WebRTC connection management
│       └── useEventStream.ts         # SSE with auto-reconnect
├── lib/
│   ├── auth.ts                       # OAuth token management
│   ├── devices.ts                    # Device API client
│   ├── streaming.ts                  # WHEP streaming client
│   └── schemas/
│       └── webhook.ts                # Zod webhook validation
├── .env.local.example                # Environment template
├── package.json
├── tsconfig.json
└── next.config.js
\`\`\`

## Setup Instructions

1. Create the project:
   \`\`\`bash
   npx create-next-app@latest ${name} --typescript --tailwind --app
   cd ${name}
   \`\`\`

2. Install dependencies:
   \`\`\`bash
   npm install zod
   \`\`\`

3. Copy the environment template:
   \`\`\`bash
   cp .env.local.example .env.local
   # Edit .env.local with your Ring credentials
   \`\`\`

4. Create the file structure above and populate with generated code.

5. Start development:
   \`\`\`bash
   npm run dev
   \`\`\`

## Key Implementation Notes

- **OAuth tokens** are cached server-side and refreshed automatically
- **Webhooks** use HMAC-SHA256 verification and idempotency checks
- **WebRTC streaming** uses WHEP protocol — SDP exchange happens server-side
- **Rate limiting**: Ring API allows 100 requests/second — cache device info
- **Stream limits**: Battery devices = 30s, Line-powered = 60s
`;
}

function generateExpressScaffold(name: string): string {
  return `# ${name} - Ring Integration (Express)

## Project Structure

\`\`\`
${name}/
├── src/
│   ├── index.ts                      # App entry point
│   ├── routes/
│   │   ├── devices.ts                # GET /api/devices
│   │   ├── stream.ts                 # POST/DELETE /api/stream
│   │   └── webhook.ts                # POST /api/webhook
│   ├── services/
│   │   ├── auth.ts                   # OAuth token management
│   │   ├── devices.ts                # Device API client
│   │   └── streaming.ts             # WHEP streaming client
│   └── middleware/
│       ├── hmac-verify.ts            # HMAC signature verification
│       └── rate-limit.ts             # Rate limiting middleware
├── .env.example
├── package.json
└── tsconfig.json
\`\`\`

## Setup Instructions

1. Initialize project:
   \`\`\`bash
   mkdir ${name} && cd ${name}
   npm init -y
   npm install express zod dotenv
   npm install -D typescript @types/node @types/express ts-node
   npx tsc --init
   \`\`\`

2. Copy the environment template and fill in credentials.

3. Build and start:
   \`\`\`bash
   npm run build && npm start
   \`\`\`
`;
}
