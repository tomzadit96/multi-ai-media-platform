import { replicateService, GenerationResult } from './replicate';
import { db } from '@/db';
import { generationHistory } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface ReplicateWebhookPayload {
  id: string;
  status: 'succeeded' | 'failed' | 'canceled';
  output?: string | string[];
  error?: string;
  created_at: string;
  completed_at?: string;
  logs?: string;
  input: Record<string, any>;
  version: string;
}

export class WebhookHandler {
  /**
   * Handle incoming webhook from Replicate
   */
  async handleWebhook(payload: ReplicateWebhookPayload): Promise<void> {
    try {
      console.log(`🔔 Received webhook for job ${payload.id} with status: ${payload.status}`);

      // Find the corresponding generation record
      const generationRecord = await db
        .select()
        .from(generationHistory)
        .where(eq(generationHistory.replicateJobId, payload.id))
        .limit(1);

      if (!generationRecord.length) {
        console.warn(`⚠️ No generation record found for job ${payload.id}`);
        return;
      }

      const generation = generationRecord[0];
      let outputUrl: string | undefined;
      let status: string;

      if (payload.status === 'succeeded' && payload.output) {
        // Handle different output formats
        if (Array.isArray(payload.output)) {
          outputUrl = payload.output[0];
        } else if (typeof payload.output === 'string') {
          outputUrl = payload.output;
        } else {
          console.error(`❌ Unexpected output format for job ${payload.id}`);
          status = 'failed';
        }
        status = 'completed';
      } else if (payload.status === 'failed') {
        status = 'failed';
      } else if (payload.status === 'canceled') {
        status = 'cancelled';
      } else {
        status = 'processing';
      }

      // Update the generation record
      await db
        .update(generationHistory)
        .set({
          status,
          outputUrl,
          errorMessage: payload.error,
          updatedAt: new Date(),
          completedAt: payload.completed_at ? new Date(payload.completed_at) : null,
        })
        .where(eq(generationHistory.id, generation.id));

      console.log(`✅ Updated generation ${generation.id} with status: ${status}`);

      // TODO: Send real-time notification to user if WebSocket is implemented
      // TODO: Trigger any post-processing or cleanup tasks

    } catch (error) {
      console.error('❌ Error handling webhook:', error);
      throw error;
    }
  }

  /**
   * Verify webhook signature (important for security)
   */
  verifyWebhookSignature(
    body: string,
    signature: string,
    secret: string
  ): boolean {
    try {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      return signature === `sha256=${expectedSignature}`;
    } catch (error) {
      console.error('❌ Error verifying webhook signature:', error);
      return false;
    }
  }

  /**
   * Poll job status as fallback when webhooks fail
   */
  async pollAndUpdateJobStatus(jobId: string): Promise<void> {
    try {
      console.log(`🔄 Polling status for job ${jobId}`);

      const result = await replicateService.checkJobStatus(jobId);

      // Find the corresponding generation record
      const generationRecord = await db
        .select()
        .from(generationHistory)
        .where(eq(generationHistory.replicateJobId, jobId))
        .limit(1);

      if (!generationRecord.length) {
        console.warn(`⚠️ No generation record found for job ${jobId}`);
        return;
      }

      const generation = generationRecord[0];

      // Update if status has changed
      if (generation.status !== result.status) {
        await db
          .update(generationHistory)
          .set({
            status: result.status,
            outputUrl: result.outputUrl,
            errorMessage: result.error,
            updatedAt: new Date(),
            completedAt: result.status === 'completed' ? new Date() : null,
          })
          .where(eq(generationHistory.id, generation.id));

        console.log(`✅ Updated generation ${generation.id} with status: ${result.status}`);
      }

    } catch (error) {
      console.error('❌ Error polling job status:', error);
    }
  }
}

export const webhookHandler = new WebhookHandler();