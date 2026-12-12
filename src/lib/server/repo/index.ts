import "server-only";
import path from "node:path";
import { dbMode, env } from "@/lib/env";
import { MemoryRepo } from "./memory";
import { PgRepo } from "./pg";
import type { Repo } from "./types";

const g = globalThis as unknown as { __patchupRepo?: Repo };

export function repo(): Repo {
  if (!g.__patchupRepo) {
    g.__patchupRepo =
      dbMode === "postgres"
        ? PgRepo.fromUrl(env.databaseUrl, env.databaseCaCert || undefined)
        : new MemoryRepo(process.env.PATCHUP_DEV_DB_FILE ?? path.join(process.cwd(), ".data", "dev-db.json"));
  }
  return g.__patchupRepo;
}

export type { Repo } from "./types";
