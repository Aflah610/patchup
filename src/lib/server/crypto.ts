import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env, isProduction } from "@/lib/env";

/**
 * Application-level envelope encryption for sensitive free text
 * (journal entries, letters, reflections, game states containing personal text).
 *
 *  - A per-user 256-bit data key (DEK) encrypts content with AES-256-GCM.
 *  - The DEK is stored wrapped (encrypted) by the server master key (KEK).
 *  - Associated data binds ciphertext to its owner and record kind, so a row
 *    copied to another user cannot be decrypted.
 *  - Deleting the wrapped DEK makes all of a user's ciphertext unrecoverable
 *    ("crypto-shredding"), which backs up account deletion.
 *
 * This is NOT end-to-end encryption: the server can decrypt in order to serve
 * the user. It protects against database-only exposure (backups, SQL access,
 * admin dashboards) and keeps plaintext out of the DB entirely.
 */

const DEV_FALLBACK_KEY = Buffer.alloc(32, 7); // dev/test only; refused in production

export const KEK_VERSION = 1;

function masterKey(): Buffer {
  if (env.journalMasterKey) {
    const key = Buffer.from(env.journalMasterKey, "base64");
    if (key.length !== 32) throw new Error("JOURNAL_MASTER_KEY must be 32 bytes, base64-encoded");
    return key;
  }
  if (isProduction && !env.allowSandboxInProduction) throw new Error("JOURNAL_MASTER_KEY is required in production");
  return DEV_FALLBACK_KEY;
}

export type Sealed = { v: 1; iv: string; ct: string; tag: string };

function seal(key: Buffer, plaintext: Buffer, aad: string): Sealed {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));
  const ct = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return { v: 1, iv: iv.toString("base64"), ct: ct.toString("base64"), tag: cipher.getAuthTag().toString("base64") };
}

function open(key: Buffer, sealed: Sealed, aad: string): Buffer {
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(sealed.iv, "base64"));
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(Buffer.from(sealed.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(sealed.ct, "base64")), decipher.final()]);
}

export function generateWrappedDataKey(userId: string): string {
  const dek = randomBytes(32);
  return JSON.stringify(seal(masterKey(), dek, `dek:${userId}:v${KEK_VERSION}`));
}

export function unwrapDataKey(userId: string, wrapped: string): Buffer {
  return open(masterKey(), JSON.parse(wrapped) as Sealed, `dek:${userId}:v${KEK_VERSION}`);
}

export function encryptText(dek: Buffer, userId: string, kind: string, plaintext: string): string {
  return JSON.stringify(seal(dek, Buffer.from(plaintext, "utf8"), `${userId}:${kind}`));
}

export function decryptText(dek: Buffer, userId: string, kind: string, payload: string): string {
  return open(dek, JSON.parse(payload) as Sealed, `${userId}:${kind}`).toString("utf8");
}

/* ----------------------------- HMAC helpers ----------------------------- */

export function hmacHex(secret: string, data: string) {
  return createHmac("sha256", secret).update(data).digest("hex");
}

export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

export function sessionSecret() {
  if (env.sessionSecret) return env.sessionSecret;
  if (isProduction && !env.allowSandboxInProduction) throw new Error("SESSION_SECRET is required in production");
  return "dev-only-session-secret-do-not-use";
}
