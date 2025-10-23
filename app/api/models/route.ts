import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { aiModels } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';

const ModelsQuerySchema = z.object({
  type: z.enum(['text-to-image', 'text-to-video', 'image-to-video']).optional(),
  active: z.string().transform(val => val === 'true').optional(),
});

export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const { type, active } = ModelsQuerySchema.parse({
      type: searchParams.get('type'),
      active: searchParams.get('active'),
    });

    // Build query conditions
    const conditions = [];

    if (type) {
      conditions.push(eq(aiModels.type, type));
    }

    if (active !== undefined) {
      conditions.push(eq(aiModels.isActive, active));
    }

    // Get models
    const models = await db
      .select({
        id: aiModels.id,
        name: aiModels.name,
        description: aiModels.description,
        type: aiModels.type,
        costPerGeneration: aiModels.costPerGeneration,
        isActive: aiModels.isActive,
        maxInputLength: aiModels.maxInputLength,
        settings: aiModels.settings,
        createdAt: aiModels.createdAt,
        updatedAt: aiModels.updatedAt,
      })
      .from(aiModels)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(aiModels.name);

    // Format models for frontend
    const formattedModels = models.map(model => ({
      ...model,
      settings: model.settings ? JSON.parse(model.settings) : null,
    }));

    return NextResponse.json({
      models: formattedModels,
      count: models.length,
    });

  } catch (error) {
    console.error('❌ Error fetching models:', error);
    return NextResponse.json(
      { error: 'Failed to fetch models' },
      { status: 500 }
    );
  }
}