// Probabilistic agent selection based on posting/reply rates

function sampleFromDistribution(distribution) {
  const rand = Math.random();
  let cumulative = 0;

  for (const [key, prob] of Object.entries(distribution)) {
    cumulative += prob;
    if (rand < cumulative) return key;
  }

  return Object.keys(distribution)[Object.keys(distribution).length - 1];
}

export function selectPostingAgents(agents) {
  const selected = [];

  for (const agent of agents) {
    const rate = sampleFromDistribution(agent.postingRate);

    // Map rate to probability of posting on this article
    const postProb = {
      always: 0.9,
      often: 0.6,
      sometimes: 0.3
    }[rate];

    if (Math.random() < postProb) {
      selected.push(agent);
    }
  }

  // Ensure at least 2 agents post
  if (selected.length < 2) {
    const remaining = agents.filter(a => !selected.includes(a));
    const additional = remaining
      .sort(() => Math.random() - 0.5)
      .slice(0, 2 - selected.length);
    selected.push(...additional);
  }

  return selected;
}

export function selectReplyingAgents(agents, existingPosterIds) {
  const selected = [];

  for (const agent of agents) {
    // Don't select agents who already posted (unless role = replier/factchecker)
    if (existingPosterIds.includes(agent.id) &&
        !['replier', 'factchecker'].includes(agent.role)) {
      continue;
    }

    const rate = sampleFromDistribution(agent.replyRate);

    const replyProb = {
      high: 0.7,
      medium: 0.4,
      low: 0.15
    }[rate];

    if (Math.random() < replyProb) {
      selected.push(agent);
    }
  }

  return selected;
}

// Select which post an agent replies to (weighted by recency and controversy)
export function selectReplyTarget(posts, agent) {
  if (posts.length === 0) return null;

  // Weight recent posts higher
  // Weight posts from ideologically opposed agents higher (controversy)
  const weights = posts.map((post, idx) => {
    const recencyWeight = posts.length - idx; // More recent = higher
    const depthWeight = 1 + (post.depth || 0) * 0.6; // Prefer replying to replies for deeper threads

    // Ideological distance
    const otherAgent = post._agent; // Assume we attach this during selection
    if (!otherAgent) return recencyWeight;

    const econDist = Math.abs(agent.ideologyEcon - otherAgent.ideologyEcon);
    const socDist = Math.abs(agent.ideologySoc - otherAgent.ideologySoc);
    const ideologyWeight = 1 + (econDist + socDist) / 2;

    return recencyWeight * ideologyWeight * depthWeight;
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let rand = Math.random() * totalWeight;

  for (let i = 0; i < weights.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return posts[i];
  }

  return posts[posts.length - 1];
}
