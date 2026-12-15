import { ApprovalStatus, UserRole } from '@prisma/client';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyAccessToken, type AccessTokenPayload } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AccessTokenPayload;
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    await reply.code(401).send({
      error: 'UNAUTHORIZED',
      message: 'Missing or malformed Authorization header',
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    request.authUser = verifyAccessToken(token);
  } catch {
    await reply.code(401).send({
      error: 'UNAUTHORIZED',
      message: 'Invalid or expired access token',
    });
  }
}

export async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  if (request.authUser?.role !== UserRole.ADMIN) {
    await reply.code(403).send({
      error: 'FORBIDDEN',
      message: 'Admin access required',
    });
  }
}

export async function requireApproved(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.authUser?.sub;
  if (!userId) {
    await reply.code(401).send({ error: 'UNAUTHORIZED', message: 'Unauthorized' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { approvalStatus: true },
  });

  if (!user || user.approvalStatus !== ApprovalStatus.APPROVED) {
    await reply.code(403).send({
      error: 'APPROVAL_REQUIRED',
      message:
        user?.approvalStatus === ApprovalStatus.REJECTED
          ? 'Your account access was declined by an administrator.'
          : 'Your account is pending admin approval.',
    });
  }
}
