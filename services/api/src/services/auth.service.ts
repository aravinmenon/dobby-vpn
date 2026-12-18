import { OAuthProvider, SubscriptionStatus, type User } from '@prisma/client';
import { env } from '../config/env.js';
import {
  generateOpaqueToken,
  generateOtpCode,
  sha256,
  timingSafeEqualHex,
} from '../lib/crypto.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { verifyGoogleIdToken } from './google-oauth.js';
import { MailSendError, mailFailureMessage, otpMailer } from './otp-mailer.js';

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
    public readonly code: string = 'AUTH_ERROR',
  ) {
    super(message);
  }
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    avatarUrl: string | null;
    role: string;
    approvalStatus: string;
  };
}

async function ensureFreeSubscription(userId: string): Promise<void> {
  const existing = await prisma.subscription.findFirst({
    where: { userId, status: SubscriptionStatus.ACTIVE },
  });
  if (existing) return;

  const freePlan = await prisma.plan.findUnique({ where: { code: 'FREE' } });
  if (!freePlan) return;

  await prisma.subscription.create({
    data: {
      userId,
      planId: freePlan.id,
      status: SubscriptionStatus.ACTIVE,
      autoRenew: false,
    },
  });
}

async function issueSession(
  user: User,
  deviceName?: string,
): Promise<AuthSessionResponse> {
  await ensureFreeSubscription(user.id);

  const rawTokenId = generateOpaqueToken(16);
  const refreshToken = signRefreshToken(user.id, rawTokenId);
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      deviceName: deviceName ?? 'unknown',
      expiresAt,
    },
  });

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      approvalStatus: user.approvalStatus,
    },
  };
}

export async function requestEmailOtp(
  rawEmail: string,
): Promise<{ expiresMinutes: number; devOtp?: string }> {
  const email = rawEmail.trim().toLowerCase();
  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000);

  await prisma.otpChallenge.create({
    data: {
      email,
      codeHash: sha256(`${email}:${code}`),
      expiresAt,
    },
  });

  try {
    await otpMailer.sendOtp(email, code, env.OTP_EXPIRES_MINUTES);
  } catch (err) {
    if (err instanceof MailSendError) throw err;
    throw new MailSendError(mailFailureMessage(err), { cause: err });
  }
  // Console provider never sends email; return the code so login can complete
  // on hosts that block SMTP (e.g. Render Free). Switch to smtp/resend + Graph for real mail.
  const exposeOtp = env.OTP_PROVIDER === 'console';
  return {
    expiresMinutes: env.OTP_EXPIRES_MINUTES,
    ...(exposeOtp ? { devOtp: code } : {}),
  };
}

export async function verifyEmailOtp(
  rawEmail: string,
  code: string,
  deviceName?: string,
): Promise<AuthSessionResponse> {
  const email = rawEmail.trim().toLowerCase();
  const challenge = await prisma.otpChallenge.findFirst({
    where: { email, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) {
    throw new AuthError('No active OTP challenge found', 400, 'OTP_NOT_FOUND');
  }
  if (challenge.expiresAt < new Date()) {
    throw new AuthError('OTP has expired', 400, 'OTP_EXPIRED');
  }
  if (challenge.attempts >= env.OTP_MAX_ATTEMPTS) {
    throw new AuthError('Too many failed OTP attempts', 429, 'OTP_MAX_ATTEMPTS');
  }

  const candidateHash = sha256(`${email}:${code.trim()}`);
  const isValid = timingSafeEqualHex(candidateHash, challenge.codeHash);

  if (!isValid) {
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AuthError('Invalid verification code', 401, 'OTP_INVALID');
  }

  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  const user = await prisma.user.upsert({
    where: { email },
    update: { emailVerifiedAt: new Date() },
    create: { email, emailVerifiedAt: new Date() },
  });

  return issueSession(user, deviceName);
}

export async function loginWithGoogle(
  idToken: string,
  deviceName?: string,
): Promise<AuthSessionResponse> {
  const profile = await verifyGoogleIdToken(idToken);

  const existingOAuth = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider: OAuthProvider.GOOGLE,
        providerAccountId: profile.googleId,
      },
    },
    include: { user: true },
  });

  if (existingOAuth) {
    return issueSession(existingOAuth.user, deviceName);
  }

  const user = await prisma.user.upsert({
    where: { email: profile.email },
    update: {
      name: profile.name ?? undefined,
      avatarUrl: profile.avatarUrl ?? undefined,
      emailVerifiedAt: new Date(),
    },
    create: {
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.oAuthAccount.create({
    data: {
      userId: user.id,
      provider: OAuthProvider.GOOGLE,
      providerAccountId: profile.googleId,
    },
  });

  return issueSession(user, deviceName);
}

export async function refreshSession(
  rawRefreshToken: string,
  deviceName?: string,
): Promise<AuthSessionResponse> {
  try {
    verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AuthError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = sha256(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new AuthError('Refresh token expired or revoked', 401, 'REVOKED_REFRESH_TOKEN');
  }

  // Rotate refresh token
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  return issueSession(stored.user, deviceName ?? stored.deviceName ?? undefined);
}

export async function revokeRefreshToken(rawRefreshToken: string): Promise<void> {
  const tokenHash = sha256(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
