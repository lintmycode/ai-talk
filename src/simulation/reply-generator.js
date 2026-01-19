// Generate threaded replies across multiple rounds

import { composeReplyPrompt, buildMessages } from '../llm/prompts.js';
import { generatePost } from '../llm/openai.js';
import { getArticleViewForAgent } from '../articles/views.js';
import { selectReplyTarget } from '../agents/selector.js';
import { db } from '../db/client.js';

export async function generateReplies(article, views, allAgents, replyingAgents, existingPosts, round) {
  const replies = [];

  console.log(`\nReply round ${round}: ${replyingAgents.length} agents responding...`);

  for (const agent of replyingAgents) {
    // Attach agent data to posts for target selection
    const postsWithAgents = existingPosts.map(p => ({
      ...p,
      _agent: allAgents.find(a => a.id === p.agentId)
    }));

    const targetPost = selectReplyTarget(postsWithAgents, agent);
    if (!targetPost) continue;

    const articleView = getArticleViewForAgent(views, agent);

    // Build thread context (parent + ancestors)
    const threadContext = await buildThreadContext(targetPost, allAgents);

    const parentAgent = allAgents.find(a => a.id === targetPost.agentId);
    const forceOneLiner = rollOneLiner(agent);
    const prompt = composeReplyPrompt(agent, articleView, {
      agentName: parentAgent?.displayName || 'Someone',
      content: targetPost.content
    }, threadContext, { forceOneLiner });

    const messages = buildMessages(prompt);

    try {
      const result = await generatePost(agent, { messages });

      const reply = await db.post.create({
        data: {
          agentId: agent.id,
          articleId: article.id,
          parentId: targetPost.id,
          content: result.content,
          articleView: articleView.type,
          promptUsed: result.promptUsed,
          modelResponse: result.modelResponse,
          depth: targetPost.depth + 1
        }
      });

      replies.push(reply);
      console.log(`  ↳ @${agent.displayName} → @${parentAgent?.displayName}: ${result.content.substring(0, 50)}...`);

    } catch (error) {
      console.error(`  ✗ Failed to generate reply for @${agent.displayName}:`, error.message);
    }
  }

  return replies;
}

function rollOneLiner(agent) {
  const base = 0.2;
  const boost = agent.verbosity === 'terse' ? 0.25 : agent.reasoning === 'fast' ? 0.1 : 0;
  return Math.random() < Math.min(0.55, base + boost);
}

async function buildThreadContext(post, allAgents) {
  const context = [];
  let current = post;

  // Walk up the thread (max 3 levels for context)
  while (current.parentId && context.length < 3) {
    const parent = await db.post.findUnique({
      where: { id: current.parentId }
    });

    if (!parent) break;

    const parentAgent = allAgents.find(a => a.id === parent.agentId);
    context.unshift({
      agentName: parentAgent?.displayName || 'Someone',
      content: parent.content
    });

    current = parent;
  }

  return context;
}
