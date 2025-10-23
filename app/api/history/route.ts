import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { generationHistory, aiModels } from '@/db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { z } from 'zod';

const HistoryQuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('10'),
  type: z.enum(['text-to-image', 'text-to-video', 'image-to-video']).optional(),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled']).optional(),
});

export async function GET(request: NextRequest) {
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

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const { page, limit, type, status } = HistoryQuerySchema.parse({
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '10',
      type: searchParams.get('type'),
      status: searchParams.get('status'),
    });

    const offset = (page - 1) * limit;

    // Build query conditions
    const conditions = [
      eq(generationHistory.userId, session.user.id)
    ];

    if (type) {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM ${aiModels} WHERE ${aiModels.id} = ${generationHistory.modelId} AND ${aiModels.type} = ${type})`
      );
    }

    if (status) {
      conditions.push(eq(generationHistory.status, status));
    }

    // Get total count
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(generationHistory)
      .where(and(...conditions));

    const totalCount = countResult[0].count;

    // Get generation history with model details
    const history = await db
      .select({
        id: generationHistory.id,
        modelId: generationHistory.modelId,
        modelName: aiModels.name,
        modelType: aiModels.type,
        inputPrompt: generationHistory.inputPrompt,
        inputFileUrl: generationHistory.inputFileUrl,
        outputUrl: generationHistory.outputUrl,
        status: generationHistory.status,
        cost: generationHistory.cost,
        errorMessage: generationHistory.errorMessage,
        replicateJobId: generationHistory.replicateJobId,
        createdAt: generationHistory.createdAt,
        updatedAt: generationHistory.updatedAt,
        completedAt: generationHistory.completedAt,
      })
      .from(generationHistory)
      .leftJoin(aiModels, eq(generationHistory.modelId, aiModels.id))
      .where(and(...conditions))
      .orderBy(desc(generationHistory.createdAt))
      .limit(limit)
      .offset(offset);

    // Format response
    const formattedHistory = history.map(item => ({
      id: item.id,
      model: {
        id: item.modelId,
        name: item.modelName,
        type: item.modelType,
      },
      input: {
        prompt: item.inputPrompt,
        fileUrl: item.inputFileUrl,
      },
      output: {
        url: item.outputUrl,
      },
      status: item.status,
      cost: item.cost,
      error: item.errorMessage,
      jobId: item.replicateJobId,
      timestamps: {
        created: item.createdAt,
        updated: item.updatedAt,
        completed: item.completedAt,
      },
    }));

    return NextResponse.json({
      history: formattedHistory,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: Math.ceil(totalCount / limit),
        hasNext: page * limit < totalCount,
        hasPrev: page > 1,
      },
    });

  } catch (error) {
    console.error('❌ Error fetching generation history:', error);
    return NextResponse.json(
      { error: 'Failed to fetch history' },
      { status: 500 }
    );
  }
}