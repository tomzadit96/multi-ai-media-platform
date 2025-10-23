import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { replicateService } from '@/lib/services';
import { db } from '@/db';
import { aiModels, generationHistory, userCredits } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { InsufficientCreditsError, ModelNotFoundError, handleServiceError } from '@/lib/services/errors';

// Request schema
const TextToVideoRequestSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(500, 'Prompt too long'),
  width: z.number().min(256).max(1024).optional(),
  height: z.number().min(256).max(1024).optional(),
  num_frames: z.number().min(1).max(60).optional(),
  fps: z.number().min(1).max(30).optional(),
  modelId: z.string().uuid('Invalid model ID').optional(),
});

export async function POST(request: NextRequest) {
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

    // Parse and validate request body
    const body = await request.json();
    const validatedData = TextToVideoRequestSchema.parse(body);

    // Get model (use default if not specified)
    let model;
    if (validatedData.modelId) {
      model = await db
        .select()
        .from(aiModels)
        .where(
          and(
            eq(aiModels.id, validatedData.modelId),
            eq(aiModels.type, 'text-to-video'),
            eq(aiModels.isActive, true)
          )
        )
        .limit(1);

      if (!model.length) {
        throw new ModelNotFoundError(validatedData.modelId);
      }
    } else {
      // Get default active text-to-video model
      model = await db
        .select()
        .from(aiModels)
        .where(
          and(
            eq(aiModels.type, 'text-to-video'),
            eq(aiModels.isActive, true)
          )
        )
        .limit(1);

      if (!model.length) {
        throw new Error('No active text-to-video models available');
      }
    }

    const selectedModel = model[0];

    // Check user credits
    const userCredit = await db
      .select()
      .from(userCredits)
      .where(eq(userCredits.userId, session.user.id))
      .limit(1);

    if (!userCredit.length || userCredit[0].balance < selectedModel.costPerGeneration) {
      throw new InsufficientCreditsError();
    }

    // Start database transaction
    const result = await db.transaction(async (tx) => {
      // Deduct credits
      await tx
        .update(userCredits)
        .set({
          balance: `${parseFloat(userCredit[0].balance) - parseFloat(selectedModel.costPerGeneration)}`,
          totalSpent: `${parseFloat(userCredit[0].totalSpent) + parseFloat(selectedModel.costPerGeneration)}`,
          updatedAt: new Date(),
        })
        .where(eq(userCredits.userId, session.user.id));

      // Create generation history record
      const generationRecord = await tx
        .insert(generationHistory)
        .values({
          userId: session.user.id,
          modelId: selectedModel.id,
          inputPrompt: validatedData.prompt,
          status: 'pending',
          cost: selectedModel.costPerGeneration,
          metadata: JSON.stringify({
            type: 'text-to-video',
            input: validatedData,
          }),
        })
        .returning();

      return generationRecord[0];
    });

    // Start Replicate generation
    const modelSettings = selectedModel.settings ? JSON.parse(selectedModel.settings) : {};
    const generationResult = await replicateService.generateTextToVideo(
      selectedModel.replicateModelId,
      validatedData,
      modelSettings
    );

    if (generationResult.status === 'failed') {
      // Refund credits on immediate failure
      await db
        .update(userCredits)
        .set({
          balance: `${parseFloat(userCredit[0].balance) + parseFloat(selectedModel.costPerGeneration)}`,
          totalSpent: `${parseFloat(userCredit[0].totalSpent) - parseFloat(selectedModel.costPerGeneration)}`,
          updatedAt: new Date(),
        })
        .where(eq(userCredits.userId, session.user.id));

      // Update generation record
      await db
        .update(generationHistory)
        .set({
          status: 'failed',
          errorMessage: generationResult.error,
          updatedAt: new Date(),
        })
        .where(eq(generationHistory.id, result.id));

      return NextResponse.json(
        { error: generationResult.error || 'Generation failed' },
        { status: 500 }
      );
    }

    // Update generation record with Replicate job ID
    await db
      .update(generationHistory)
      .set({
        replicateJobId: generationResult.jobId,
        status: 'processing',
        updatedAt: new Date(),
      })
      .where(eq(generationHistory.id, result.id));

    // Return success response
    return NextResponse.json({
      success: true,
      generationId: result.id,
      jobId: generationResult.jobId,
      status: 'processing',
      cost: selectedModel.costPerGeneration,
      remainingCredits: `${parseFloat(userCredit[0].balance) - parseFloat(selectedModel.costPerGeneration)}`,
    });

  } catch (error) {
    console.error('❌ Error in text-to-video generation:', error);

    const errorResponse = handleServiceError(error);
    return NextResponse.json(
      { error: errorResponse.message },
      { status: errorResponse.statusCode || 500 }
    );
  }
}