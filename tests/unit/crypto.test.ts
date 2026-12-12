import { describe, expect, it } from "vitest";
import { decryptText, encryptText, generateWrappedDataKey, hmacHex, safeEqualHex, unwrapDataKey } from "@/lib/server/crypto";

describe("envelope encryption", () => {
  const uidA = "11111111-1111-4111-8111-111111111111";
  const uidB = "22222222-2222-4222-8222-222222222222";

  it("round-trips text and never stores plaintext", () => {
    const dek = unwrapDataKey(uidA, generateWrappedDataKey(uidA));
    const ct = encryptText(dek, uidA, "journal", "I miss them tonight");
    expect(ct).not.toContain("miss");
    expect(decryptText(dek, uidA, "journal", ct)).toBe("I miss them tonight");
  });

  it("binds ciphertext to its owner and kind (copying a row to another user fails)", () => {
    const dek = unwrapDataKey(uidA, generateWrappedDataKey(uidA));
    const ct = encryptText(dek, uidA, "journal", "secret");
    expect(() => decryptText(dek, uidB, "journal", ct)).toThrow();
    expect(() => decryptText(dek, uidA, "letter", ct)).toThrow();
  });

  it("a wrapped key cannot be unwrapped for a different user", () => {
    const wrapped = generateWrappedDataKey(uidA);
    expect(() => unwrapDataKey(uidB, wrapped)).toThrow();
  });

  it("detects tampering", () => {
    const dek = unwrapDataKey(uidA, generateWrappedDataKey(uidA));
    const sealed = JSON.parse(encryptText(dek, uidA, "k", "hello"));
    sealed.ct = Buffer.from("jello").toString("base64");
    expect(() => decryptText(dek, uidA, "k", JSON.stringify(sealed))).toThrow();
  });

  it("HMAC comparison is constant-time safe and rejects malformed input", () => {
    const h = hmacHex("s", "d");
    expect(safeEqualHex(h, hmacHex("s", "d"))).toBe(true);
    expect(safeEqualHex(h, hmacHex("s", "x"))).toBe(false);
    expect(safeEqualHex("", "")).toBe(false);
    expect(safeEqualHex("zz", h)).toBe(false);
  });
});
