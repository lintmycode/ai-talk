// Generate different "views" of an article for different agents
// This creates information asymmetry that drives realistic misunderstandings

import { callOpenAI } from '../llm/openai.js';

export async function generateArticleViews(article) {
  // headline: already exists in article.headline
  // summary: already exists in article.summary (generated during ingestion)
  // full: article.content
  // multi: full + extracted claims

  // Extract claims for high-access agents
  const claims = await extractClaims(article.content);

  return {
    headline: article.headline,
    summary: article.summary,
    full: article.content,
    claims: claims
  };
}

async function extractClaims(articleText) {
  const prompt = `Extract 3-5 key factual claims from this article. Return ONLY a JSON array of strings, no markdown formatting.

Article:
${articleText}

Output format: ["claim 1", "claim 2", "claim 3"]`;

  const response = await callOpenAI({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    maxTokens: 400
  });

  try {
    // Strip markdown code blocks if present
    let cleaned = response.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n/i, '').replace(/\n```\s*$/i, '');
    }
    return JSON.parse(cleaned);
  } catch (e) {
    console.error('Failed to parse claims:', e);
    return [];
  }
}

export function getArticleViewForAgent(views, agent) {
  const accessLevel = agent.readingAccess;

  switch (accessLevel) {
    case 'headline':
      return {
        type: 'headline',
        content: views.headline
      };

    case 'summary':
      return {
        type: 'summary',
        content: `${views.headline}\n\n${views.summary}`
      };

    case 'full':
      return {
        type: 'full',
        content: `${views.headline}\n\n${views.full}`
      };

    case 'multi':
      const claimsText = views.claims.length > 0
        ? '\n\nKey Claims:\n' + views.claims.map((c, i) => `${i + 1}. ${c}`).join('\n')
        : '';
      return {
        type: 'multi',
        content: `${views.headline}\n\n${views.full}${claimsText}`
      };

    default:
      return {
        type: 'summary',
        content: `${views.headline}\n\n${views.summary}`
      };
  }
}
