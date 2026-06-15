import fs from "node:fs/promises";
import { parse } from "dotenv";
import type { AppConfig } from "../config.js";

export interface TokenSet {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  scopes?: string[];
}

const TOKEN_KEYS = [
  "NAVERWORKS_ACCESS_TOKEN",
  "NAVERWORKS_REFRESH_TOKEN",
  "NAVERWORKS_TOKEN_EXPIRES_AT",
  "NAVERWORKS_SCOPES"
] as const;

export class EnvTokenStore {
  constructor(private readonly config: AppConfig) {}

  async read(): Promise<TokenSet> {
    const env = await this.readEnv();
    return {
      accessToken: env.NAVERWORKS_ACCESS_TOKEN || this.config.accessToken,
      refreshToken: env.NAVERWORKS_REFRESH_TOKEN || this.config.refreshToken,
      expiresAt: env.NAVERWORKS_TOKEN_EXPIRES_AT || this.config.tokenExpiresAt,
      scopes: parseScopeString(env.NAVERWORKS_SCOPES)
    };
  }

  async write(tokens: TokenSet): Promise<void> {
    const raw = await this.readEnvRaw();
    const lines = raw.length > 0 ? raw.split(/\r?\n/) : [];
    const updates: Record<string, string> = {
      NAVERWORKS_ACCESS_TOKEN: tokens.accessToken ?? "",
      NAVERWORKS_REFRESH_TOKEN: tokens.refreshToken ?? "",
      NAVERWORKS_TOKEN_EXPIRES_AT: tokens.expiresAt ?? "",
      NAVERWORKS_SCOPES: tokens.scopes?.join(" ") ?? this.config.scopes.join(" ")
    };

    const seen = new Set<string>();
    const nextLines = lines.map((line) => {
      const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=/);
      if (!match) {
        return line;
      }

      const key = match[1];
      if (!(key in updates)) {
        return line;
      }

      seen.add(key);
      return `${key}=${updates[key]}`;
    });

    for (const key of TOKEN_KEYS) {
      if (!seen.has(key)) {
        nextLines.push(`${key}=${updates[key]}`);
      }
    }

    await fs.writeFile(this.config.envFile, `${nextLines.join("\n").replace(/\n+$/, "")}\n`, "utf8");
  }

  async clear(): Promise<void> {
    await this.write({
      accessToken: "",
      refreshToken: "",
      expiresAt: "",
      scopes: this.config.scopes
    });
  }

  private async readEnv(): Promise<Record<string, string>> {
    return parse(await this.readEnvRaw());
  }

  private async readEnvRaw(): Promise<string> {
    try {
      return await fs.readFile(this.config.envFile, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return "";
      }
      throw error;
    }
  }
}

function parseScopeString(value: string | undefined): string[] | undefined {
  if (!value?.trim()) {
    return undefined;
  }
  return value.split(/[,\s]+/).filter(Boolean);
}

