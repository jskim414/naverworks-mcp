import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import type { MailApi } from "../naverworks/mail.js";
import { asToolResult, formatToolError } from "./result.js";

const securityLevelSchema = z.enum(["General", "Restricted", "Confidential", "Non-business"]);

export function registerMailTools(server: McpServer, mail: MailApi): void {
  server.registerTool(
    "naverworks_mail_list_folders",
    {
      title: "List Mail Folders",
      description: "List NAVER WORKS mail folders.",
      inputSchema: { userId: z.string().default("me") }
    },
    async ({ userId }) => safe(() => mail.listFolders(userId))
  );

  server.registerTool(
    "naverworks_mail_list",
    {
      title: "List Mail Messages",
      description: "List messages in a NAVER WORKS mail folder.",
      inputSchema: {
        userId: z.string().default("me"),
        folderId: z.string().min(1),
        count: z.number().int().min(5).max(200).optional(),
        cursor: z.string().optional(),
        searchFilterType: z.enum(["all", "mark", "attach", "tome"]).optional(),
        isUnread: z.boolean().optional()
      }
    },
    async ({ userId, folderId, count, cursor, searchFilterType, isUnread }) =>
      safe(() => mail.listMessages(userId, folderId, { count, cursor, searchFilterType, isUnread }))
  );

  server.registerTool(
    "naverworks_mail_get",
    {
      title: "Get Mail Message",
      description: "Read a NAVER WORKS mail message.",
      inputSchema: {
        userId: z.string().default("me"),
        mailId: z.string().min(1),
        hasThreads: z.boolean().optional(),
        threadCount: z.number().int().min(0).max(400).optional()
      }
    },
    async ({ userId, mailId, hasThreads, threadCount }) =>
      safe(() => mail.getMessage(userId, mailId, { hasThreads, threadCount }))
  );

  server.registerTool(
    "naverworks_mail_send",
    {
      title: "Send Mail",
      description: "Send a NAVER WORKS mail message. Attachments can provide base64 data or a local file path.",
      inputSchema: {
        userId: z.string().default("me"),
        to: z.string().min(1),
        subject: z.string().min(1),
        body: z.string().default(""),
        contentType: z.enum(["html", "text"]).default("html"),
        cc: z.string().optional(),
        bcc: z.string().optional(),
        userName: z.string().optional(),
        isSaveSentMail: z.boolean().optional(),
        isSaveTracking: z.boolean().optional(),
        isSendSeparately: z.boolean().optional(),
        securityLevel: securityLevelSchema.optional(),
        attachments: z
          .array(
            z.object({
              filename: z.string().min(1),
              fileType: z.string().min(1),
              data: z.string().optional(),
              path: z.string().optional(),
              cid: z.string().optional(),
              inline: z.boolean().optional()
            })
          )
          .optional()
      }
    },
    async (input) => safe(() => mail.send(input))
  );

  server.registerTool(
    "naverworks_mail_download_attachment",
    {
      title: "Download Mail Attachment",
      description: "Download a NAVER WORKS mail attachment to a local path.",
      inputSchema: {
        userId: z.string().default("me"),
        mailId: z.string().min(1),
        attachmentId: z.string().min(1),
        destinationPath: z.string().min(1)
      }
    },
    async ({ userId, mailId, attachmentId, destinationPath }) =>
      safe(() => mail.downloadAttachment(userId, mailId, attachmentId, destinationPath))
  );

  server.registerTool(
    "naverworks_mail_update_flags",
    {
      title: "Update Mail Flags",
      description: "Patch mail flags such as read or important status. Payload is passed to the NAVER WORKS API.",
      inputSchema: {
        userId: z.string().default("me"),
        mailId: z.string().min(1),
        payload: z.record(z.string(), z.unknown())
      }
    },
    async ({ userId, mailId, payload }) => safe(() => mail.updateFlags(userId, mailId, payload))
  );
}

async function safe(fn: () => Promise<unknown>) {
  try {
    return asToolResult(await fn());
  } catch (error) {
    return { ...asToolResult(formatToolError(error)), isError: true };
  }
}

