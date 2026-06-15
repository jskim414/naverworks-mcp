import type { QueryParams } from "../types.js";
import type { NaverworksClient } from "./client.js";

export class CalendarApi {
  constructor(private readonly client: NaverworksClient) {}

  listCalendars(userId = "me", query: QueryParams = {}) {
    return this.client.request(`/users/${encodeURIComponent(userId)}/calendar-personals`, { query });
  }

  getDefaultCalendar(userId = "me") {
    return this.client.request(`/users/${encodeURIComponent(userId)}/calendar`);
  }

  listEvents(userId = "me", fromDateTime: string, untilDateTime: string, calendarId?: string) {
    const encodedUserId = encodeURIComponent(userId);
    const basePath = calendarId
      ? `/users/${encodedUserId}/calendars/${encodeURIComponent(calendarId)}/events`
      : `/users/${encodedUserId}/calendar/events`;

    return this.client.request(basePath, { query: { fromDateTime, untilDateTime } });
  }

  getEvent(userId = "me", eventId: string, calendarId?: string) {
    const encodedUserId = encodeURIComponent(userId);
    const apiPath = calendarId
      ? `/users/${encodedUserId}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`
      : `/users/${encodedUserId}/calendar/events/${encodeURIComponent(eventId)}`;

    return this.client.request(apiPath);
  }

  createEvent(userId = "me", payload: unknown, calendarId?: string) {
    const encodedUserId = encodeURIComponent(userId);
    const apiPath = calendarId
      ? `/users/${encodedUserId}/calendars/${encodeURIComponent(calendarId)}/events`
      : `/users/${encodedUserId}/calendar/events`;

    return this.client.request(apiPath, { method: "POST", body: payload });
  }

  updateEvent(userId = "me", eventId: string, payload: unknown, calendarId?: string) {
    const encodedUserId = encodeURIComponent(userId);
    const apiPath = calendarId
      ? `/users/${encodedUserId}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`
      : `/users/${encodedUserId}/calendar/events/${encodeURIComponent(eventId)}`;

    return this.client.request(apiPath, { method: "PUT", body: payload });
  }

  deleteEvent(userId = "me", eventId: string, calendarId?: string) {
    const encodedUserId = encodeURIComponent(userId);
    const apiPath = calendarId
      ? `/users/${encodedUserId}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`
      : `/users/${encodedUserId}/calendar/events/${encodeURIComponent(eventId)}`;

    return this.client.request(apiPath, { method: "DELETE" });
  }
}

