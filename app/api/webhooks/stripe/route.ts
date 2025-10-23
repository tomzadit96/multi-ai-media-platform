import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { db } from '@/db';
import { userCredits, transactions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { webhookHandler } from '@/lib/services';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-10-28.acacia',
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      console.error('❌ Stripe webhook: Missing signature');
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      );
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (err) {
      console.error('❌ Stripe webhook: Invalid signature', err);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    console.log(`🔔 Stripe webhook received: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionCompleted(session);
        break;
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentSucceeded(paymentIntent);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentFailed(paymentIntent);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaymentSucceeded(invoice);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`⚠️ Unhandled Stripe event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });

  } catch (error) {
    console.error('❌ Error in Stripe webhook:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  try {
    console.log(`✅ Checkout session completed: ${session.id}`);

    if (!session.metadata?.userId || !session.metadata?.creditAmount) {
      console.error('❌ Checkout session missing required metadata');
      return;
    }

    const userId = session.metadata.userId;
    const creditAmount = session.metadata.creditAmount;
    const stripePaymentId = session.payment_intent as string;

    // Check if transaction already exists
    const existingTransaction = await db
      .select()
      .from(transactions)
      .where(eq(transactions.stripePaymentId, stripePaymentId))
      .limit(1);

    if (existingTransaction.length > 0) {
      console.log(`ℹ️ Transaction already processed for payment ${stripePaymentId}`);
      return;
    }

    // Start database transaction
    await db.transaction(async (tx) => {
      // Update or create user credits
      const currentCredits = await tx
        .select()
        .from(userCredits)
        .where(eq(userCredits.userId, userId))
        .limit(1);

      if (!currentCredits.length) {
        // Create new credits record
        await tx.insert(userCredits).values({
          userId,
          balance: creditAmount,
          totalEarned: creditAmount,
          totalSpent: '0.00',
        });
      } else {
        // Update existing credits
        await tx
          .update(userCredits)
          .set({
            balance: `${parseFloat(currentCredits[0].balance) + parseFloat(creditAmount)}`,
            totalEarned: `${parseFloat(currentCredits[0].totalEarned) + parseFloat(creditAmount)}`,
            updatedAt: new Date(),
          })
          .where(eq(userCredits.userId, userId));
      }

      // Create transaction record
      await tx.insert(transactions).values({
        userId,
        amount: creditAmount,
        type: 'credit_purchase',
        status: 'completed',
        stripePaymentId,
        stripeCheckoutId: session.id,
        description: `Purchase of ${creditAmount} credits`,
        metadata: JSON.stringify({
          stripeSessionId: session.id,
          customerEmail: session.customer_details?.email,
          totalAmount: session.amount_total,
        }),
        completedAt: new Date(),
      });
    });

    console.log(`✅ Added ${creditAmount} credits to user ${userId}`);

  } catch (error) {
    console.error('❌ Error handling checkout session completed:', error);
    throw error;
  }
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  try {
    console.log(`✅ Payment intent succeeded: ${paymentIntent.id}`);

    // This could be used for additional logic if needed
    // For now, the main logic is in checkout.session.completed

  } catch (error) {
    console.error('❌ Error handling payment intent succeeded:', error);
    throw error;
  }
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  try {
    console.log(`❌ Payment intent failed: ${paymentIntent.id}`);

    // Update transaction status if it exists
    if (paymentIntent.metadata?.stripeCheckoutId) {
      await db
        .update(transactions)
        .set({
          status: 'failed',
          errorMessage: 'Payment failed',
          updatedAt: new Date(),
        })
        .where(eq(transactions.stripeCheckoutId, paymentIntent.metadata.stripeCheckoutId));
    }

  } catch (error) {
    console.error('❌ Error handling payment intent failed:', error);
    throw error;
  }
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  try {
    console.log(`✅ Invoice payment succeeded: ${invoice.id}`);

    // Handle subscription payments if you implement subscriptions in the future

  } catch (error) {
    console.error('❌ Error handling invoice payment succeeded:', error);
    throw error;
  }
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  try {
    console.log(`❌ Invoice payment failed: ${invoice.id}`);

    // Handle failed subscription payments

  } catch (error) {
    console.error('❌ Error handling invoice payment failed:', error);
    throw error;
  }
}