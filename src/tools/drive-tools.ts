import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import type { DriveApi } from "../naverworks/drive.js";
import { asToolResult, formatToolError } from "./result.js";

export function registerDriveTools(server: McpServer, drive: DriveApi): void {
  server.registerTool(
    "naverworks_drive_get_my_drive",
    {
      title: "Get My Drive",
      description: "Get NAVER WORKS My Drive properties.",
      inputSchema: { userId: z.string().default("me") }
    },
    async ({ userId }) => safe(() => drive.getMyDrive(userId))
  );

  server.registerTool(
    "naverworks_drive_list_root_files",
    {
      title: "List My Drive Root Files",
      description: "List root files in NAVER WORKS My Drive.",
      inputSchema: listFileSchema({ userId: true })
    },
    async ({ userId, count, cursor, orderBy }) => safe(() => drive.listRootFiles(userId, { count, cursor, orderBy }))
  );

  server.registerTool(
    "naverworks_drive_list_files",
    {
      title: "List My Drive Folder Files",
      description: "List child files under a NAVER WORKS My Drive folder.",
      inputSchema: { ...listFileSchema({ userId: true }), fileId: z.string().min(1) }
    },
    async ({ userId, fileId, count, cursor, orderBy }) =>
      safe(() => drive.listFiles(userId, fileId, { count, cursor, orderBy }))
  );

  server.registerTool(
    "naverworks_drive_download_file",
    {
      title: "Download My Drive File",
      description: "Download a NAVER WORKS My Drive file to a local path.",
      inputSchema: {
        userId: z.string().default("me"),
        fileId: z.string().min(1),
        destinationPath: z.string().min(1)
      }
    },
    async ({ userId, fileId, destinationPath }) => safe(() => drive.downloadFile(userId, fileId, destinationPath))
  );

  server.registerTool(
    "naverworks_sharedrive_list",
    {
      title: "List Shared Drives",
      description: "List NAVER WORKS shared drives.",
      inputSchema: {}
    },
    async () => safe(() => drive.listSharedrives())
  );

  server.registerTool(
    "naverworks_sharedrive_list_root_files",
    {
      title: "List Shared Drive Root Files",
      description: "List root files in a NAVER WORKS shared drive.",
      inputSchema: { ...listFileSchema(), sharedriveId: z.string().min(1) }
    },
    async ({ sharedriveId, count, cursor, orderBy }) =>
      safe(() => drive.listSharedriveRootFiles(sharedriveId, { count, cursor, orderBy }))
  );

  server.registerTool(
    "naverworks_sharedrive_list_files",
    {
      title: "List Shared Drive Folder Files",
      description: "List child files under a NAVER WORKS shared drive folder.",
      inputSchema: { ...listFileSchema(), sharedriveId: z.string().min(1), fileId: z.string().min(1) }
    },
    async ({ sharedriveId, fileId, count, cursor, orderBy }) =>
      safe(() => drive.listSharedriveFiles(sharedriveId, fileId, { count, cursor, orderBy }))
  );

  server.registerTool(
    "naverworks_sharedrive_download_file",
    {
      title: "Download Shared Drive File",
      description: "Download a NAVER WORKS shared drive file to a local path.",
      inputSchema: {
        sharedriveId: z.string().min(1),
        fileId: z.string().min(1),
        destinationPath: z.string().min(1)
      }
    },
    async ({ sharedriveId, fileId, destinationPath }) =>
      safe(() => drive.downloadSharedriveFile(sharedriveId, fileId, destinationPath))
  );
}

function listFileSchema(options: { userId?: boolean } = {}) {
  return {
    ...(options.userId ? { userId: z.string().default("me") } : {}),
    count: z.number().int().min(1).max(200).optional(),
    cursor: z.string().optional(),
    orderBy: z.string().optional()
  };
}

async function safe(fn: () => Promise<unknown>) {
  try {
    return asToolResult(await fn());
  } catch (error) {
    return { ...asToolResult(formatToolError(error)), isError: true };
  }
}

