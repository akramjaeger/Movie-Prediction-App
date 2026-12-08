/**
 * Prisma client singleton
 *
 * Next.js hot-reloads modules in development, which would create a new
 * PrismaClient on every reload and exhaust the connection pool.
 * Storing the client on `globalThis` reuses one instance across reloads.
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
