import type { Env } from './env.ts';

// The owner's GitHub account. An account id is public, so it needs no secret place.
const OWNER_GITHUB_ID = '139078586';

/** What the dashboard needs from the environment. A service that is not set up is undefined. */
export type AdminSettings = {
  /** The numeric id of the only GitHub account allowed in. */
  ownerId: number;
  /** The GitHub OAuth App. */
  oauthApp: { clientId: string; clientSecret: string } | undefined;
  cloudinary: { cloudName: string; apiKey: string; apiSecret: string } | undefined;
};

export function adminSettings(env: Env): AdminSettings {
  const { GITHUB_CLIENT_ID: clientId, GITHUB_CLIENT_SECRET: clientSecret } = env;
  return {
    ownerId: Number(env.OWNER_GITHUB_ID ?? OWNER_GITHUB_ID),
    oauthApp: clientId && clientSecret ? { clientId, clientSecret } : undefined,
    cloudinary: env.CLOUDINARY_URL ? cloudinaryOf(env.CLOUDINARY_URL) : undefined,
  };
}

/** The parts of a CLOUDINARY_URL, whose form loadEnv has checked. */
function cloudinaryOf(address: string) {
  const { username, password, host } = new URL(address);
  return { cloudName: host, apiKey: username, apiSecret: password };
}
