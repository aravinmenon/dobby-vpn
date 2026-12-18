import dns from 'node:dns';
import { env } from './config/env.js';
import { buildApp } from './app.js';
import { prisma } from './lib/prisma.js';
import { ensureBootstrapAccounts } from './services/bootstrap.service.js';

dns.setDefaultResultOrder('ipv4first');

async function start() {
  const app = await buildApp();

  const shutdown = async () => {
    app.log.info('Shutting down Dobby VPN API...');
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  try {
    await ensureBootstrapAccounts();
    app.log.info('Bootstrap accounts ready (admin@dobbyvpn.example, user@dobbyvpn.example)');
    await app.listen({ port: env.PORT, host: env.HOST });
    app.log.info(`Dobby VPN API listening on http://${env.HOST}:${env.PORT}`);
  } catch (err) {
    app.log.error(err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

start();
