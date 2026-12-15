import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __dobbyPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__dobbyPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__dobbyPrisma = prisma;
}
