import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured. Run `neon deploy` or check .env.local.");
}

// Per neon-postgres skill: pooled DATABASE_URL with @neondatabase/serverless HTTP driver for serverless Next.js
export const sql = neon(connectionString);
export const db = drizzle(sql, { schema });
