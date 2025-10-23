import { replicateService } from './replicate';
import { webhookHandler } from './webhook-handler';
import { db } from '@/db';
import { generationHistory } from '@/db/schema';
import { eq, and, lt } from 'drizzle-orm';

export class JobPoller {
  private isRunning: boolean = false;
  private pollInterval: NodeJS.Timeout | null = null;
  private readonly POLL_INTERVAL_MS = 30000; // 30 seconds
  private readonly MAX_AGE_MINUTES = 60; // Stop polling after 1 hour

  /**
   * Start polling for pending and processing jobs
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️ Job poller is already running');
      return;
    }

    console.log('🚀 Starting job poller...');
    this.isRunning = true;

    this.pollInterval = setInterval(async () => {
      try {
        await this.pollPendingJobs();
      } catch (error) {
        console.error('❌ Error in job polling:', error);
      }
    }, this.POLL_INTERVAL_MS);

    // Initial poll
    this.pollPendingJobs().catch(error => {
      console.error('❌ Error in initial job poll:', error);
    });
  }

  /**
   * Stop polling
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('⚠️ Job poller is not running');
      return;
    }

    console.log('🛑 Stopping job poller...');
    this.isRunning = false;

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  /**
   * Poll jobs that are still pending or processing
   */
  private async pollPendingJobs(): Promise<void> {
    if (!this.isRunning) return;

    try {
      // Find jobs that are still pending or processing and not too old
      const cutoffTime = new Date();
      cutoffTime.setMinutes(cutoffTime.getMinutes() - this.MAX_AGE_MINUTES);

      const pendingJobs = await db
        .select({
          id: generationHistory.id,
          replicateJobId: generationHistory.replicateJobId,
          status: generationHistory.status,
          createdAt: generationHistory.createdAt,
        })
        .from(generationHistory)
        .where(
          and(
            eq(generationHistory.status, 'processing'),
            // Note: We can't filter by created_at in the same query with some ORM limitations
            // We'll filter in the application logic
          )
        );

      // Filter by age
      const recentJobs = pendingJobs.filter(job =>
        job.createdAt && job.createdAt > cutoffTime
      );

      if (recentJobs.length === 0) {
        console.log('ℹ️ No pending jobs to poll');
        return;
      }

      console.log(`🔄 Polling ${recentJobs.length} pending jobs...`);

      // Poll each job concurrently with a small delay to avoid rate limiting
      const pollPromises = recentJobs.map(async (job, index) => {
        // Add a small delay between requests
        await new Promise(resolve => setTimeout(resolve, index * 1000));

        try {
          await webhookHandler.pollAndUpdateJobStatus(job.replicateJobId!);
        } catch (error) {
          console.error(`❌ Error polling job ${job.replicateJobId}:`, error);
        }
      });

      await Promise.allSettled(pollPromises);

      console.log('✅ Completed polling cycle');

    } catch (error) {
      console.error('❌ Error in pollPendingJobs:', error);
    }
  }

  /**
   * Clean up old failed/processing jobs
   */
  async cleanupOldJobs(): Promise<void> {
    try {
      const cutoffTime = new Date();
      cutoffTime.setHours(cutoffTime.getHours() - 24); // 24 hours ago

      // Update jobs that have been processing for too long to failed
      const oldProcessingJobs = await db
        .update(generationHistory)
        .set({
          status: 'failed',
          errorMessage: 'Job timed out after 24 hours',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(generationHistory.status, 'processing'),
            lt(generationHistory.createdAt, cutoffTime)
          )
        )
        .returning({ id: generationHistory.id, replicateJobId: generationHistory.replicateJobId });

      if (oldProcessingJobs.length > 0) {
        console.log(`🧹 Marked ${oldProcessingJobs.length} old jobs as failed`);
      }

    } catch (error) {
      console.error('❌ Error cleaning up old jobs:', error);
    }
  }

  /**
   * Get poller status
   */
  getStatus(): { isRunning: boolean; interval: number } {
    return {
      isRunning: this.isRunning,
      interval: this.POLL_INTERVAL_MS,
    };
  }
}

// Export singleton instance
export const jobPoller = new JobPoller();

// Auto-start in production or if specifically enabled
if (process.env.NODE_ENV === 'production' || process.env.ENABLE_JOB_POLLER === 'true') {
  jobPoller.start();
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, stopping job poller...');
  jobPoller.stop();
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, stopping job poller...');
  jobPoller.stop();
});