import assert from 'node:assert/strict';
import test from 'node:test';
import { Currency, PaymentProvider, PaymentStatus } from '@prisma/client';
import {
  generateOpaqueToken,
  generateOtpCode,
  sha256,
  timingSafeEqualHex,
} from '../src/lib/crypto.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../src/lib/jwt.js';
import { getDobbyPayProvider } from '../src/services/dobbypay.js';

test('generateOtpCode returns a 6-digit numeric string', () => {
  for (let i = 0; i < 20; i++) {
    const code = generateOtpCode();
    assert.match(code, /^\d{6}$/);
  }
});

test('sha256 + timingSafeEqualHex verifies matching hashes and rejects mismatches', () => {
  const hashA = sha256('user@example.com:123456');
  const hashB = sha256('user@example.com:123456');
  const hashC = sha256('user@example.com:654321');

  assert.equal(timingSafeEqualHex(hashA, hashB), true);
  assert.equal(timingSafeEqualHex(hashA, hashC), false);
});

test('signAccessToken and verifyAccessToken round-trip payload', () => {
  const token = signAccessToken({
    sub: 'user_123',
    email: 'dobby@example.com',
    role: 'USER',
  });
  const decoded = verifyAccessToken(token);
  assert.equal(decoded.sub, 'user_123');
  assert.equal(decoded.email, 'dobby@example.com');
  assert.equal(decoded.role, 'USER');
  assert.equal(decoded.type, 'access');
});

test('signRefreshToken and verifyRefreshToken round-trip payload', () => {
  const jti = generateOpaqueToken(8);
  const token = signRefreshToken('user_123', jti);
  const decoded = verifyRefreshToken(token);
  assert.equal(decoded.sub, 'user_123');
  assert.equal(decoded.jti, jti);
  assert.equal(decoded.type, 'refresh');
});

test('MockDobbyPayProvider returns a succeeded mock transaction', async () => {
  const provider = getDobbyPayProvider();
  const result = await provider.createAndConfirmCheckout({
    userId: 'user_123',
    planCode: 'PRO_MONTHLY',
    amount: 29900,
    currency: Currency.INR,
  });

  assert.equal(result.provider, PaymentProvider.MOCK);
  assert.equal(result.status, PaymentStatus.SUCCEEDED);
  assert.ok(result.externalOrderId.startsWith('dobby_mock_ord_'));
  assert.ok(result.externalPaymentId.startsWith('dobby_mock_pay_'));
});
