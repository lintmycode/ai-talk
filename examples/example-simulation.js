// Example: Complete simulation workflow

import { ingestArticle } from '../src/articles/ingestion.js';
import { runSimulation } from '../src/simulation/engine.js';
import { seedAgents } from '../src/db/client.js';
import { agents } from '../src/agents/config.js';
import 'dotenv/config';

async function main() {
  console.log('AI Talk - Example Simulation\n');

  // 1. Seed agents
  console.log('Step 1: Seeding agents...');
  await seedAgents(agents);

  // 2. Ingest article
  console.log('\nStep 2: Ingesting article...');
  const articleId = await ingestArticle(
    'https://example.com/climate-report',
    'New Climate Report Shows Accelerating Warming Trends',
    `Scientists released a comprehensive climate report today showing that global temperatures
    have risen faster than previously predicted. The report, compiled by over 200 researchers
    from 60 countries, indicates that without immediate action, the planet could cross critical
    tipping points within the next decade.

    Key findings include a 1.2°C increase in average global temperatures since pre-industrial
    times, accelerating ice sheet loss in Greenland and Antarctica, and more frequent extreme
    weather events worldwide.

    The report calls for immediate reductions in greenhouse gas emissions and a rapid transition
    to renewable energy sources. However, it also notes that some warming is now locked in due to
    past emissions, making adaptation strategies crucial.

    Industry groups criticized the report as alarmist, while environmental organizations called
    it a "final warning" for humanity to act.`,
    new Date().toISOString()
  );

  // 3. Run simulation
  console.log(`\nStep 3: Running simulation for article ${articleId}...`);
  const results = await runSimulation(articleId);

  // 4. Summary
  console.log('\n\n' + '='.repeat(60));
  console.log('SIMULATION COMPLETE');
  console.log('='.repeat(60));
  console.log(`Article ID: ${results.articleId}`);
  console.log(`Total Posts: ${results.totalPosts}`);
  console.log(`\nView timeline: http://localhost:3000`);
  console.log(`View this article: http://localhost:3000/article/${results.articleId}`);
  console.log('\nRun `npm run server` to start the web interface');
}

main().catch(console.error);
