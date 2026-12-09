import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);
let ready;

// Cria a tabela na primeira chamada (idempotente).
export async function db() {
  if (!ready) {
    ready = sql`
      CREATE TABLE IF NOT EXISTS banners (
        id          SERIAL PRIMARY KEY,
        title       TEXT NOT NULL,
        alt         TEXT NOT NULL DEFAULT '',
        link_url    TEXT,
        desktop_url TEXT NOT NULL,
        mobile_url  TEXT NOT NULL,
        position    INTEGER NOT NULL DEFAULT 0,
        active      BOOLEAN NOT NULL DEFAULT TRUE,
        starts_at   TIMESTAMPTZ,
        ends_at     TIMESTAMPTZ,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`.catch((e) => {
      ready = undefined;
      throw e;
    });
  }
  await ready;
  return sql;
}
