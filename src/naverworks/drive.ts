import type { QueryParams } from "../types.js";
import type { NaverworksClient } from "./client.js";

export class DriveApi {
  constructor(private readonly client: NaverworksClient) {}

  getMyDrive(userId = "me") {
    return this.client.request(`/users/${encodeURIComponent(userId)}/drive`);
  }

  listRootFiles(userId = "me", query: QueryParams = {}) {
    return this.client.request(`/users/${encodeURIComponent(userId)}/drive/files`, { query });
  }

  listFiles(userId = "me", fileId: string, query: QueryParams = {}) {
    return this.client.request(
      `/users/${encodeURIComponent(userId)}/drive/files/${encodeURIComponent(fileId)}/children`,
      { query }
    );
  }

  downloadFile(userId = "me", fileId: string, destinationPath: string) {
    return this.client.downloadRedirect(
      `/users/${encodeURIComponent(userId)}/drive/files/${encodeURIComponent(fileId)}/download`,
      destinationPath
    );
  }

  listSharedrives() {
    return this.client.request("/sharedrives");
  }

  listSharedriveRootFiles(sharedriveId: string, query: QueryParams = {}) {
    return this.client.request(`/sharedrives/${encodeURIComponent(sharedriveId)}/files`, { query });
  }

  listSharedriveFiles(sharedriveId: string, fileId: string, query: QueryParams = {}) {
    return this.client.request(
      `/sharedrives/${encodeURIComponent(sharedriveId)}/files/${encodeURIComponent(fileId)}/children`,
      { query }
    );
  }

  downloadSharedriveFile(sharedriveId: string, fileId: string, destinationPath: string) {
    return this.client.downloadRedirect(
      `/sharedrives/${encodeURIComponent(sharedriveId)}/files/${encodeURIComponent(fileId)}/download`,
      destinationPath
    );
  }
}

