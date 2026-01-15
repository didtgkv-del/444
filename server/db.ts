import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../shared/schema.ts";
import { sql } from "drizzle-orm";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

export async function removePlaceholderAccounts() {
  try {
    const result = await db
      .delete(schema.users)
      .where(sql`${schema.users.email} LIKE '%placeholder%'`);
    console.log(`${result.rowCount} placeholder accounts removed.`);
  } catch (error) {
    console.error("Error removing placeholder accounts:", error);
  }
}
