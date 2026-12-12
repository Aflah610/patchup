// Applies supabase/migrations/*.sql in order to DATABASE_URL.
// For Supabase projects, prefer `supabase db push`; this is for CI/local Postgres.
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const dir = path.resolve("supabase/migrations");
const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query("create table if not exists _patchup_migrations (name text primary key, applied_at timestamptz default now())");
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  const done = await client.query("select 1 from _patchup_migrations where name = $1", [f]);
  if (done.rowCount) continue;
  console.log("applying", f);
  await client.query("begin");
  await client.query(fs.readFileSync(path.join(dir, f), "utf8"));
  await client.query("insert into _patchup_migrations (name) values ($1)", [f]);
  await client.query("commit");
}
await client.end();
