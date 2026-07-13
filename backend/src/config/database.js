/**
 * Database Configuration
 * Prisma Client singleton setup
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error']
});

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down database connections...');
  await prisma.$disconnect();
  console.log('Database connections closed');
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('beforeExit', shutdown);

export default prisma;