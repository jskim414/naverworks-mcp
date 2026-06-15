import crypto from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { AppConfig } from "../config.js";
import type { EnvTokenStore, TokenSet } from "./token-store.js";

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  scope?: string;
  expires_in?: string | number;
  token_type?: string;
}

export interface AuthStartResult {
  authorizationUrl: string;
  state: string;
  nonce: string;
  redirectUri: string;
  token?: TokenSet;
}

export class OAuthClient {
  constructor(
    private readonly config: AppConfig,
    private readonly tokenStore: EnvTokenStore
  ) {}

  createAuthorizationUrl(state = randomId(), nonce = randomId()): AuthStartResult {
    const url = new URL(`${this.config.authBaseUrl}/authorize`);
    url.searchParams.set("client_id", this.config.clientId);
    url.searchParams.set("redirect_uri", this.config.redirectUri);
    url.searchParams.set("scope", this.config.scopes.join(" "));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);

    return {
      authorizationUrl: url.toString(),
      state,
      nonce,
      redirectUri: this.config.redirectUri
    };
  }

  async waitForCallback(timeoutMs: number): Promise<{ code: string; state?: string }> {
    const callbackUrl = new URL(this.config.redirectUri);
    const port = Number(callbackUrl.port || this.config.redirectPort);
    const path = callbackUrl.pathname;

    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        server.close();
        reject(new Error(`OAuth callback timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      const server = http.createServer((req, res) => {
        try {
          const requestUrl = new URL(req.url ?? "/", `http://localhost:${port}`);
          if (requestUrl.pathname !== path) {
            res.writeHead(404).end("Not found");
            return;
          }

          const code = requestUrl.searchParams.get("code");
          const state = requestUrl.searchParams.get("state") ?? undefined;
          const error = requestUrl.searchParams.get("error");

          if (error) {
            res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
            res.end(`NAVER WORKS OAuth error: ${error}`);
            clearTimeout(timer);
            server.close();
            reject(new Error(`OAuth callback returned error: ${error}`));
            return;
          }

          if (!code) {
            res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Missing code");
            return;
          }

          res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("NAVER WORKS authentication complete. You can close this window.");
          clearTimeout(timer);
          server.close();
          resolve({ code, state });
        } catch (error) {
          clearTimeout(timer);
          server.close();
          reject(error);
        }
      });

      server.once("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });

      server.listen(port, callbackUrl.hostname || "localhost");
    });
  }

  async exchangeCode(code: string): Promise<TokenSet> {
    return await this.requestToken({
      grant_type: "authorization_code",
      code,
      redirect_uri: this.config.redirectUri
    });
  }

  async refresh(refreshToken: string): Promise<TokenSet> {
    return await this.requestToken({
      grant_type: "refresh_token",
      refresh_token: refreshToken
    });
  }

  async getValidAccessToken(): Promise<string> {
    const tokens = await this.tokenStore.read();
    if (!tokens.accessToken) {
      throw new Error("NAVER WORKS is not authenticated. Run naverworks_auth_start first.");
    }

    if (!isExpiringSoon(tokens.expiresAt)) {
      return tokens.accessToken;
    }

    if (!tokens.refreshToken) {
      throw new Error("Access token is expired and no refresh token is available.");
    }

    const refreshed = await this.refresh(tokens.refreshToken);
    return refreshed.accessToken ?? tokens.accessToken;
  }

  async revokeLocal(): Promise<void> {
    await this.tokenStore.clear();
  }

  private async requestToken(params: Record<string, string>): Promise<TokenSet> {
    const form = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      ...params
    });

    const response = await fetch(`${this.config.authBaseUrl}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`OAuth token request failed (${response.status}): ${body}`);
    }

    const body = (await response.json()) as TokenResponse;
    const current = await this.tokenStore.read();
    const tokenSet: TokenSet = {
      accessToken: body.access_token,
      refreshToken: body.refresh_token ?? current.refreshToken,
      expiresAt: expiresAtFromNow(body.expires_in),
      scopes: body.scope ? body.scope.split(/[,\s]+/).filter(Boolean) : this.config.scopes
    };

    await this.tokenStore.write(tokenSet);
    return tokenSet;
  }
}

function randomId(): string {
  return crypto.randomBytes(18).toString("base64url");
}

function expiresAtFromNow(expiresIn: string | number | undefined): string | undefined {
  if (expiresIn === undefined) {
    return undefined;
  }

  const seconds = Number(expiresIn);
  if (!Number.isFinite(seconds)) {
    return undefined;
  }

  return new Date(Date.now() + seconds * 1000).toISOString();
}

function isExpiringSoon(expiresAt: string | undefined): boolean {
  if (!expiresAt) {
    return false;
  }

  const expires = Date.parse(expiresAt);
  if (!Number.isFinite(expires)) {
    return false;
  }

  return expires - Date.now() < 60_000;
}

