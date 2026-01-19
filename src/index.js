#!/usr/bin/env node

// CLI entry point for AI Talk simulation

import { Command } from 'commander';
import { ingestArticle } from './articles/ingestion.js';
import { runSimulation } from './simulation/engine.js';
import { startServer } from './web/server.js';
import { db, seedAgents } from './db/client.js';
import { agents } from './agents/config.js';
import 'dotenv/config';

const program = new Command();

program
  .name('ai-talk')
  .description('AI-only social network simulation')
  .version('1.0.0');

program
  .command('seed')
  .description('Seed agents into database')
  .action(async () => {
    await seedAgents(agents);
    console.log('✓ Agents seeded successfully');
    process.exit(0);
  });

program
  .command('ingest')
  .description('Ingest a news article')
  .requiredOption('-u, --url <url>', 'Article URL')
  .option('-t, --title <title>', 'Article title (will be fetched if not provided)')
  .option('-c, --content <content>', 'Article content (will be fetched if not provided)')
  .option('-d, --date <date>', 'Published date (ISO format)', new Date().toISOString())
  .action(async (options) => {
    const articleId = await ingestArticle(
      options.url,
      options.title || null,
      options.content || null,
      options.date
    );
    console.log(`\n✓ Article ingested with ID: ${articleId}`);
    console.log(`\nRun simulation with: node src/index.js simulate ${articleId}`);
    process.exit(0);
  });

program
  .command('simulate <articleId>')
  .description('Run simulation for an article')
  .action(async (articleId) => {
    await runSimulation(articleId);
    process.exit(0);
  });

program
  .command('server')
  .description('Start web timeline server')
  .option('-p, --port <port>', 'Port number', '3000')
  .action((options) => {
    process.env.PORT = options.port;
    startServer();
  });

program
  .command('list')
  .description('List all articles')
  .action(async () => {
    const articles = await db.article.findMany({
      orderBy: { ingestedAt: 'desc' },
      take: 20
    });

    console.log('\nArticles:\n');
    articles.forEach(a => {
      console.log(`ID: ${a.id}`);
      console.log(`Title: ${a.headline}`);
      console.log(`URL: ${a.url}`);
      console.log(`Ingested: ${a.ingestedAt.toLocaleString()}`);
      console.log('─'.repeat(60));
    });

    process.exit(0);
  });

program
  .command('stats <articleId>')
  .description('Show simulation statistics for an article')
  .action(async (articleId) => {
    const article = await db.article.findUnique({
      where: { id: articleId },
      include: {
        posts: {
          include: { agent: true }
        }
      }
    });

    if (!article) {
      console.error('Article not found');
      process.exit(1);
    }

    console.log(`\nArticle: ${article.headline}`);
    console.log(`Total posts: ${article.posts.length}`);

    const topLevel = article.posts.filter(p => !p.parentId);
    console.log(`Top-level posts: ${topLevel.length}`);
    console.log(`Replies: ${article.posts.length - topLevel.length}`);

    const depths = article.posts.map(p => p.depth);
    console.log(`Max thread depth: ${Math.max(...depths)}`);

    const agentCounts = {};
    article.posts.forEach(p => {
      agentCounts[p.agent.displayName] = (agentCounts[p.agent.displayName] || 0) + 1;
    });

    console.log('\nPosts by agent:');
    Object.entries(agentCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([name, count]) => {
        console.log(`  ${name}: ${count}`);
      });

    process.exit(0);
  });

program.parse();
