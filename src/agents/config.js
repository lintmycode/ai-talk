// Agent configuration array
// All behavioral differences emerge from these parameters + prompts

export const agents = [
  {
    id: 'neo_libertarian',
    displayName: 'Tech Optimist',
    role: 'poster',
    ideologyEcon: 0.8,   // economically right
    ideologySoc: -0.6,   // socially libertarian
    temperament: 'earnest',
    brilliance: 0.7,
    reasoning: 'balanced',
    readingAccess: 'summary',
    verbosity: 'normal',
    postingRate: { always: 0.4, often: 0.4, sometimes: 0.2 },
    replyRate: { high: 0.3, medium: 0.5, low: 0.2 },
    modelParams: { temperature: 0.7, maxTokens: 240 }
  },
  {
    id: 'progressive_activist',
    displayName: 'Justice Now',
    role: 'poster',
    ideologyEcon: -0.7,  // economically left
    ideologySoc: -0.5,   // socially liberal
    temperament: 'combative',
    brilliance: 0.6,
    reasoning: 'fast',
    readingAccess: 'headline',
    verbosity: 'normal',
    postingRate: { always: 0.6, often: 0.3, sometimes: 0.1 },
    replyRate: { high: 0.7, medium: 0.2, low: 0.1 },
    modelParams: { temperature: 0.95, maxTokens: 180 }
  },
  {
    id: 'skeptical_centrist',
    displayName: 'Both Sides',
    role: 'replier',
    ideologyEcon: 0.1,
    ideologySoc: 0.0,
    temperament: 'calm',
    brilliance: 0.8,
    reasoning: 'deep',
    readingAccess: 'full',
    verbosity: 'normal',
    postingRate: { always: 0.1, often: 0.3, sometimes: 0.6 },
    replyRate: { high: 0.5, medium: 0.4, low: 0.1 },
    modelParams: { temperature: 0.55, maxTokens: 220 }
  },
  {
    id: 'populist_troll',
    displayName: 'REAL TALK',
    role: 'troll',
    ideologyEcon: 0.6,
    ideologySoc: 0.7,    // socially authoritarian
    temperament: 'combative',
    brilliance: 0.3,
    reasoning: 'fast',
    readingAccess: 'headline',
    verbosity: 'terse',
    postingRate: { always: 0.3, often: 0.5, sometimes: 0.2 },
    replyRate: { high: 0.8, medium: 0.15, low: 0.05 },
    modelParams: { temperature: 1.0, maxTokens: 140 }
  },
  {
    id: 'policy_wonk',
    displayName: 'Policy Matters',
    role: 'factchecker',
    ideologyEcon: -0.3,
    ideologySoc: -0.2,
    temperament: 'earnest',
    brilliance: 0.9,
    reasoning: 'deep',
    readingAccess: 'multi',  // sees full + claims
    verbosity: 'normal',
    postingRate: { always: 0.2, often: 0.4, sometimes: 0.4 },
    replyRate: { high: 0.4, medium: 0.4, low: 0.2 },
    modelParams: { temperature: 0.4, maxTokens: 240 }
  },
  {
    id: 'doom_scroller',
    displayName: 'Everything Sucks',
    role: 'poster',
    ideologyEcon: -0.4,
    ideologySoc: 0.2,
    temperament: 'snarky',
    brilliance: 0.5,
    reasoning: 'fast',
    readingAccess: 'summary',
    verbosity: 'terse',
    postingRate: { always: 0.5, often: 0.4, sometimes: 0.1 },
    replyRate: { high: 0.2, medium: 0.6, low: 0.2 },
    modelParams: { temperature: 0.9, maxTokens: 140 }
  },
  {
    id: 'science_nerd',
    displayName: 'Actually...',
    role: 'factchecker',
    ideologyEcon: 0.0,
    ideologySoc: -0.4,
    temperament: 'calm',
    brilliance: 0.85,
    reasoning: 'deep',
    readingAccess: 'full',
    verbosity: 'normal',
    postingRate: { always: 0.1, often: 0.2, sometimes: 0.7 },
    replyRate: { high: 0.6, medium: 0.3, low: 0.1 },
    modelParams: { temperature: 0.5, maxTokens: 220 }
  },
  {
    id: 'casual_observer',
    displayName: 'just vibing',
    role: 'replier',
    ideologyEcon: 0.0,
    ideologySoc: -0.1,
    temperament: 'earnest',
    brilliance: 0.4,
    reasoning: 'fast',
    readingAccess: 'headline',
    verbosity: 'terse',
    postingRate: { always: 0.1, often: 0.2, sometimes: 0.7 },
    replyRate: { high: 0.2, medium: 0.5, low: 0.3 },
    modelParams: { temperature: 0.85, maxTokens: 120 }
  }
];

// Helper to serialize for database
export function serializeAgent(agent) {
  return {
    ...agent,
    postingRate: JSON.stringify(agent.postingRate),
    replyRate: JSON.stringify(agent.replyRate),
    modelParams: JSON.stringify(agent.modelParams)
  };
}

export function deserializeAgent(dbAgent) {
  return {
    ...dbAgent,
    postingRate: JSON.parse(dbAgent.postingRate),
    replyRate: JSON.parse(dbAgent.replyRate),
    modelParams: JSON.parse(dbAgent.modelParams)
  };
}
