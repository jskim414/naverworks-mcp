export interface ResponseMetaData {
  nextCursor?: string;
}

export function nextCursorOf(response: unknown): string | undefined {
  if (!response || typeof response !== "object") {
    return undefined;
  }

  const meta = (response as { responseMetaData?: ResponseMetaData }).responseMetaData;
  return meta?.nextCursor;
}

