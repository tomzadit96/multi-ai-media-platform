import { NextRequest, NextResponse } from 'next/server';
import { webhookHandler, ReplicateWebhookPayload } from '@/lib/services';

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('x-replicate-signature');

    if (!signature) {
      console.error('❌ Replicate webhook: Missing signature');
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      );
    }

    // Verify webhook signature
    const secret = process.env.REPLICATE_WEBHOOK_SECRET;
    if (!secret) {
      console.error('❌ Replicate webhook: No webhook secret configured');
      return NextResponse.json(
        { error: 'Webhook not properly configured' },
        { status: 500 }
      );
    }

    const isValidSignature = webhookHandler.verifyWebhookSignature(
      body,
      signature,
      secret
    );

    if (!isValidSignature) {
      console.error('❌ Replicate webhook: Invalid signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    // Parse webhook payload
    const payload: ReplicateWebhookPayload = JSON.parse(body);

    console.log(`🔔 Replicate webhook received for job ${payload.id}: ${payload.status}`);

    // Handle the webhook
    await webhookHandler.handleWebhook(payload);

    return NextResponse.json({ received: true });

  } catch (error) {
    console.error('❌ Error in Replicate webhook:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}