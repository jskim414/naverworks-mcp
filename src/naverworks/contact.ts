import type { QueryParams } from "../types.js";
import type { NaverworksClient } from "./client.js";

export class ContactApi {
  constructor(private readonly client: NaverworksClient) {}

  list(userId = "me", query: QueryParams = {}) {
    return this.client.request(`/users/${encodeURIComponent(userId)}/contacts`, { query });
  }

  get(contactId: string) {
    return this.client.request(`/contacts/${encodeURIComponent(contactId)}`);
  }

  create(payload: unknown) {
    return this.client.request("/contacts", { method: "POST", body: payload });
  }

  update(contactId: string, payload: unknown, partial = true) {
    return this.client.request(`/contacts/${encodeURIComponent(contactId)}`, {
      method: partial ? "PATCH" : "PUT",
      body: payload
    });
  }

  delete(contactId: string) {
    return this.client.request(`/contacts/${encodeURIComponent(contactId)}`, { method: "DELETE" });
  }

  listTags(userId = "me", query: QueryParams = {}) {
    return this.client.request(`/users/${encodeURIComponent(userId)}/contact-tags`, { query });
  }
}

