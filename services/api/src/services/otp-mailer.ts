import { env } from '../config/env.js';

export interface OtpMailer {
  sendOtp(email: string, code: string, expiresMinutes: number): Promise<void>;
}

class ConsoleOtpMailer implements OtpMailer {
  async sendOtp(email: string, code: string, expiresMinutes: number): Promise<void> {
    console.info(
      `[DobbyVPN OTP] To: ${email} | Code: ${code} | Expires in ${expiresMinutes}m`,
    );
  }
}

class ResendOtpMailer implements OtpMailer {
  async sendOtp(email: string, code: string, expiresMinutes: number): Promise<void> {
    if (!env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is required when OTP_PROVIDER=resend');
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [email],
        subject: 'Your Dobby VPN verification code',
        html: `<p>Your Dobby VPN login code is <strong>${code}</strong>.</p><p>It expires in ${expiresMinutes} minutes.</p>`,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Resend API error (${res.status}): ${body}`);
    }
  }
}

export const otpMailer: OtpMailer =
  env.OTP_PROVIDER === 'resend' ? new ResendOtpMailer() : new ConsoleOtpMailer();
