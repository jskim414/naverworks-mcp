import path from "node:path";
import { config as loadDotenv } from "dotenv";
import { z } from "zod/v4";

const DEFAULT_SCOPES = ["mail", "file", "calendar", "contact"];

const ConfigSchema = z.object({
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  redirectPort: z.coerce.number().int().positive().default(5932),
  redirectUri: z.string().url(),
  scopes: z.array(z.string().min(1)).default(DEFAULT_SCOPES),
  envFile: z.string().min(1),
  authBaseUrl: z.string().url().default("https://auth.worksmobile.com/oauth2/v2.0"),
  apiBaseUrl: z.string().url().default("https://www.worksapis.com/v1.0"),
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  tokenExpiresAt: z.string().optional()
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(): AppConfig {
  const envFile = process.env.NAVERWORKS_ENV_FILE ?? path.resolve(process.cwd(), ".env");
  loadDotenv({ path: envFile, quiet: true });

  const redirectPort = process.env.NAVERWORKS_REDIRECT_PORT ?? "5932";
  const redirectUri =
    process.env.NAVERWORKS_REDIRECT_URI ?? `http://localhost:${redirectPort}/callback`;

  return ConfigSchema.parse({
    clientId: process.env.NAVERWORKS_CLIENT_ID,
    clientSecret: process.env.NAVERWORKS_CLIENT_SECRET,
    redirectPort,
    redirectUri,
    scopes: parseScopes(process.env.NAVERWORKS_SCOPES),
    envFile,
    authBaseUrl: process.env.NAVERWORKS_AUTH_BASE_URL,
    apiBaseUrl: process.env.NAVERWORKS_API_BASE_URL,
    accessToken: emptyToUndefined(process.env.NAVERWORKS_ACCESS_TOKEN),
    refreshToken: emptyToUndefined(process.env.NAVERWORKS_REFRESH_TOKEN),
    tokenExpiresAt: emptyToUndefined(process.env.NAVERWORKS_TOKEN_EXPIRES_AT)
  });
}

export function parseScopes(value: string | undefined): string[] {
  if (!value?.trim()) {
    return DEFAULT_SCOPES;
  }

  return value
    .split(/[,\s]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);
}

function emptyToUndefined(value: string | undefined): string | undefined {
  return value && value.trim().length > 0 ? value : undefined;
}

