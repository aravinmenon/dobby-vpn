import { ApprovalStatus, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

const BOOTSTRAP_ACCOUNTS = [
  {
    email: 'admin@dobbyvpn.example',
    name: 'Dobby Admin',
    role: UserRole.ADMIN,
  },
  {
    email: 'user@dobbyvpn.example',
    name: 'Dobby Test User',
    role: UserRole.USER,
  },
] as const;

/** Ensure demo admin/user accounts exist and are approved (Render often has no shell seed). */
export async function ensureBootstrapAccounts(): Promise<void> {
  for (const account of BOOTSTRAP_ACCOUNTS) {
    await prisma.user.upsert({
      where: { email: account.email },
      update: {
        name: account.name,
        role: account.role,
        approvalStatus: ApprovalStatus.APPROVED,
        approvedAt: new Date(),
        emailVerifiedAt: new Date(),
      },
      create: {
        email: account.email,
        name: account.name,
        role: account.role,
        approvalStatus: ApprovalStatus.APPROVED,
        approvedAt: new Date(),
        emailVerifiedAt: new Date(),
      },
    });
  }
}
