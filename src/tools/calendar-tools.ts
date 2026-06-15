import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import type { CalendarApi } from "../naverworks/calendar.js";
import { asToolResult, formatToolError } from "./result.js";

export function registerCalendarTools(server: McpServer, calendar: CalendarApi): void {
  server.registerTool(
    "naverworks_calendar_list",
    {
      title: "List Calendars",
      description: "List NAVER WORKS calendars accessible to a user.",
      inputSchema: {
        userId: z.string().default("me"),
        count: z.number().int().min(1).max(50).optional(),
        cursor: z.string().optional()
      }
    },
    async ({ userId, count, cursor }) => safe(() => calendar.listCalendars(userId, { count, cursor }))
  );

  server.registerTool(
    "naverworks_calendar_get_default",
    {
      title: "Get Default Calendar",
      description: "Get NAVER WORKS default calendar properties for a user.",
      inputSchema: { userId: z.string().default("me") }
    },
    async ({ userId }) => safe(() => calendar.getDefaultCalendar(userId))
  );

  server.registerTool(
    "naverworks_calendar_list_events",
    {
      title: "List Calendar Events",
      description: "List events from the default calendar or a specified calendar.",
      inputSchema: {
        userId: z.string().default("me"),
        calendarId: z.string().optional(),
        fromDateTime: z.string().min(1),
        untilDateTime: z.string().min(1)
      }
    },
    async ({ userId, calendarId, fromDateTime, untilDateTime }) =>
      safe(() => calendar.listEvents(userId, fromDateTime, untilDateTime, calendarId))
  );

  server.registerTool(
    "naverworks_calendar_get_event",
    {
      title: "Get Calendar Event",
      description: "Get an event from the default calendar or a specified calendar.",
      inputSchema: {
        userId: z.string().default("me"),
        calendarId: z.string().optional(),
        eventId: z.string().min(1)
      }
    },
    async ({ userId, calendarId, eventId }) => safe(() => calendar.getEvent(userId, eventId, calendarId))
  );

  server.registerTool(
    "naverworks_calendar_create_event",
    {
      title: "Create Calendar Event",
      description: "Create an event. Payload is passed to the NAVER WORKS calendar API.",
      inputSchema: {
        userId: z.string().default("me"),
        calendarId: z.string().optional(),
        payload: z.record(z.string(), z.unknown())
      }
    },
    async ({ userId, calendarId, payload }) => safe(() => calendar.createEvent(userId, payload, calendarId))
  );

  server.registerTool(
    "naverworks_calendar_update_event",
    {
      title: "Update Calendar Event",
      description: "Update an event. Payload is passed to the NAVER WORKS calendar API.",
      inputSchema: {
        userId: z.string().default("me"),
        calendarId: z.string().optional(),
        eventId: z.string().min(1),
        payload: z.record(z.string(), z.unknown())
      }
    },
    async ({ userId, calendarId, eventId, payload }) =>
      safe(() => calendar.updateEvent(userId, eventId, payload, calendarId))
  );

  server.registerTool(
    "naverworks_calendar_delete_event",
    {
      title: "Delete Calendar Event",
      description: "Delete an event from the default calendar or a specified calendar.",
      inputSchema: {
        userId: z.string().default("me"),
        calendarId: z.string().optional(),
        eventId: z.string().min(1)
      }
    },
    async ({ userId, calendarId, eventId }) => safe(() => calendar.deleteEvent(userId, eventId, calendarId))
  );
}

async function safe(fn: () => Promise<unknown>) {
  try {
    return asToolResult(await fn());
  } catch (error) {
    return { ...asToolResult(formatToolError(error)), isError: true };
  }
}

