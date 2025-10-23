import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import Stripe from 'stripe';
import { db } from '@/db';
import { transactions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-10-28.acacia',
});

const CheckoutRequestSchema = z.object({
  creditAmount: z.number().min(1, 'Minimum purchase is 1 credit').max(1000, 'Maximum purchase is 1000 credits'),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

const CREDIT_PACKAGES = {
  5: { price: 4.99, name: '5 Credits' },
  10: { price: 9.99, name: '10 Credits' },
  25: { price: 24.99, name: '25 Credits' },
  50: { price: 49.99, name: '50 Credits' },
  100: { price: 99.99, name: '100 Credits' },
};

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
    const { creditAmount, successUrl, cancelUrl } = CheckoutRequestSchema.parse(body);

    // Calculate price (in cents for Stripe)
    const pricePerCredit = 1.00; // $1 per credit base price
    const totalPrice = creditAmount * pricePerCredit;

    // Check for package discounts
    const packageInfo = CREDIT_PACKAGES[creditAmount as keyof typeof CREDIT_PACKAGES];
    const finalPrice = packageInfo ? packageInfo.price : totalPrice;

    // Create pending transaction
    const transaction = await db
      .insert(transactions)
      .values({
        userId: session.user.id,
        amount: creditAmount.toString(),
        type: 'credit_purchase',
        status: 'pending',
        description: `Purchase of ${creditAmount} credits`,
        metadata: JSON.stringify({
          requestedAmount: creditAmount,
          totalPrice: finalPrice,
        }),
      })
      .returning();

    // Create Stripe checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: packageInfo ? packageInfo.name : `${creditAmount} AI Generation Credits`,
              description: `${creditAmount} credits for AI content generation on Multi-AI Platform`,
            },
            unit_amount: Math.round(finalPrice * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: session.user.id,
        creditAmount: creditAmount.toString(),
        transactionId: transaction[0].id,
      },
      success_url: successUrl || `${process.env.NEXTAUTH_URL}/dashboard/credits?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${process.env.NEXTAUTH_URL}/dashboard/credits?cancelled=true`,
      customer_email: session.user.email,
      billing_address_collection: 'auto',
    });

    // Update transaction with checkout session ID
    await db
      .update(transactions)
      .set({
        stripeCheckoutId: checkoutSession.id,
      })
      .where(eq(transactions.id, transaction[0].id));

    return NextResponse.json({
      success: true,
      checkoutUrl: checkoutSession.url,
      sessionId: checkoutSession.id,
      transactionId: transaction[0].id,
      amount: creditAmount,
      price: finalPrice,
    });

  } catch (error) {
    console.error('❌ Error creating checkout session:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}

// Get available credit packages
export async function GET() {
  try {
    const packages = Object.entries(CREDIT_PACKAGES).map(([credits, info]) => ({
      credits: parseInt(credits),
      price: info.price,
      name: info.name,
      savings: credits === '5' ? 0 : Math.round(((1 - info.price / parseInt(credits)) * 100)),
    }));

    return NextResponse.json({
      packages,
      defaultPrice: 1.00, // Base price per credit
    });

  } catch (error) {
    console.error('❌ Error fetching credit packages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch credit packages' },
      { status: 500 }
    );
  }
}