import { Currency, PaymentProvider, PaymentStatus } from '@prisma/client';
import { env } from '../config/env.js';
import { generateOpaqueToken } from '../lib/crypto.js';

export interface CheckoutInput {
  userId: string;
  planCode: string;
  amount: number;
  currency: Currency;
}

export interface CheckoutResult {
  provider: PaymentProvider;
  externalOrderId: string;
  externalPaymentId: string;
  status: PaymentStatus;
  checkoutUrl?: string;
  metadata: Record<string, unknown>;
}

export interface DobbyPayProvider {
  createAndConfirmCheckout(input: CheckoutInput): Promise<CheckoutResult>;
}

/**
 * Phase 1-2 simulated payment gateway.
 * Phase 3 will add RazorpayUpiProvider and PayPalProvider behind this interface.
 */
class MockDobbyPayProvider implements DobbyPayProvider {
  async createAndConfirmCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const orderId = `dobby_mock_ord_${generateOpaqueToken(8)}`;
    const paymentId = `dobby_mock_pay_${generateOpaqueToken(8)}`;
    return {
      provider: PaymentProvider.MOCK,
      externalOrderId: orderId,
      externalPaymentId: paymentId,
      status: PaymentStatus.SUCCEEDED,
      metadata: {
        mode: 'mock',
        planCode: input.planCode,
        note: 'Simulated DobbyPay transaction for local Phase 1-2 testing',
      },
    };
  }
}

export function getDobbyPayProvider(): DobbyPayProvider {
  switch (env.DOBBYPAY_PROVIDER) {
    case 'mock':
      return new MockDobbyPayProvider();
    case 'razorpay':
    case 'paypal':
      throw new Error(
        `DobbyPay provider "${env.DOBBYPAY_PROVIDER}" is reserved for Phase 2/3 integration. Use DOBBYPAY_PROVIDER=mock for Phase 1.`,
      );
  }
}
