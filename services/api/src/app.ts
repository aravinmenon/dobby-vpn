import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import { MailSendError } from './services/otp-mailer.js';
import { adminRoutes } from './routes/admin.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { plansRoutes } from './routes/plans.routes.js';
import { vpnRoutes } from './routes/vpn.routes.js';

const API_PATH_PREFIXES = [
  '/health',
  '/auth',
  '/plans',
  '/subscriptions',
  '/nodes',
  '/devices',
  '/admin',
] as const;

function isApiPath(urlPath: string): boolean {
  return API_PATH_PREFIXES.some(
    (prefix) => urlPath === prefix || urlPath.startsWith(`${prefix}/`),
  );
}

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });
  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  });
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request payload',
        issues: error.issues,
      });
    }

    if (error instanceof MailSendError) {
      app.log.error(error.cause ?? error);
      return reply.code(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }

    app.log.error(error);
    return reply.code(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    });
  });

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(plansRoutes);
  await app.register(vpnRoutes);
  await app.register(adminRoutes);

  const webDist = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../../apps/web/dist',
  );
  const webIndex = path.join(webDist, 'index.html');
  const serveWeb = fs.existsSync(webIndex);

  if (serveWeb) {
    await app.register(fastifyStatic, {
      root: webDist,
      wildcard: false,
    });

    app.setNotFoundHandler((request, reply) => {
      const urlPath = request.url.split('?')[0] ?? '/';
      if (request.method === 'GET' && !isApiPath(urlPath)) {
        return reply.sendFile('index.html');
      }

      return reply.code(404).send({
        message: `Route ${request.method}:${urlPath} not found`,
        error: 'Not Found',
        statusCode: 404,
      });
    });
  }

  return app;
}
