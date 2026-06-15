import { describe, expect, it } from "vitest";
import { parseScopes } from "../src/config.js";

describe("parseScopes", () => {
  it("parses comma and whitespace separated scopes", () => {
    expect(parseScopes("mail file,calendar contact")).toEqual(["mail", "file", "calendar", "contact"]);
  });

  it("returns MVP defaults when empty", () => {
    expect(parseScopes("")).toEqual(["mail", "file", "calendar", "contact"]);
  });
});

