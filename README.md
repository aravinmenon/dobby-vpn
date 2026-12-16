# Dobby VPN

Encrypted WireGuard VPN platform with an India-first (`INR`) + multi-region architecture.

**Production deploy:** see [docs/DEPLOY_RENDER.md](docs/DEPLOY_RENDER.md) — Blueprint targets `https://dobby-vpn.onrender.com` + `https://dobby-vpn-api.onrender.com`.

## What's included (beyond Phase 1)

- User approval gate (`PENDING` / `APPROVED` / `REJECTED`)
- Admin console in `apps/web` (approve users, audit logs, server map)
- VPN control plane (nodes, peers, WireGuard config — simulated nodes)
- Marketing + dashboard web app
- Flutter mobile client (`apps/mobile`, not hosted on Render)

## Monorepo Structure

```text
dobby-vpn/
├── apps/
│   ├── web/                   # React + Vite marketing + dashboard + admin
│   └── mobile/                # Flutter Android + iOS client
├── services/
│   └── api/                   # Node.js + Fastify + Prisma + PostgreSQL
├── infra/
│   └── docker-compose.yml     # Local PostgreSQL 16 container
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEPLOY_RENDER.md       # Render.com Blueprint walkthrough
│   ├── PRIVACY_POLICY.md
│   └── TERMS_OF_SERVICE.md
├── render.yaml                # Render Blueprint (API + static web + Postgres)
└── .env.example
```

## Phase 1 Setup Guide

### 1. Configure Environment
```bash
cp .env.example .env
```
By default, `OTP_PROVIDER=console` logs OTP codes to the API terminal. Set `OTP_PROVIDER=smtp` with Office 365 `SMTP_*` values to send login codes by email. Render Free blocks outbound SMTP, so add Microsoft Graph `GRAPH_*` credentials for an HTTPS fallback on that plan. `DOBBYPAY_PROVIDER=mock` simulates checkouts.

### 2. Start PostgreSQL
```bash
npm run infra:up
```

### 3. Install Dependencies & Initialize Database
```bash
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
```

### 4. Run the API & Tests
```bash
npm run dev:api
npm run test:api
```

## Phase 1 API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API & PostgreSQL health check |
| `POST` | `/auth/otp/request` | Public | Request 6-digit email OTP |
| `POST` | `/auth/otp/verify` | Public | Verify OTP and issue JWT pair |
| `POST` | `/auth/google` | Public | Verify Google ID token and issue JWT pair |
| `POST` | `/auth/refresh` | Public | Rotate refresh token and issue new JWT pair |
| `POST` | `/auth/logout` | Public | Revoke refresh token |
| `GET` | `/auth/me` | Bearer | Get authenticated user profile |
| `GET` | `/plans` | Public | List active Free & Pro plans |
| `GET` | `/subscriptions/me` | Bearer | Get active user subscription |
| `POST` | `/subscriptions/checkout` | Bearer | Upgrade plan via DobbyPay (`mock` in Phase 1) |
