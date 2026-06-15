import fs from "node:fs/promises";
import path from "node:path";
import type { QueryParams } from "../types.js";
import type { NaverworksClient } from "./client.js";

export interface MailSendInput {
  userId?: string;
  to: string;
  subject: string;
  body?: string;
  contentType?: "html" | "text";
  cc?: string;
  bcc?: string;
  userName?: string;
  isSaveSentMail?: boolean;
  isSaveTracking?: boolean;
  isSendSeparately?: boolean;
  securityLevel?: "General" | "Restricted" | "Confidential" | "Non-business";
  attachments?: Array<{
    filename: string;
    fileType: string;
    data?: string;
    path?: string;
    cid?: string;
    inline?: boolean;
  }>;
}

export class MailApi {
  constructor(private readonly client: NaverworksClient) {}

  listFolders(userId = "me") {
    return this.client.request(`/users/${encodeURIComponent(userId)}/mail/mailfolders`);
  }

  listMessages(userId = "me", folderId: string, query: QueryParams = {}) {
    return this.client.request(
      `/users/${encodeURIComponent(userId)}/mail/mailfolders/${encodeURIComponent(folderId)}/children`,
      { query }
    );
  }

  getMessage(userId = "me", mailId: string, query: QueryParams = {}) {
    return this.client.request(`/users/${encodeURIComponent(userId)}/mail/${encodeURIComponent(mailId)}`, {
      query
    });
  }

  async send(input: MailSendInput) {
    const userId = input.userId ?? "me";
    const attachments = await Promise.all(
      (input.attachments ?? []).map(async (attachment) => {
        const data =
          attachment.data ??
          (attachment.path
            ? await fs.readFile(path.resolve(attachment.path), { encoding: "base64" })
            : undefined);

        if (!data) {
          throw new Error(`Attachment ${attachment.filename} needs either data or path.`);
        }

        return {
          filename: attachment.filename,
          fileType: attachment.fileType,
          data,
          cid: attachment.cid,
          inline: attachment.inline
        };
      })
    );

    return this.client.request(`/users/${encodeURIComponent(userId)}/mail`, {
      method: "POST",
      body: {
        to: input.to,
        cc: input.cc,
        bcc: input.bcc,
        subject: input.subject,
        body: input.body ?? "",
        contentType: input.contentType ?? "html",
        userName: input.userName,
        isSaveSentMail: input.isSaveSentMail,
        isSaveTracking: input.isSaveTracking,
        isSendSeparately: input.isSendSeparately,
        securityLevel: input.securityLevel,
        attachments
      }
    });
  }

  async downloadAttachment(userId = "me", mailId: string, attachmentId: string, destinationPath: string) {
    const response = await this.client.request<{ data: string; filename: string }>(
      `/users/${encodeURIComponent(userId)}/mail/${encodeURIComponent(mailId)}/attachments/${encodeURIComponent(
        attachmentId
      )}`
    );
    const buffer = Buffer.from(response.data, "base64");
    await fs.mkdir(path.dirname(destinationPath), { recursive: true });
    await fs.writeFile(destinationPath, buffer);
    return { path: destinationPath, filename: response.filename, bytes: buffer.length };
  }

  updateFlags(userId = "me", mailId: string, payload: unknown) {
    return this.client.request(`/users/${encodeURIComponent(userId)}/mail/${encodeURIComponent(mailId)}`, {
      method: "PATCH",
      body: payload
    });
  }
}
