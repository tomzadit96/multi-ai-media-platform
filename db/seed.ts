import 'dotenv/config';
import { db } from './index';
import { aiModels, userCredits } from './schema';

async function seed() {
  console.log('🌱 Starting database seeding...');

  try {
    // Insert initial AI models
    console.log('📦 Inserting AI models...');

    const models = await db.insert(aiModels).values([
      {
        name: 'Stable Diffusion XL',
        description: 'High-quality text-to-image generation with Stable Diffusion XL',
        replicateModelId: 'stability-ai/stable-diffusion:ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4',
        type: 'text-to-image',
        costPerGeneration: '1.00',
        isActive: true,
        maxInputLength: 500,
        settings: JSON.stringify({
          width: 1024,
          height: 1024,
          num_inference_steps: 20,
          guidance_scale: 7.5
        })
      },
      {
        name: 'DALL-E 3 Mini',
        description: 'Affordable text-to-image generation with DALL-E 3 Mini',
        replicateModelId: 'mistralai/mistral-7b-v0.1',
        type: 'text-to-image',
        costPerGeneration: '0.50',
        isActive: true,
        maxInputLength: 300,
        settings: JSON.stringify({
          width: 512,
          height: 512,
          num_inference_steps: 15
        })
      },
      {
        name: 'ModelScope Text-to-Video',
        description: 'Generate short videos from text descriptions',
        replicateModelId: 'cerspense/zeroscope_v2_576w:9f4478e0d5ba2c639cbe9a8c5395a6930f6b27c8c55c6eb5c0e7351f5d3d6f6',
        type: 'text-to-video',
        costPerGeneration: '3.00',
        isActive: true,
        maxInputLength: 200,
        settings: JSON.stringify({
          width: 576,
          height: 320,
          num_frames: 30,
          fps: 8
        })
      },
      {
        name: 'Stable Video Diffusion',
        description: 'Generate videos from images using Stable Video Diffusion',
        replicateModelId: 'stability-ai/stable-video-diffusion:3f0457e4619daac51203dedb1a16ff0f9379ca6e8eeb7e5e0f4a5e8b7a9f8b0e',
        type: 'image-to-video',
        costPerGeneration: '2.50',
        isActive: true,
        settings: JSON.stringify({
          num_frames: 25,
          fps: 6,
          motion_bucket_id: 127,
          cond_aug: 0.02
        })
      },
      {
        name: 'Kandinsky 2.2',
        description: 'Alternative text-to-image model with artistic style',
        replicateModelId: 'ai-forever/kandinsky-2.2:ea1addaab376f4dc227f5368bbd8eff901820fd70cc14cd4d458c3e981a5ab54',
        type: 'text-to-image',
        costPerGeneration: '0.75',
        isActive: true,
        maxInputLength: 400,
        settings: JSON.stringify({
          width: 512,
          height: 512,
          num_inference_steps: 50
        })
      }
    ]).returning();

    console.log(`✅ Successfully inserted ${models.length} AI models`);

    // Create initial user credits (this would typically be done when users register)
    console.log('💰 User credits table created (will be populated when users register)');

    console.log('🎉 Database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    process.exit(1);
  }
}

// Run the seed function
if (require.main === module) {
  seed()
    .then(() => {
      console.log('🌱 Seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}

export { seed };