import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import type { ContactApi } from "../naverworks/contact.js";
import { asToolResult, formatToolError } from "./result.js";

export function registerContactTools(server: McpServer, contact: ContactApi): void {
  server.registerTool(
    "naverworks_contact_list",
    {
      title: "List Contacts",
      description: "List NAVER WORKS contacts accessible to a user.",
      inputSchema: {
        userId: z.string().default("me"),
        count: z.number().int().min(1).max(500).optional(),
        cursor: z.string().optional(),
        accessibleRange: z.enum(["ALL", "MEMBER"]).optional(),
        contactTagId: z.string().optional(),
        email: z.string().optional(),
        telephone: z.string().optional(),
        orderBy: z.string().optional(),
        searchDateType: z.enum(["CREATED_TIME", "MODIFIED_TIME"]).optional(),
        startDateTime: z.string().optional(),
        endDateTime: z.string().optional()
      }
    },
    async ({ userId, ...query }) => safe(() => contact.list(userId, query))
  );

  server.registerTool(
    "naverworks_contact_get",
    {
      title: "Get Contact",
      description: "Get a NAVER WORKS contact by contact ID.",
      inputSchema: {
        contactId: z.string().min(1)
      }
    },
    async ({ contactId }) => safe(() => contact.get(contactId))
  );

  server.registerTool(
    "naverworks_contact_create",
    {
      title: "Create Contact",
      description: "Create a NAVER WORKS contact. Payload is passed to the NAVER WORKS API.",
      inputSchema: {
        payload: z.record(z.string(), z.unknown())
      }
    },
    async ({ payload }) => safe(() => contact.create(payload))
  );

  server.registerTool(
    "naverworks_contact_update",
    {
      title: "Update Contact",
      description: "Update a NAVER WORKS contact. Payload is passed to the NAVER WORKS API.",
      inputSchema: {
        contactId: z.string().min(1),
        partial: z.boolean().default(true),
        payload: z.record(z.string(), z.unknown())
      }
    },
    async ({ contactId, partial, payload }) => safe(() => contact.update(contactId, payload, partial))
  );

  server.registerTool(
    "naverworks_contact_delete",
    {
      title: "Delete Contact",
      description: "Delete a NAVER WORKS contact.",
      inputSchema: {
        contactId: z.string().min(1)
      }
    },
    async ({ contactId }) => safe(() => contact.delete(contactId))
  );

  server.registerTool(
    "naverworks_contact_list_tags",
    {
      title: "List Contact Tags",
      description: "List NAVER WORKS contact tags accessible to a user.",
      inputSchema: {
        userId: z.string().default("me"),
        count: z.number().int().min(1).max(500).optional(),
        cursor: z.string().optional()
      }
    },
    async ({ userId, count, cursor }) => safe(() => contact.listTags(userId, { count, cursor }))
  );
}

async function safe(fn: () => Promise<unknown>) {
  try {
    return asToolResult(await fn());
  } catch (error) {
    return { ...asToolResult(formatToolError(error)), isError: true };
  }
}

