// Article ingestion and preprocessing

import { db } from '../db/client.js';
import { callOpenAI } from '../llm/openai.js';
import { fetchArticleFromURL } from './scraper.js';

export async function ingestArticle(url, title = null, content = null, publishedAt = null) {
  // Check if already exists
  const existing = await db.article.findUnique({ where: { url } });
  if (existing) {
    console.log('Article already exists, returning existing ID');
    return existing.id;
  }

  // If title or content missing, fetch from URL
  if (!title || !content) {
    console.log('Fetching article content from URL...');
    const fetched = await fetchArticleFromURL(url);
    title = title || fetched.title;
    content = content || fetched.content;
    publishedAt = publishedAt || fetched.publishedAt;
  }

  console.log(`Ingesting article: ${title}`);

  // Generate headline from title
  const headline = title.length > 100 ? title.substring(0, 97) + '...' : title;

  // Generate summary
  console.log('Generating summary...');
  const summary = await generateSummary(content);

  // Store article
  const article = await db.article.create({
    data: {
      url,
      title,
      content,
      headline,
      summary,
      publishedAt: new Date(publishedAt),
      claims: '[]' // Will be populated during simulation
    }
  });

  console.log(`✓ Article ingested: ${article.id}`);
  return article.id;
}

async function generateSummary(articleText) {
  const prompt = `Summarize this article in 2-3 sentences. Focus on the key facts and main point.

Article:
${articleText}

Summary:`;

  const summary = await callOpenAI({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    maxTokens: 200
  });

  return summary;
}


// Helper for bulk ingestion
export async function ingestFromJSON(articlesData) {
  const ids = [];

  for (const article of articlesData) {
    const id = await ingestArticle(
      article.url,
      article.title,
      article.content,
      article.publishedAt
    );
    ids.push(id);
  }

  return ids;
}
