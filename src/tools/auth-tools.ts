import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import type { OAuthClient } from "../auth/oauth.js";
import type { EnvTokenStore } from "../auth/token-store.js";
import { asToolResult, formatToolError } from "./result.js";

export function registerAuthTools(server: McpServer, oauth: OAuthClient, tokenStore: EnvTokenStore): void {
  server.registerTool(
    "naverworks_auth_start",
    {
      title: "Start NAVER WORKS OAuth",
      description: "Create a NAVER WORKS OAuth authorization URL. Optionally wait for localhost callback and store tokens.",
      inputSchema: {
        waitForCallback: z.boolean().default(false),
        timeoutSeconds: z.number().int().min(30).max(600).default(180)
      }
    },
    async ({ waitForCallback, timeoutSeconds }) => {
      try {
        const start = oauth.createAuthorizationUrl();
        if (!waitForCallback) {
          return asToolResult(start);
        }

        const callback = await oauth.waitForCallback(timeoutSeconds * 1000);
        if (callback.state !== start.state) {
          throw new Error("OAuth state mismatch. Authentication was rejected.");
        }

        const token = await oauth.exchangeCode(callback.code);
        return asToolResult({
          authorizationUrl: start.authorizationUrl,
          redirectUri: start.redirectUri,
          authenticated: true,
          expiresAt: token.expiresAt,
          scopes: token.scopes
        });
      } catch (error) {
        return { ...asToolResult(formatToolError(error)), isError: true };
      }
    }
  );

  server.registerTool(
    "naverworks_auth_exchange",
    {
      title: "Exchange NAVER WORKS OAuth Code",
      description: "Exchange an authorization code for access and refresh tokens, then save them to .env.",
      inputSchema: {
        code: z.string().min(1)
      }
    },
    async ({ code }) => {
      try {
        const token = await oauth.exchangeCode(code);
        return asToolResult({
          authenticated: true,
          expiresAt: token.expiresAt,
          scopes: token.scopes
        });
      } catch (error) {
        return { ...asToolResult(formatToolError(error)), isError: true };
      }
    }
  );

  server.registerTool(
    "naverworks_auth_status",
    {
      title: "NAVER WORKS Auth Status",
      description: "Show local NAVER WORKS token status without exposing token values.",
      inputSchema: {}
    },
    async () => {
      try {
        const token = await tokenStore.read();
        return asToolResult({
          authenticated: Boolean(token.accessToken),
          hasRefreshToken: Boolean(token.refreshToken),
          expiresAt: token.expiresAt,
          scopes: token.scopes
        });
      } catch (error) {
        return { ...asToolResult(formatToolError(error)), isError: true };
      }
    }
  );

  server.registerTool(
    "naverworks_auth_logout",
    {
      title: "Clear NAVER WORKS Local Tokens",
      description: "Remove locally stored access and refresh tokens from .env.",
      inputSchema: {}
    },
    async () => {
      try {
        await oauth.revokeLocal();
        return asToolResult({ authenticated: false });
      } catch (error) {
        return { ...asToolResult(formatToolError(error)), isError: true };
      }
    }
  );
}

