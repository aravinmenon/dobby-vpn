import nodemailer from 'nodemailer';
import { env, graphMailConfigured, type Env } from '../config/env.js';

export interface OtpMailer {
  sendOtp(email: string, code: string, expiresMinutes: number): Promise<void>;
}

export class MailSendError extends Error {
  readonly statusCode = 502;
  readonly code = 'MAIL_SEND_FAILED';

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'MailSendError';
  }
}

const SMTP_UNREACHABLE_CODES = new Set([
  'ETIMEDOUT',
  'ENETUNREACH',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ESOCKET',
  'ECONNECTION',
  'ETLS',
]);

export function collectErrorCodes(err: unknown, seen = new Set<unknown>()): string[] {
  if (!err || typeof err !== 'object' || seen.has(err)) return [];
  seen.add(err);

  const codes: string[] = [];
  if ('code' in err && typeof err.code === 'string') {
    codes.push(err.code);
  }
  if ('cause' in err) {
    codes.push(...collectErrorCodes(err.cause, seen));
  }
  if ('errors' in err && Array.isArray(err.errors)) {
    for (const item of err.errors) {
      codes.push(...collectErrorCodes(item, seen));
    }
  }
  return codes;
}

export function mailFailureMessage(err: unknown): string {
  const codes = collectErrorCodes(err);
  if (codes.some((code) => SMTP_UNREACHABLE_CODES.has(code))) {
    return 'Could not send the verification email. This server cannot reach Office 365 SMTP on ports 465 or 587.';
  }
  return 'Could not send the verification email.';
}

function otpSubject(): string {
  return 'Your Dobby VPN verification code';
}

function otpText(code: string, expiresMinutes: number): string {
  return `Your Dobby VPN login code is ${code}. It expires in ${expiresMinutes} minutes.`;
}

function otpHtml(code: string, expiresMinutes: number): string {
  return `<p>Your Dobby VPN login code is <strong>${code}</strong>.</p><p>It expires in ${expiresMinutes} minutes.</p>`;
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
        subject: otpSubject(),
        html: otpHtml(code, expiresMinutes),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Resend API error (${res.status}): ${body}`);
    }
  }
}

class GraphOtpMailer implements OtpMailer {
  private token: { value: string; expiresAt: number } | null = null;

  async sendOtp(email: string, code: string, expiresMinutes: number): Promise<void> {
    const accessToken = await this.getAccessToken();
    const mailbox = env.SMTP_USER;
    const replyTo = env.SMTP_REPLYTO || env.SMTP_USER;

    const res = await fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(mailbox)}/sendMail`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            subject: otpSubject(),
            body: {
              contentType: 'HTML',
              content: otpHtml(code, expiresMinutes),
            },
            toRecipients: [{ emailAddress: { address: email } }],
            replyTo: [{ emailAddress: { address: replyTo } }],
          },
          saveToSentItems: true,
        }),
      },
    );

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Microsoft Graph sendMail failed (${res.status}): ${body}`);
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now() + 60_000) {
      return this.token.value;
    }

    const body = new URLSearchParams({
      client_id: env.GRAPH_CLIENT_ID,
      client_secret: env.GRAPH_CLIENT_SECRET,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    });

    const res = await fetch(
      `https://login.microsoftonline.com/${encodeURIComponent(env.GRAPH_TENANT_ID)}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      },
    );

    const payload = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!res.ok || !payload.access_token) {
      throw new Error(
        `Microsoft Graph token request failed (${res.status}): ${payload.error ?? 'unknown_error'}`,
      );
    }

    this.token = {
      value: payload.access_token,
      expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000,
    };
    return this.token.value;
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
      subject: otpSubject(),
      text: otpText(code, expiresMinutes),
      html: otpHtml(code, expiresMinutes),
    });
  }
}

class Office365OtpMailer implements OtpMailer {
  private readonly smtp = new SmtpOtpMailer();
  private readonly graph = new GraphOtpMailer();

  async sendOtp(email: string, code: string, expiresMinutes: number): Promise<void> {
    if (graphMailConfigured()) {
      try {
        await this.smtp.sendOtp(email, code, expiresMinutes);
        return;
      } catch (smtpError) {
        const codes = collectErrorCodes(smtpError);
        const smtpUnreachable = codes.some((item) => SMTP_UNREACHABLE_CODES.has(item));
        if (!smtpUnreachable) {
          throw smtpError;
        }
        await this.graph.sendOtp(email, code, expiresMinutes);
        return;
      }
    }

    await this.smtp.sendOtp(email, code, expiresMinutes);
  }
}

function createOtpMailer(provider: Env['OTP_PROVIDER']): OtpMailer {
  switch (provider) {
    case 'console':
      return new ConsoleOtpMailer();
    case 'resend':
      return new ResendOtpMailer();
    case 'smtp':
      return new Office365OtpMailer();
    default: {
      const exhaustive: never = provider;
      throw new Error(`Unsupported OTP provider: ${exhaustive}`);
    }
  }
}

export const otpMailer: OtpMailer = createOtpMailer(env.OTP_PROVIDER);
