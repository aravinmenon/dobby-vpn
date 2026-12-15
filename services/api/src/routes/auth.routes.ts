import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/authenticate.js';
import {
  AuthError,
  loginWithGoogle,
  refreshSession,
  requestEmailOtp,
  revokeRefreshToken,
  verifyEmailOtp,
} from '../services/auth.service.js';

const otpRequestSchema = z.object({
  email: z.string().email(),
});

const otpVerifySchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  deviceName: z.string().max(100).optional(),
});

const googleLoginSchema = z.object({
  idToken: z.string().min(10),
  deviceName: z.string().max(100).optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
  deviceName: z.string().max(100).optional(),
});

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/auth/otp/request', async (request, reply) => {
    const body = otpRequestSchema.parse(request.body);
    const result = await requestEmailOtp(body.email);
    return reply.code(200).send({
      message: 'Verification code sent',
      expiresMinutes: result.expiresMinutes,
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  });

  app.post('/auth/otp/verify', async (request, reply) => {
    const body = otpVerifySchema.parse(request.body);
    try {
      const session = await verifyEmailOtp(body.email, body.code, body.deviceName);
      return reply.code(200).send(session);
    } catch (err) {
      if (err instanceof AuthError) {
        return reply.code(err.statusCode).send({ error: err.code, message: err.message });
      }
      throw err;
    }
  });

  app.post('/auth/google', async (request, reply) => {
    const body = googleLoginSchema.parse(request.body);
    try {
      const session = await loginWithGoogle(body.idToken, body.deviceName);
      return reply.code(200).send(session);
    } catch (err) {
      return reply.code(401).send({
        error: 'GOOGLE_AUTH_FAILED',
        message: err instanceof Error ? err.message : 'Google authentication failed',
      });
    }
  });

  app.post('/auth/refresh', async (request, reply) => {
    const body = refreshSchema.parse(request.body);
    try {
      const session = await refreshSession(body.refreshToken, body.deviceName);
      return reply.code(200).send(session);
    } catch (err) {
      if (err instanceof AuthError) {
        return reply.code(err.statusCode).send({ error: err.code, message: err.message });
      }
      throw err;
    }
  });

  app.post('/auth/logout', async (request, reply) => {
    const body = refreshSchema.pick({ refreshToken: true }).parse(request.body);
    await revokeRefreshToken(body.refreshToken);
    return reply.code(204).send();
  });

  app.get('/auth/me', { preHandler: [authenticate] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        role: true,
        approvalStatus: true,
        approvedAt: true,
        emailVerifiedAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      return reply.code(404).send({ error: 'NOT_FOUND', message: 'User not found' });
    }
    return reply.send({ user });
  });
}
