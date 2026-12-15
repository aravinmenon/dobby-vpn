import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';

export interface GoogleUserProfile {
  googleId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}

const oauthClient = new OAuth2Client(env.GOOGLE_CLIENT_ID || undefined);

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleUserProfile> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new Error('GOOGLE_CLIENT_ID is not configured');
  }

  const ticket = await oauthClient.verifyIdToken({
    idToken,
    audience: env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email) {
    throw new Error('Invalid Google ID token payload');
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name,
    avatarUrl: payload.picture,
  };
}
