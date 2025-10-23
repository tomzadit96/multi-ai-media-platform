import Replicate from "replicate";
import { z } from "zod";

// Input validation schemas
const TextToImageInputSchema = z.object({
  prompt: z.string().min(1, "Prompt is required").max(1000, "Prompt too long"),
  width: z.number().min(64).max(2048).default(1024),
  height: z.number().min(64).max(2048).default(1024),
  num_inference_steps: z.number().min(1).max(100).default(20),
  guidance_scale: z.number().min(1).max(20).default(7.5),
  num_outputs: z.number().min(1).max(4).default(1),
});

const TextToVideoInputSchema = z.object({
  prompt: z.string().min(1, "Prompt is required").max(500, "Prompt too long"),
  width: z.number().min(256).max(1024).default(576),
  height: z.number().min(256).max(1024).default(320),
  num_frames: z.number().min(1).max(60).default(30),
  fps: z.number().min(1).max(30).default(8),
});

const ImageToVideoInputSchema = z.object({
  image_url: z.string().url("Valid image URL is required"),
  num_frames: z.number().min(1).max(60).default(25),
  fps: z.number().min(1).max(30).default(6),
  motion_bucket_id: z.number().min(1).max(255).default(127),
  cond_aug: z.number().min(0).max(1).default(0.02),
});

// Types
export type TextToImageInput = z.infer<typeof TextToImageInputSchema>;
export type TextToVideoInput = z.infer<typeof TextToVideoInputSchema>;
export type ImageToVideoInput = z.infer<typeof ImageToVideoInputSchema>;
export type GenerationInput = TextToImageInput | TextToVideoInput | ImageToVideoInput;

export type GenerationType = 'text-to-image' | 'text-to-video' | 'image-to-video';

export interface ReplicateJob {
  id: string;
  status: 'starting' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  output?: string | string[];
  error?: string;
  logs?: string;
  created_at: string;
  completed_at?: string;
}

export interface GenerationResult {
  jobId: string;
  status: string;
  outputUrl?: string;
  error?: string;
  metadata?: Record<string, any>;
}

class ReplicateService {
  private replicate: Replicate;

  constructor() {
    if (!process.env.REPLICATE_API_TOKEN) {
      throw new Error("REPLICATE_API_TOKEN environment variable is required");
    }

    this.replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });
  }

  /**
   * Generate an image from text prompt
   */
  async generateTextToImage(
    modelId: string,
    input: TextToImageInput,
    settings?: Record<string, any>
  ): Promise<GenerationResult> {
    try {
      // Validate input
      const validatedInput = TextToImageInputSchema.parse(input);

      // Merge with model settings
      const finalInput = { ...settings, ...validatedInput };

      console.log(`🎨 Starting text-to-image generation with model: ${modelId}`);

      const prediction = await this.replicate.run(modelId, {
        input: finalInput,
      });

      const jobId = Array.isArray(prediction) ? prediction[0] : prediction;

      return {
        jobId,
        status: 'processing',
        metadata: {
          type: 'text-to-image',
          modelId,
          input: finalInput,
        }
      };
    } catch (error) {
      console.error('❌ Error in text-to-image generation:', error);
      return {
        jobId: '',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Generate a video from text prompt
   */
  async generateTextToVideo(
    modelId: string,
    input: TextToVideoInput,
    settings?: Record<string, any>
  ): Promise<GenerationResult> {
    try {
      // Validate input
      const validatedInput = TextToVideoInputSchema.parse(input);

      // Merge with model settings
      const finalInput = { ...settings, ...validatedInput };

      console.log(`🎬 Starting text-to-video generation with model: ${modelId}`);

      const prediction = await this.replicate.run(modelId, {
        input: finalInput,
      });

      const jobId = Array.isArray(prediction) ? prediction[0] : prediction;

      return {
        jobId,
        status: 'processing',
        metadata: {
          type: 'text-to-video',
          modelId,
          input: finalInput,
        }
      };
    } catch (error) {
      console.error('❌ Error in text-to-video generation:', error);
      return {
        jobId: '',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Generate a video from an image
   */
  async generateImageToVideo(
    modelId: string,
    input: ImageToVideoInput,
    settings?: Record<string, any>
  ): Promise<GenerationResult> {
    try {
      // Validate input
      const validatedInput = ImageToVideoInputSchema.parse(input);

      // Merge with model settings
      const finalInput = { ...settings, ...validatedInput };

      console.log(`🎥 Starting image-to-video generation with model: ${modelId}`);

      const prediction = await this.replicate.run(modelId, {
        input: finalInput,
      });

      const jobId = Array.isArray(prediction) ? prediction[0] : prediction;

      return {
        jobId,
        status: 'processing',
        metadata: {
          type: 'image-to-video',
          modelId,
          input: finalInput,
        }
      };
    } catch (error) {
      console.error('❌ Error in image-to-video generation:', error);
      return {
        jobId: '',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Check the status of a generation job
   */
  async checkJobStatus(jobId: string): Promise<GenerationResult> {
    try {
      const prediction = await this.replicate.predictions.get(jobId);

      if (prediction.status === 'succeeded' && prediction.output) {
        // Handle different output formats
        let outputUrl: string;
        if (Array.isArray(prediction.output)) {
          outputUrl = prediction.output[0];
        } else if (typeof prediction.output === 'string') {
          outputUrl = prediction.output;
        } else {
          throw new Error('Unexpected output format');
        }

        return {
          jobId,
          status: 'completed',
          outputUrl,
          metadata: {
            completed_at: prediction.completed_at,
            logs: prediction.logs,
          }
        };
      }

      if (prediction.status === 'failed') {
        return {
          jobId,
          status: 'failed',
          error: prediction.error || 'Generation failed',
        };
      }

      if (prediction.status === 'canceled') {
        return {
          jobId,
          status: 'cancelled',
          error: 'Generation was cancelled',
        };
      }

      // Still processing
      return {
        jobId,
        status: prediction.status === 'starting' ? 'pending' : 'processing',
        metadata: {
          created_at: prediction.created_at,
          logs: prediction.logs,
        }
      };
    } catch (error) {
      console.error('❌ Error checking job status:', error);
      return {
        jobId,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Cancel a running job
   */
  async cancelJob(jobId: string): Promise<boolean> {
    try {
      await this.replicate.predictions.cancel(jobId);
      console.log(`✅ Successfully cancelled job: ${jobId}`);
      return true;
    } catch (error) {
      console.error('❌ Error cancelling job:', error);
      return false;
    }
  }

  /**
   * Get list of available models (can be used for admin panel)
   */
  async getModels(): Promise<any[]> {
    try {
      // This is a placeholder - Replicate doesn't have a direct API to list all models
      // In a real implementation, you might maintain a curated list of models
      return [];
    } catch (error) {
      console.error('❌ Error getting models:', error);
      return [];
    }
  }

  /**
   * Generic method to handle any generation type
   */
  async generate(
    type: GenerationType,
    modelId: string,
    input: GenerationInput,
    settings?: Record<string, any>
  ): Promise<GenerationResult> {
    switch (type) {
      case 'text-to-image':
        return this.generateTextToImage(modelId, input as TextToImageInput, settings);
      case 'text-to-video':
        return this.generateTextToVideo(modelId, input as TextToVideoInput, settings);
      case 'image-to-video':
        return this.generateImageToVideo(modelId, input as ImageToVideoInput, settings);
      default:
        throw new Error(`Unsupported generation type: ${type}`);
    }
  }
}

// Export singleton instance
export const replicateService = new ReplicateService();

// Export for testing
export { ReplicateService };