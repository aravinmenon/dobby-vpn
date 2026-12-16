# Dobby VPN — System Architecture (Phase 1)

## High-Level Architecture

```mermaid
flowchart LR
  Mobile["Flutter Mobile App\n(Android / iOS - Phase 2)"] -->|HTTPS + Bearer JWT| API
  Admin["React + Vite Admin\n(TypeScript - Phase 2)"] -->|HTTPS + Bearer JWT| API

  subgraph Backend["services/api (Node.js + Fastify + Prisma)"]
    API["Fastify API Gateway"]
    Auth["Auth Service\n(Email OTP + Google OAuth + JWT)"]
    Plans["Plans & Subscriptions\n(DobbyPay Abstraction)"]
    WG["WireGuard Control Plane\n(Simulated Phase 1-2 / Live Phase 3)"]
    API --> Auth
    API --> Plans
    API --> WG
  end

  Auth --> Mailer["OTP Mailer\n(Console / Resend / Office 365 SMTP)"]
  Plans --> DobbyPay["DobbyPay\n(Mock -> Razorpay UPI / PayPal)"]
  Backend --> DB[("PostgreSQL 16\n(local Docker / Render)")]
  WG -.->|Phase 3 Deploy| Nodes["WireGuard VPS Nodes\n(Mumbai / Singapore / Frankfurt)"]
```

## Hosting (Render)

- Web static: `dobby-vpn.onrender.com`
- API: `dobby-vpn-api.onrender.com`
- DB: Render Postgres (`DATABASE_URL`)

See [DEPLOY_RENDER.md](./DEPLOY_RENDER.md).

## Authentication & Session Flow

1. **Email OTP**:
   - Client calls `POST /auth/otp/request` with `{ email }`.
   - API generates a 6-digit CSPRNG code, stores `SHA-256(email:code)` in `OtpChallenge`, and dispatches via `ConsoleOtpMailer` (dev), `ResendOtpMailer`, or `SmtpOtpMailer` (Office 365).
   - Client calls `POST /auth/otp/verify` with `{ email, code }`.
   - API verifies using constant-time comparison, enforces max attempts (`5`), upserts the `User`, provisions a default `FREE` subscription if none exists, and returns a short-lived **JWT Access Token** (`15m`) + **JWT Refresh Token** (`30d`, stored hashed in `RefreshToken`).
2. **Google OAuth**:
   - Client obtains a Google ID token and sends `POST /auth/google` with `{ idToken }`.
   - API verifies the token via `google-auth-library`, links/creates `OAuthAccount`, and issues the same JWT session pair.
3. **Token Rotation & Logout**:
   - `POST /auth/refresh` revokes the used refresh token and issues a fresh pair.
   - `POST /auth/logout` revokes the active refresh token.

## Phase Roadmap

- **Phase 1 (Current):** Monorepo, PostgreSQL + Prisma schema, Fastify Auth (Email OTP + Google + JWT), Free/Pro plans, DobbyPay mock, architecture & legal docs.
- **Phase 2:** React + Vite Admin dashboard, Flutter mobile app, simulated WireGuard peer config generation, Razorpay UPI / PayPal wiring.
- **Phase 3:** Dockerized WireGuard node provisioning + deploy scripts for live VPS tunnels.
