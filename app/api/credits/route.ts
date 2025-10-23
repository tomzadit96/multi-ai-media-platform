import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { userCredits, transactions } from '@/db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';

// Get user credits balance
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

    // Get user credits
    const userCredit = await db
      .select()
      .from(userCredits)
      .where(eq(userCredits.userId, session.user.id))
      .limit(1);

    if (!userCredit.length) {
      // Create initial credits record for new user
      await db.insert(userCredits).values({
        userId: session.user.id,
        balance: '0.00',
        totalEarned: '0.00',
        totalSpent: '0.00',
      });

      return NextResponse.json({
        balance: '0.00',
        totalEarned: '0.00',
        totalSpent: '0.00',
      });
    }

    const credit = userCredit[0];

    // Get recent transactions
    const recentTransactions = await db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        type: transactions.type,
        status: transactions.status,
        description: transactions.description,
        createdAt: transactions.createdAt,
        completedAt: transactions.completedAt,
      })
      .from(transactions)
      .where(eq(transactions.userId, session.user.id))
      .orderBy(desc(transactions.createdAt))
      .limit(10);

    return NextResponse.json({
      balance: credit.balance,
      totalEarned: credit.totalEarned,
      totalSpent: credit.totalSpent,
      recentTransactions,
    });

  } catch (error) {
    console.error('❌ Error fetching user credits:', error);
    return NextResponse.json(
      { error: 'Failed to fetch credits' },
      { status: 500 }
    );
  }
}

// Add credits (admin only or through Stripe webhook)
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

    const body = await request.json();
    const { amount, description, type = 'credit_purchase' } = body;

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      );
    }

    // Start database transaction
    const result = await db.transaction(async (tx) => {
      // Get current user credits
      const currentCredits = await tx
        .select()
        .from(userCredits)
        .where(eq(userCredits.userId, session.user.id))
        .limit(1);

      if (!currentCredits.length) {
        // Create initial credits record
        await tx.insert(userCredits).values({
          userId: session.user.id,
          balance: amount,
          totalEarned: amount,
          totalSpent: '0.00',
        });
      } else {
        // Update existing credits
        await tx
          .update(userCredits)
          .set({
            balance: `${parseFloat(currentCredits[0].balance) + parseFloat(amount)}`,
            totalEarned: `${parseFloat(currentCredits[0].totalEarned) + parseFloat(amount)}`,
            updatedAt: new Date(),
          })
          .where(eq(userCredits.userId, session.user.id));
      }

      // Create transaction record
      const transaction = await tx
        .insert(transactions)
        .values({
          userId: session.user.id,
          amount,
          type,
          status: 'completed',
          description: description || `Added ${amount} credits`,
          completedAt: new Date(),
        })
        .returning();

      return transaction[0];
    });

    return NextResponse.json({
      success: true,
      transactionId: result.id,
      amount: result.amount,
      description: result.description,
    });

  } catch (error) {
    console.error('❌ Error adding credits:', error);
    return NextResponse.json(
      { error: 'Failed to add credits' },
      { status: 500 }
    );
  }
}