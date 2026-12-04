type AuthEnvironment = {
  NODE_ENV?: string;
  NEXT_PHASE?: string;
  NEXTAUTH_URL?: string;
  AUTH_URL?: string;
};

export function validateProductionAuthUrl(env: AuthEnvironment = process.env) {
  if (env.NODE_ENV !== "production" || env.NEXT_PHASE === "phase-production-build") return;

  const authUrl = env.NEXTAUTH_URL || env.AUTH_URL;
  if (!authUrl) throw new Error("[auth] NEXTAUTH_URL or AUTH_URL must be configured in production.");

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(authUrl);
  } catch {
    throw new Error("[auth] NEXTAUTH_URL or AUTH_URL must be a valid URL.");
  }
  if (parsedUrl.protocol !== "https:") {
    throw new Error("[auth] The production authentication URL must use HTTPS.");
  }
}
