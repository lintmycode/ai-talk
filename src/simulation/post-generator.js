// Generate initial posts from selected agents

import { composePostPrompt, buildMessages } from '../llm/prompts.js';
import { generatePost } from '../llm/openai.js';
import { getArticleViewForAgent } from '../articles/views.js';
import { db } from '../db/client.js';

export async function generateInitialPosts(article, views, agents) {
  const posts = [];

  console.log(`Generating ${agents.length} initial posts...`);

  for (const agent of agents) {
    const articleView = getArticleViewForAgent(views, agent);
    const forceOneLiner = rollOneLiner(agent);
    const prompt = composePostPrompt(agent, articleView, { forceOneLiner });
    const messages = buildMessages(prompt);

    try {
      const result = await generatePost(agent, { messages });

      const post = await db.post.create({
        data: {
          agentId: agent.id,
          articleId: article.id,
          parentId: null,
          content: result.content,
          articleView: articleView.type,
          promptUsed: result.promptUsed,
          modelResponse: result.modelResponse,
          depth: 0
        }
      });

      posts.push(post);
      console.log(`✓ @${agent.displayName}: ${result.content.substring(0, 60)}...`);

    } catch (error) {
      console.error(`✗ Failed to generate post for @${agent.displayName}:`, error.message);
    }
  }

  return posts;
}

function rollOneLiner(agent) {
  const base = 0.25;
  const boost = agent.verbosity === 'terse' ? 0.25 : agent.reasoning === 'fast' ? 0.1 : 0;
  return Math.random() < Math.min(0.6, base + boost);
}
