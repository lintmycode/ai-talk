// Web scraping utilities for article ingestion

export async function fetchArticleFromURL(url) {
  try {
    const response = await fetch(url);
    const html = await response.text();

    // Extract content using simple heuristics
    const content = extractContent(html);
    const title = extractTitle(html);
    const publishedAt = extractPublishedDate(html) || new Date().toISOString();

    return {
      title,
      content,
      publishedAt
    };
  } catch (error) {
    throw new Error(`Failed to fetch ${url}: ${error.message}`);
  }
}

function extractTitle(html) {
  // Try multiple methods to extract title
  const patterns = [
    /<meta property="og:title" content="([^"]+)"/i,
    /<meta name="twitter:title" content="([^"]+)"/i,
    /<title>([^<]+)<\/title>/i,
    /<h1[^>]*>([^<]+)<\/h1>/i
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      return decodeHTML(match[1].trim());
    }
  }

  return 'Untitled Article';
}

function extractContent(html) {
  // Remove script and style tags
  let cleaned = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  cleaned = cleaned.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // Try to find article content
  const articlePatterns = [
    /<article[^>]*>([\s\S]*?)<\/article>/i,
    /<div[^>]*class="[^"]*article[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
    /<div[^>]*class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
    /<main[^>]*>([\s\S]*?)<\/main>/i
  ];

  let contentHTML = cleaned;
  for (const pattern of articlePatterns) {
    const match = cleaned.match(pattern);
    if (match) {
      contentHTML = match[1];
      break;
    }
  }

  // Extract text from HTML, preserving paragraphs
  let text = contentHTML
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .trim();

  // Clean up multiple newlines
  text = text.replace(/\n{3,}/g, '\n\n');

  // If content is too short, likely failed to extract
  if (text.length < 100) {
    throw new Error('Could not extract meaningful content from page');
  }

  return text;
}

function extractPublishedDate(html) {
  const patterns = [
    /<meta property="article:published_time" content="([^"]+)"/i,
    /<meta name="date" content="([^"]+)"/i,
    /<time[^>]*datetime="([^"]+)"/i
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      try {
        return new Date(match[1]).toISOString();
      } catch {
        continue;
      }
    }
  }

  return null;
}

function decodeHTML(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, ' ');
}
