import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { replicateService } from '@/lib/services';
import { db } from '@/db';
import { generationHistory } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    // Authenticate user
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { jobId } = params;

    // Find the generation record
    const generationRecord = await db
      .select()
      .from(generationHistory)
      .where(eq(generationHistory.replicateJobId, jobId))
      .limit(1);

    if (!generationRecord.length) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    const generation = generationRecord[0];

    // Check if user owns this job
    if (generation.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Check status from Replicate if still processing
    let finalStatus = generation.status;
    let outputUrl = generation.outputUrl;
    let errorMessage = generation.errorMessage;

    if (generation.status === 'processing' || generation.status === 'pending') {
      const result = await replicateService.checkJobStatus(jobId);

      // Update if status changed
      if (result.status !== generation.status) {
        finalStatus = result.status;
        outputUrl = result.outputUrl;
        errorMessage = result.error;

        // Update database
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
      }
    }

    return NextResponse.json({
      generationId: generation.id,
      jobId,
      status: finalStatus,
      inputPrompt: generation.inputPrompt,
      inputFileUrl: generation.inputFileUrl,
      outputUrl,
      errorMessage,
      cost: generation.cost,
      createdAt: generation.createdAt,
      updatedAt: generation.updatedAt,
      completedAt: generation.completedAt,
      metadata: generation.metadata ? JSON.parse(generation.metadata) : null,
    });

  } catch (error) {
    console.error('❌ Error fetching job status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch job status' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    // Authenticate user
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { jobId } = params;

    // Find the generation record
    const generationRecord = await db
      .select()
      .from(generationHistory)
      .where(eq(generationHistory.replicateJobId, jobId))
      .limit(1);

    if (!generationRecord.length) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    const generation = generationRecord[0];

    // Check if user owns this job
    if (generation.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Only allow cancellation of pending/processing jobs
    if (generation.status !== 'pending' && generation.status !== 'processing') {
      return NextResponse.json(
        { error: 'Cannot cancel completed or failed jobs' },
        { status: 400 }
      );
    }

    // Cancel job on Replicate
    const cancelSuccess = await replicateService.cancelJob(jobId);

    if (cancelSuccess) {
      // Update database
      await db
        .update(generationHistory)
        .set({
          status: 'cancelled',
          errorMessage: 'Job cancelled by user',
          updatedAt: new Date(),
        })
        .where(eq(generationHistory.id, generation.id));

      return NextResponse.json({
        success: true,
        message: 'Job cancelled successfully',
      });
    } else {
      return NextResponse.json(
        { error: 'Failed to cancel job' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('❌ Error cancelling job:', error);
    return NextResponse.json(
      { error: 'Failed to cancel job' },
      { status: 500 }
    );
  }
}