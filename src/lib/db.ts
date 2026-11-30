import { PrismaClient } from '@prisma/client';

function isTransientConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  const code = (err as { code?: string }).code;
  return (
    code === 'P1017' ||
    code === 'P1001' ||
    msg.includes('closed') ||
    msg.includes('connection') ||
    msg.includes('econnreset')
  );
}

function createResilientPrisma() {
  const baseClient = new PrismaClient({
    // Suppress redundant Rust engine connection-drop warnings in serverless Neon pooling;
    // route handlers log actual failures explicitly.
    log: process.env.NODE_ENV === 'development' ? ['warn'] : [],
  });

  return baseClient.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          try {
            return await query(args);
          } catch (error: unknown) {
            if (isTransientConnectionError(error)) {
              await baseClient.$connect().catch(() => {});
              return await query(args);
            }
            throw error;
          }
        },
      },
    },
  });
}

export type ResilientPrismaClient = ReturnType<typeof createResilientPrisma>;

const globalForPrisma = global as unknown as { prisma?: ResilientPrismaClient };

export const prisma: ResilientPrismaClient =
  globalForPrisma.prisma || createResilientPrisma();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
