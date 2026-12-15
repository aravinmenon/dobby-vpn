import { BillingCycle, Currency, SubscriptionStatus } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireApproved } from '../middleware/authenticate.js';
import { getDobbyPayProvider } from '../services/dobbypay.js';

const checkoutSchema = z.object({
  planCode: z.string().min(1),
  currency: z.nativeEnum(Currency).default(Currency.INR),
});

function computePeriodEnd(cycle: BillingCycle): Date | null {
  const now = new Date();
  if (cycle === BillingCycle.MONTHLY) {
    return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  }
  if (cycle === BillingCycle.YEARLY) {
    return new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  }
  return null;
}

export async function plansRoutes(app: FastifyInstance): Promise<void> {
  app.get('/plans', { preHandler: [authenticate, requireApproved] }, async () => {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { priceInrPaise: 'asc' },
    });
    return { plans };
  });

  app.get(
    '/subscriptions/me',
    { preHandler: [authenticate, requireApproved] },
    async (request) => {
      const subscription = await prisma.subscription.findFirst({
        where: {
          userId: request.authUser!.sub,
          status: SubscriptionStatus.ACTIVE,
        },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      });
      return { subscription };
    },
  );

  app.post(
    '/subscriptions/checkout',
    { preHandler: [authenticate, requireApproved] },
    async (request, reply) => {
      const body = checkoutSchema.parse(request.body);
      const userId = request.authUser!.sub;

      const plan = await prisma.plan.findUnique({
        where: { code: body.planCode },
      });
      if (!plan || !plan.isActive) {
        return reply.code(404).send({
          error: 'PLAN_NOT_FOUND',
          message: `Plan "${body.planCode}" was not found or is inactive`,
        });
      }

      const amount =
        body.currency === Currency.INR ? plan.priceInrPaise : plan.priceUsdCents;
      const dobbyPay = getDobbyPayProvider();
      const paymentResult = await dobbyPay.createAndConfirmCheckout({
        userId,
        planCode: plan.code,
        amount,
        currency: body.currency,
      });

      const periodEnd = computePeriodEnd(plan.billingCycle);

      const subscription = await prisma.$transaction(async (tx) => {
        await tx.subscription.updateMany({
          where: { userId, status: SubscriptionStatus.ACTIVE },
          data: { status: SubscriptionStatus.CANCELLED },
        });

        const created = await tx.subscription.create({
          data: {
            userId,
            planId: plan.id,
            status: SubscriptionStatus.ACTIVE,
            currentPeriodEnd: periodEnd,
            autoRenew: plan.billingCycle !== BillingCycle.FREE,
          },
          include: { plan: true },
        });

        await tx.paymentTransaction.create({
          data: {
            userId,
            subscriptionId: created.id,
            provider: paymentResult.provider,
            externalOrderId: paymentResult.externalOrderId,
            externalPaymentId: paymentResult.externalPaymentId,
            amount,
            currency: body.currency,
            status: paymentResult.status,
            metadata: paymentResult.metadata as object,
          },
        });

        return created;
      });

      return reply.code(201).send({
        subscription,
        payment: {
          provider: paymentResult.provider,
          orderId: paymentResult.externalOrderId,
          paymentId: paymentResult.externalPaymentId,
          status: paymentResult.status,
          amount,
          currency: body.currency,
        },
      });
    },
  );
}
