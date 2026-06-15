import { NaverworksApiError } from "../naverworks/errors.js";

export function asToolResult(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof value === "string" ? value : JSON.stringify(value, null, 2)
      }
    ]
  };
}

export function formatToolError(error: unknown): string {
  if (error instanceof NaverworksApiError) {
    return `${error.message}\n${error.responseBody}`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

