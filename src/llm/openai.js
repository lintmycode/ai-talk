// OpenAI API wrapper with error handling and retry logic

import OpenAI from 'openai';

// Lazy initialization to ensure env vars are loaded
let openai;

function getOpenAIClient() {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY environment variable is not set. Check your .env file.');
    }
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }
  return openai;
}

const DEFAULT_MODEL = 'gpt-4o-mini';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function callOpenAI(params, retries = 0) {
  const {
    messages,
    temperature = 0.7,
    maxTokens = 256,
    model = DEFAULT_MODEL
  } = params;

  try {
    const client = getOpenAIClient();
    const response = await client.chat.completions.create({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      presence_penalty: 0.6,  // Encourage variety
      frequency_penalty: 0.3
    });

    const content = response.choices[0]?.message?.content?.trim();

    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    return content;

  } catch (error) {
    console.error(`OpenAI API error (attempt ${retries + 1}/${MAX_RETRIES}):`, error.message);

    if (retries < MAX_RETRIES) {
      await sleep(RETRY_DELAY * (retries + 1));
      return callOpenAI(params, retries + 1);
    }

    throw error;
  }
}

export async function generatePost(agent, prompt) {
  let messages = prompt.messages;
  let content = await callOpenAI({
    messages,
    temperature: agent.modelParams.temperature,
    maxTokens: agent.modelParams.maxTokens
  });

  let attempts = 0;
  while (attempts < 2 && violatesOpeningRule(content)) {
    attempts += 1;
    messages = [
      ...messages,
      {
        role: 'user',
        content: 'Rewrite. Do not start with a number/statistic or repeat article facts. Start with a reaction, jab, or weird image.'
      }
    ];
    content = await callOpenAI({
      messages,
      temperature: agent.modelParams.temperature,
      maxTokens: agent.modelParams.maxTokens
    });
  }

  return {
    content,
    promptUsed: JSON.stringify(messages),
    modelResponse: content
  };
}

function violatesOpeningRule(text) {
  const trimmed = text.trim();
  return /^["'“”‘’]*\s*\d/.test(trimmed) ||
    /^["'“”‘’]*\s*(almost|nearly|over|around|about|just|roughly)\s+\d/i.test(trimmed);
}

export async function batchGenerate(requests) {
  // Process in parallel with concurrency limit
  const CONCURRENCY = 5;
  const results = [];

  for (let i = 0; i < requests.length; i += CONCURRENCY) {
    const batch = requests.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(
      batch.map(req => req.fn().catch(err => ({ error: err.message })))
    );
    results.push(...batchResults);
  }

  return results;
}
