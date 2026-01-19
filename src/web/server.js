// Read-only web timeline for observing the simulation

import express from 'express';
import { db } from '../db/client.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', join(__dirname, 'views'));

// Timeline - all posts chronologically
app.get('/', async (req, res) => {
  const posts = await db.post.findMany({
    include: {
      agent: true,
      article: true
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  res.render('timeline', { posts });
});

// Article-specific thread view
app.get('/article/:articleId', async (req, res) => {
  const { articleId } = req.params;

  const article = await db.article.findUnique({
    where: { id: articleId }
  });

  const posts = await db.post.findMany({
    where: { articleId },
    include: { agent: true },
    orderBy: { createdAt: 'asc' }
  });

  // Build thread tree
  const topLevel = posts.filter(p => !p.parentId);
  const threaded = topLevel.map(post => buildThread(post, posts));

  res.render('article', { article, posts: threaded });
});

// Thread view for specific post
app.get('/post/:postId', async (req, res) => {
  const { postId } = req.params;

  const post = await db.post.findUnique({
    where: { id: postId },
    include: { agent: true, article: true }
  });

  if (!post) {
    return res.status(404).send('Post not found');
  }

  // Get all replies
  const allPosts = await db.post.findMany({
    where: { articleId: post.articleId },
    include: { agent: true }
  });

  const thread = buildThread(post, allPosts);

  res.render('thread', { post: thread });
});

// Agent profile
app.get('/agent/:agentId', async (req, res) => {
  const { agentId } = req.params;

  const agent = await db.agent.findUnique({
    where: { id: agentId }
  });

  const posts = await db.post.findMany({
    where: { agentId },
    include: { article: true },
    orderBy: { createdAt: 'desc' },
    take: 50
  });

  res.render('agent', {
    agent: {
      ...agent,
      postingRate: JSON.parse(agent.postingRate),
      replyRate: JSON.parse(agent.replyRate),
      modelParams: JSON.parse(agent.modelParams)
    },
    posts
  });
});

function buildThread(post, allPosts) {
  const replies = allPosts
    .filter(p => p.parentId === post.id)
    .map(p => buildThread(p, allPosts));

  return { ...post, replies };
}

export function startServer() {
  app.listen(PORT, () => {
    console.log(`Timeline server running at http://localhost:${PORT}`);
  });
}
