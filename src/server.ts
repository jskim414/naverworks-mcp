import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadConfig } from "./config.js";
import { OAuthClient } from "./auth/oauth.js";
import { EnvTokenStore } from "./auth/token-store.js";
import { NaverworksClient } from "./naverworks/client.js";
import { MailApi } from "./naverworks/mail.js";
import { DriveApi } from "./naverworks/drive.js";
import { CalendarApi } from "./naverworks/calendar.js";
import { ContactApi } from "./naverworks/contact.js";
import { registerAuthTools } from "./tools/auth-tools.js";
import { registerMailTools } from "./tools/mail-tools.js";
import { registerDriveTools } from "./tools/drive-tools.js";
import { registerCalendarTools } from "./tools/calendar-tools.js";
import { registerContactTools } from "./tools/contact-tools.js";
import { asToolResult } from "./tools/result.js";

export function createServer(): McpServer {
  const config = loadConfig();
  const tokenStore = new EnvTokenStore(config);
  const oauth = new OAuthClient(config, tokenStore);
  const client = new NaverworksClient(config, oauth);

  const server = new McpServer({
    name: "naverworks-mcp",
    version: "0.1.0"
  });

  server.registerTool(
    "naverworks_health",
    {
      title: "NAVER WORKS MCP Health",
      description: "Return basic MCP server health and configured scopes without exposing secrets.",
      inputSchema: {}
    },
    async () =>
      asToolResult({
        ok: true,
        apiBaseUrl: config.apiBaseUrl,
        redirectUri: config.redirectUri,
        scopes: config.scopes
      })
  );

  registerAuthTools(server, oauth, tokenStore);
  registerMailTools(server, new MailApi(client));
  registerDriveTools(server, new DriveApi(client));
  registerCalendarTools(server, new CalendarApi(client));
  registerContactTools(server, new ContactApi(client));

  return server;
}

