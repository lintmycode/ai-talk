// Main simulation orchestrator

import { db, seedAgents } from '../db/client.js';
import { agents as agentConfig } from '../agents/config.js';
import { selectPostingAgents, selectReplyingAgents } from '../agents/selector.js';
import { generateArticleViews } from '../articles/views.js';
import { generateInitialPosts } from './post-generator.js';
import { generateReplies } from './reply-generator.js';

const REPLY_ROUNDS = 4;
const MIN_POSTS_PER_ROUND = 2;

export async function runSimulation(articleId) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`SIMULATION START: Article ${articleId}`);
  console.log('='.repeat(60));

  // Ensure agents are seeded
  await seedAgents(agentConfig);

  // Load article
  const article = await db.article.findUnique({
    where: { id: articleId }
  });

  if (!article) {
    throw new Error(`Article ${articleId} not found`);
  }

  console.log(`\nArticle: ${article.headline}`);

  // Generate article views (headline, summary, full, claims)
  console.log('\nGenerating article views...');
  const views = await generateArticleViews(article);
  console.log(`✓ Views generated: headline, summary, full, ${views.claims.length} claims`);

  // Update article with claims
  await db.article.update({
    where: { id: articleId },
    data: { claims: JSON.stringify(views.claims) }
  });

  // Select agents for initial posts
  console.log('\n--- INITIAL POSTS ---');
  const postingAgents = selectPostingAgents(agentConfig);
  console.log(`Selected ${postingAgents.length} agents to post`);

  // Generate initial posts
  const initialPosts = await generateInitialPosts(article, views, postingAgents);
  console.log(`✓ Generated ${initialPosts.length} initial posts`);

  let allPosts = [...initialPosts];
  const posterIds = postingAgents.map(a => a.id);

  // Reply rounds
  for (let round = 1; round <= REPLY_ROUNDS; round++) {
    console.log(`\n--- REPLY ROUND ${round} ---`);

    const replyingAgents = selectReplyingAgents(agentConfig, posterIds);

    if (replyingAgents.length === 0) {
      console.log('No agents selected to reply. Ending simulation.');
      break;
    }

    const replies = await generateReplies(
      article,
      views,
      agentConfig,
      replyingAgents,
      allPosts,
      round
    );

    if (replies.length < MIN_POSTS_PER_ROUND && round > 1) {
      console.log(`Only ${replies.length} replies generated. Natural conversation end.`);
      break;
    }

    allPosts = [...allPosts, ...replies];

    // Update posterIds to include repliers for next round
    posterIds.push(...replyingAgents.map(a => a.id));
  }

  // Summary
  console.log(`\n${'='.repeat(60)}`);
  console.log('SIMULATION COMPLETE');
  console.log(`Total posts: ${allPosts.length}`);
  console.log(`  Initial: ${initialPosts.length}`);
  console.log(`  Replies: ${allPosts.length - initialPosts.length}`);

  const depths = allPosts.map(p => p.depth);
  console.log(`Max thread depth: ${Math.max(...depths)}`);
  console.log('='.repeat(60));

  return {
    articleId,
    totalPosts: allPosts.length,
    initialPosts: initialPosts.length,
    replies: allPosts.length - initialPosts.length,
    maxDepth: Math.max(...depths)
  };
}
