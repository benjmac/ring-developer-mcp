/**
 * Tool: generate_ring_video_processor
 *
 * Generate a video processor plugin for analyzing live Ring camera feeds.
 */

import { z } from 'zod';
import type { ToolDefinition } from '../types.js';
import { generateVideoProcessor } from '../../knowledge/templates.js';

const inputSchema = {
  processor_name: z
    .string()
    .default('CustomProcessor')
    .describe('Name for the video processor class'),
  processor_id: z
    .string()
    .default('custom-processor')
    .describe('Unique identifier for the processor'),
  description: z
    .string()
    .default('Custom video frame processor')
    .describe('What this processor does'),
};

const schema = z.object(inputSchema);

export const generateVideoProcessorTool: ToolDefinition = {
  name: 'generate_ring_video_processor',
  title: 'Generate Ring Video Processor',
  description:
    'Generate a video processor plugin for analyzing live Ring camera feeds. ' +
    'Includes the VideoProcessor interface, a complete MotionDeltaProcessor ' +
    'example, processor registry for lifecycle management, and instructions ' +
    'for creating custom processors. Processors run on each video frame at ' +
    'configurable FPS.',
  inputSchema,
  annotations: { readOnlyHint: true },
  handler: async (args) => {
    try {
      const input = schema.parse(args);
      const code = generateVideoProcessor();

      const text = `# Video Processor Plugin System

## Interface & Example: \`lib/video-processors/types.ts\`

\`\`\`typescript
${code}
\`\`\`

## Your Custom Processor: \`lib/video-processors/${input.processor_id}.ts\`

\`\`\`typescript
import type { VideoProcessor, ProcessorResult } from "./types";

export class ${input.processor_name} implements VideoProcessor {
  id = "${input.processor_id}";
  name = "${input.processor_name.replace(/([A-Z])/g, ' $1').trim()}";
  description = "${input.description}";
  enabled = false;

  async init(): Promise<void> {
    // Load models, initialize resources
  }

  async process(
    frame: ImageData,
    canvas: HTMLCanvasElement,
    video: HTMLVideoElement
  ): Promise<ProcessorResult | null> {
    // TODO: Implement your processing logic

    return {
      id: \`${input.processor_id}-\${Date.now()}\`,
      processorId: this.id,
      timestamp: Date.now(),
      data: {
        // Your metrics here
      },
    };
  }

  async destroy(): Promise<void> {
    // Clean up resources
  }
}
\`\`\`

## Registration: \`lib/video-processors/index.ts\`

\`\`\`typescript
import type { VideoProcessor } from "./types";
import { ${input.processor_name} } from "./${input.processor_id}";

// Simple processor registry — add your processors here
const processors: VideoProcessor[] = [
  new ${input.processor_name}(),
];

export function getProcessors(): VideoProcessor[] {
  return processors;
}

export function getEnabledProcessors(): VideoProcessor[] {
  return processors.filter((p) => p.enabled);
}

export function setEnabled(id: string, enabled: boolean): void {
  const processor = processors.find((p) => p.id === id);
  if (processor) processor.enabled = enabled;
}
\`\`\`

## Architecture
- Processors run on each video frame (configurable FPS, default 10)
- Results include bounding boxes, metrics data, and messages
- The registry manages processor lifecycle (init/destroy)
- Multiple processors can run simultaneously
`;

      return { content: [{ type: 'text', text }] };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to generate video processor: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
};
