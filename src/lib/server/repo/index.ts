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
        ? PgRepo.fromUrl(env.databaseUrl)
        : new MemoryRepo(process.env.PATCHUP_DEV_DB_FILE ?? path.join(process.cwd(), ".data", "dev-db.json"));
  }
  return g.__patchupRepo;
}

export function _setRepoForTests(r: Repo) {
  g.__patchupRepo = r;
}

export type { Repo } from "./types";
