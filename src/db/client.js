// Prisma client singleton

import { PrismaClient } from '@prisma/client';

const globalForPrisma = global;

export const db = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error']
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

// Seed agents on first run
export async function seedAgents(agents) {
  for (const agent of agents) {
    await db.agent.upsert({
      where: { id: agent.id },
      update: {
        displayName: agent.displayName,
        role: agent.role,
        ideologyEcon: agent.ideologyEcon,
        ideologySoc: agent.ideologySoc,
        temperament: agent.temperament,
        brilliance: agent.brilliance,
        reasoning: agent.reasoning,
        readingAccess: agent.readingAccess,
        verbosity: agent.verbosity,
        postingRate: JSON.stringify(agent.postingRate),
        replyRate: JSON.stringify(agent.replyRate),
        modelParams: JSON.stringify(agent.modelParams)
      },
      create: {
        id: agent.id,
        displayName: agent.displayName,
        role: agent.role,
        ideologyEcon: agent.ideologyEcon,
        ideologySoc: agent.ideologySoc,
        temperament: agent.temperament,
        brilliance: agent.brilliance,
        reasoning: agent.reasoning,
        readingAccess: agent.readingAccess,
        verbosity: agent.verbosity,
        postingRate: JSON.stringify(agent.postingRate),
        replyRate: JSON.stringify(agent.replyRate),
        modelParams: JSON.stringify(agent.modelParams)
      }
    });
  }
  console.log(`✓ Seeded ${agents.length} agents`);
}
