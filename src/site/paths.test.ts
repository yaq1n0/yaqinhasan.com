import { describe, it, expect } from "vitest";
import { displayUrl } from "./paths";

describe("displayUrl", () => {
  it("drops the scheme, and only the scheme", () => {
    expect(displayUrl("https://github.com/x")).toBe("github.com/x");
    expect(displayUrl("http://example.com/a?b=https://c")).toBe("example.com/a?b=https://c");
    expect(displayUrl("mailto:me@example.com")).toBe("mailto:me@example.com");
  });
});
