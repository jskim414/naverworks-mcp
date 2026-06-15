import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import type { QueryParams } from "../types.js";
import type { OAuthClient } from "../auth/oauth.js";
import { NaverworksApiError } from "./errors.js";

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: QueryParams;
  body?: unknown;
  redirect?: RequestRedirect;
}

export class NaverworksClient {
  constructor(
    private readonly config: AppConfig,
    private readonly oauth: OAuthClient
  ) {}

  async request<T = unknown>(apiPath: string, options: RequestOptions = {}): Promise<T> {
    const response = await this.requestRaw(apiPath, options);

    if (response.status === 204 || response.status === 202) {
      return { ok: true, status: response.status } as T;
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      return (await response.json()) as T;
    }

    return (await response.text()) as T;
  }

  async requestRaw(apiPath: string, options: RequestOptions = {}): Promise<Response> {
    const token = await this.oauth.getValidAccessToken();
    const url = this.buildUrl(apiPath, options.query);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`
    };

    let body: BodyInit | undefined;
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.body);
    }

    const response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body,
      redirect: options.redirect
    });

    if (!response.ok && !(response.status >= 300 && response.status < 400)) {
      const responseBody = await response.text();
      throw new NaverworksApiError(
        `NAVER WORKS API request failed (${response.status}) ${url.pathname}`,
        response.status,
        responseBody
      );
    }

    return response;
  }

  async downloadRedirect(apiPath: string, destinationPath: string): Promise<{ path: string; bytes: number }> {
    const response = await this.requestRaw(apiPath, { redirect: "manual" });
    const location = response.headers.get("location");
    if (!location) {
      throw new Error("Download API did not return a location header.");
    }

    const downloadResponse = await fetch(location);
    if (!downloadResponse.ok) {
      throw new Error(`Download URL failed (${downloadResponse.status}): ${await downloadResponse.text()}`);
    }

    const arrayBuffer = await downloadResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.mkdir(path.dirname(destinationPath), { recursive: true });
    await fs.writeFile(destinationPath, buffer);
    return { path: destinationPath, bytes: buffer.length };
  }

  private buildUrl(apiPath: string, query?: QueryParams): URL {
    const normalizedPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
    const url = new URL(`${this.config.apiBaseUrl}${normalizedPath}`);

    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }

    return url;
  }
}

