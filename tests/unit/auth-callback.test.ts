import { describe, expect, it } from "vitest";
import { GET } from "@/app/auth/callback/route";

const redirectFor = async (next: string) =>
  (await GET(new Request(`https://app.test/auth/callback?next=${encodeURIComponent(next)}`))).headers.get("location");

describe("auth callback redirect", () => {
  it("keeps same-origin paths", async () => {
    expect(await redirectFor("/reset-password")).toBe("https://app.test/reset-password");
  });

  it.each(["//evil.test", "/\\evil.test", "/\t/evil.test", "https://evil.test", "javascript:alert(1)"])("rejects %j", async (next) => {
    expect(await redirectFor(next)).toBe("https://app.test/today");
  });
});
