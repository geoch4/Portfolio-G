import "server-only";
import { SCHEMA } from "./schema";

/**
 * Postgres in production (DATABASE_URL), an embedded Postgres in ./.data when developing locally.
 * With neither, `hasDb()` is false and the public site runs on the content in data.ts.
 */
export type Row = Record<string, unknown>;
type Client = { query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }> };

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const building = process.env.NEXT_PHASE === "phase-production-build";
const local = !url && !building && (process.env.NODE_ENV !== "production" || process.env.LOCAL_DB === "1");

export const hasDb = () => Boolean(url) || local;
export const isLocalDb = () => local;

const g = globalThis as unknown as { __db?: Promise<Client> };

async function connect(): Promise<Client> {
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 });
    pool.on("error", () => {});
    await pool.query(SCHEMA);
    return pool as unknown as Client;
  }
  if (!local) throw new Error("Databasen är inte kopplad (DATABASE_URL saknas).");
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite("./.data");
  await db.exec(SCHEMA);
  return db as unknown as Client;
}

export async function q<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (!g.__db) {
    g.__db = connect();
    g.__db.catch(() => { g.__db = undefined; });
  }
  const db = await g.__db;
  return (await db.query(sql, params)).rows as T[];
}

export async function one<T = Row>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(sql, params))[0];
}

export async function getKey<T>(key: string): Promise<T | undefined> {
  return (await one<{ value: T }>("select value from settings where key=$1", [key]))?.value;
}
export async function setKey(key: string, value: unknown) {
  await q(
    "insert into settings(key,value) values($1,$2::jsonb) on conflict(key) do update set value=excluded.value",
    [key, JSON.stringify(value)],
  );
}
