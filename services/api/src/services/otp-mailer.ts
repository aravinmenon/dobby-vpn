import nodemailer from 'nodemailer';
import { env, type Env } from '../config/env.js';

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

class SmtpOtpMailer implements OtpMailer {
  private readonly transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    requireTLS: env.SMTP_PORT === 587,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
    tls: {
      servername: env.SMTP_HOST,
      minVersion: 'TLSv1.2',
    },
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  async sendOtp(email: string, code: string, expiresMinutes: number): Promise<void> {
    const from = env.SMTP_FROM || env.EMAIL_FROM;
    const replyTo = env.SMTP_REPLYTO || env.SMTP_USER;

    await this.transporter.sendMail({
      from,
      to: email,
      replyTo,
      subject: 'Your Dobby VPN verification code',
      text: `Your Dobby VPN login code is ${code}. It expires in ${expiresMinutes} minutes.`,
      html: `<p>Your Dobby VPN login code is <strong>${code}</strong>.</p><p>It expires in ${expiresMinutes} minutes.</p>`,
    });
  }
}

function createOtpMailer(provider: Env['OTP_PROVIDER']): OtpMailer {
  switch (provider) {
    case 'console':
      return new ConsoleOtpMailer();
    case 'resend':
      return new ResendOtpMailer();
    case 'smtp':
      return new SmtpOtpMailer();
    default: {
      const exhaustive: never = provider;
      throw new Error(`Unsupported OTP provider: ${exhaustive}`);
    }
  }
}

export const otpMailer: OtpMailer = createOtpMailer(env.OTP_PROVIDER);
