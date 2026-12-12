import "server-only";
import { decryptText, encryptText, generateWrappedDataKey, unwrapDataKey } from "./crypto";
import type { Repo } from "./repo/types";

/** Per-request helper that encrypts/decrypts a single user's sensitive text. */
export async function userVault(r: Repo, userId: string) {
  let wrapped = await r.getWrappedKey(userId);
  if (!wrapped) wrapped = await r.putWrappedKeyIfAbsent(userId, generateWrappedDataKey(userId));
  const dek = unwrapDataKey(userId, wrapped);
  return {
    seal: (kind: string, text: string) => encryptText(dek, userId, kind, text),
    open: (kind: string, payload: string) => decryptText(dek, userId, kind, payload),
    sealJson: (kind: string, value: unknown) => encryptText(dek, userId, kind, JSON.stringify(value)),
    openJson: <T,>(kind: string, payload: string): T => JSON.parse(decryptText(dek, userId, kind, payload)) as T,
  };
}
export type Vault = Awaited<ReturnType<typeof userVault>>;
