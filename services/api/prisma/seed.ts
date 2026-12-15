import {
  ApprovalStatus,
  BillingCycle,
  PrismaClient,
  ServerTier,
  SubscriptionStatus,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const plans = [
    {
      code: 'FREE',
      name: 'Dobby Free',
      description: 'Essential encrypted browsing on standard nodes.',
      priceInrPaise: 0,
      priceUsdCents: 0,
      billingCycle: BillingCycle.FREE,
      maxDevices: 1,
      bandwidthLimitGb: 10,
      serverTier: ServerTier.STANDARD,
      features: [
        '10 GB monthly encrypted data',
        '1 active device',
        'Standard WireGuard locations',
        'Strict no-activity-logs policy',
      ],
    },
    {
      code: 'PRO_MONTHLY',
      name: 'Dobby Pro Monthly',
      description: 'Unlimited high-speed WireGuard across all global nodes.',
      priceInrPaise: 29900, // INR 299.00
      priceUsdCents: 499,   // USD 4.99
      billingCycle: BillingCycle.MONTHLY,
      maxDevices: 5,
      bandwidthLimitGb: null,
      serverTier: ServerTier.ALL,
      features: [
        'Unlimited bandwidth',
        'Up to 5 simultaneous devices',
        'All global high-speed WireGuard nodes',
        'Priority routing & kill-switch support',
      ],
    },
    {
      code: 'PRO_YEARLY',
      name: 'Dobby Pro Yearly',
      description: 'Best value — save 33% with annual billing.',
      priceInrPaise: 239900, // INR 2,399.00
      priceUsdCents: 3999,   // USD 39.99
      billingCycle: BillingCycle.YEARLY,
      maxDevices: 5,
      bandwidthLimitGb: null,
      serverTier: ServerTier.ALL,
      features: [
        'Unlimited bandwidth',
        'Up to 5 simultaneous devices',
        'All global high-speed WireGuard nodes',
        '2 months free compared to monthly',
      ],
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: plan,
      create: plan,
    });
  }

  // Seed simulated VPN nodes for Phase 1-2 local development
  const existingNodes = await prisma.vpnNode.count();
  if (existingNodes === 0) {
    await prisma.vpnNode.createMany({
      data: [
        {
          name: 'Mumbai-01 (Simulated)',
          countryCode: 'IN',
          city: 'Mumbai',
          publicIp: '198.51.100.10',
          endpointPort: 51820,
          publicKey: 'SIMULATED_PUBKEY_IN_BOM_01_REPLACE_IN_PHASE_3=',
          tier: ServerTier.STANDARD,
          isSimulated: true,
        },
        {
          name: 'Singapore-01 (Simulated)',
          countryCode: 'SG',
          city: 'Singapore',
          publicIp: '198.51.100.20',
          endpointPort: 51820,
          publicKey: 'SIMULATED_PUBKEY_SG_SIN_01_REPLACE_IN_PHASE_3=',
          tier: ServerTier.ALL,
          isSimulated: true,
        },
        {
          name: 'Frankfurt-01 (Simulated)',
          countryCode: 'DE',
          city: 'Frankfurt',
          publicIp: '198.51.100.30',
          endpointPort: 51820,
          publicKey: 'SIMULATED_PUBKEY_DE_FRA_01_REPLACE_IN_PHASE_3=',
          tier: ServerTier.ALL,
          isSimulated: true,
        },
      ],
    });
  }

  // Seed test Admin and User accounts for local development
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@dobbyvpn.example' },
    update: {
      role: UserRole.ADMIN,
      name: 'Dobby Admin',
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
    },
    create: {
      email: 'admin@dobbyvpn.example',
      name: 'Dobby Admin',
      role: UserRole.ADMIN,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
      emailVerifiedAt: new Date(),
    },
  });

  const testUser = await prisma.user.upsert({
    where: { email: 'user@dobbyvpn.example' },
    update: {
      role: UserRole.USER,
      name: 'Dobby Test User',
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
    },
    create: {
      email: 'user@dobbyvpn.example',
      name: 'Dobby Test User',
      role: UserRole.USER,
      approvalStatus: ApprovalStatus.APPROVED,
      approvedAt: new Date(),
      emailVerifiedAt: new Date(),
    },
  });

  const [freePlan, proYearlyPlan] = await Promise.all([
    prisma.plan.findUnique({ where: { code: 'FREE' } }),
    prisma.plan.findUnique({ where: { code: 'PRO_YEARLY' } }),
  ]);

  if (proYearlyPlan) {
    const adminSub = await prisma.subscription.findFirst({
      where: { userId: adminUser.id, status: SubscriptionStatus.ACTIVE },
    });
    if (!adminSub) {
      await prisma.subscription.create({
        data: {
          userId: adminUser.id,
          planId: proYearlyPlan.id,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          autoRenew: true,
        },
      });
    }
  }

  if (freePlan) {
    const userSub = await prisma.subscription.findFirst({
      where: { userId: testUser.id, status: SubscriptionStatus.ACTIVE },
    });
    if (!userSub) {
      await prisma.subscription.create({
        data: {
          userId: testUser.id,
          planId: freePlan.id,
          status: SubscriptionStatus.ACTIVE,
          autoRenew: false,
        },
      });
    }
  }

  console.log('Seeded Dobby VPN plans, simulated VPN nodes, and test admin/user accounts.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
