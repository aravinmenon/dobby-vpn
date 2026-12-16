import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    HOST: z.string().default('0.0.0.0'),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
    DATABASE_URL: z
      .string()
      .min(1)
      .default('postgresql://dobby:dobby_dev_password@localhost:5432/dobby_vpn'),

    JWT_ACCESS_SECRET: z
      .string()
      .min(16)
      .default('dev_access_secret_change_me_in_production_32chars'),
    JWT_REFRESH_SECRET: z
      .string()
      .min(16)
      .default('dev_refresh_secret_change_me_in_production_32chars'),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),

    OTP_PROVIDER: z.enum(['console', 'resend', 'smtp']).default('console'),
    OTP_EXPIRES_MINUTES: z.coerce.number().int().positive().default(10),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
    RESEND_API_KEY: z.string().optional().default(''),
    EMAIL_FROM: z.string().default('noreply@dobbyvpn.example'),

    SMTP_HOST: z.string().optional().default(''),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASS: z.string().optional().default(''),
    SMTP_FROM: z.string().optional().default(''),
    SMTP_REPLYTO: z.string().optional().default(''),

    GRAPH_TENANT_ID: z.string().optional().default(''),
    GRAPH_CLIENT_ID: z.string().optional().default(''),
    GRAPH_CLIENT_SECRET: z.string().optional().default(''),

    GOOGLE_CLIENT_ID: z.string().optional().default(''),

    DOBBYPAY_PROVIDER: z.enum(['mock', 'razorpay', 'paypal']).default('mock'),
  })
  .superRefine((val, ctx) => {
    if (val.OTP_PROVIDER !== 'smtp') return;

    const required = [
      ['SMTP_HOST', val.SMTP_HOST],
      ['SMTP_USER', val.SMTP_USER],
      ['SMTP_PASS', val.SMTP_PASS],
    ] as const;

    for (const [key, value] of required) {
      if (!value) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is required when OTP_PROVIDER=smtp`,
        });
      }
    }

    const graphFields = [
      ['GRAPH_TENANT_ID', val.GRAPH_TENANT_ID],
      ['GRAPH_CLIENT_ID', val.GRAPH_CLIENT_ID],
      ['GRAPH_CLIENT_SECRET', val.GRAPH_CLIENT_SECRET],
    ] as const;
    const graphSet = graphFields.filter(([, value]) => Boolean(value));
    if (graphSet.length > 0 && graphSet.length < graphFields.length) {
      for (const [key, value] of graphFields) {
        if (!value) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [key],
            message: `${key} is required when any Microsoft Graph mail credential is set`,
          });
        }
      }
    }
  });

export function graphMailConfigured(value: Pick<Env, 'GRAPH_TENANT_ID' | 'GRAPH_CLIENT_ID' | 'GRAPH_CLIENT_SECRET'> = env): boolean {
  return Boolean(value.GRAPH_TENANT_ID && value.GRAPH_CLIENT_ID && value.GRAPH_CLIENT_SECRET);
}

export type Env = z.infer<typeof envSchema>;
export const env: Env = envSchema.parse(process.env);
