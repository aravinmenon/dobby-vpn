# Dobby VPN — Privacy Policy (Outline)

> **Status:** Phase 1 Draft Outline — review with legal counsel before public launch.

## 1. Core No-Logs Commitment
Dobby VPN is designed around a **strict no-activity-logs** principle:
- We **do not** log browsing history, DNS queries, destination IP addresses, traffic contents, or VPN session timestamps tied to traffic.
- WireGuard peer state is held in memory on VPN nodes only for active tunnel routing.

## 2. Data We Collect (Minimum Necessary)
- **Account Information:** Email address (for OTP / Google login), optional display name, and authentication provider ID.
- **Subscription & Billing Metadata:** Plan tier (`FREE`, `PRO_MONTHLY`, `PRO_YEARLY`), subscription status, and payment transaction references from DobbyPay (Razorpay/PayPal). We do not store raw card or UPI credentials.
- **Device & Peer Allocation:** User-provided device label and WireGuard public key / assigned tunnel IP for enforcing per-plan device limits.

## 3. How We Use Data
- Authenticate your account and prevent unauthorized access.
- Enforce plan entitlements (device count, server tier, bandwidth quota on Free tier).
- Process subscription payments and issue receipts.

## 4. Data Retention & Deletion
- Expired OTP challenges and revoked refresh tokens are periodically purged.
- You may request full account deletion, which removes your user profile, OAuth links, refresh tokens, and WireGuard peer records.

## 5. Contact
For privacy inquiries or deletion requests: `privacy@dobbyvpn.example`
