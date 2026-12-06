import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * One Prisma client per server process, over node-postgres and Neon's pooled
 * connection string. DATABASE_URL is read on the server only.
 */
const globalForDb = globalThis as unknown as { cachetDb?: PrismaClient };

export function dbConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

export function db(): PrismaClient {
  if (!globalForDb.cachetDb) {
    const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
    globalForDb.cachetDb = new PrismaClient({ adapter });
  }
  return globalForDb.cachetDb;
}
