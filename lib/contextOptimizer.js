/**
 * Context Optimization Utilities
 * Various techniques to improve context quality and reduce token usage
 */

// Conversation Summarization
export async function summarizeConversation(conversationHistory, maxMessages = 5) {
  if (!conversationHistory || conversationHistory.length <= maxMessages) {
    return conversationHistory;
  }

  const recentMessages = conversationHistory.slice(-maxMessages);
  const olderMessages = conversationHistory.slice(0, -maxMessages);

  if (olderMessages.length === 0) {
    return conversationHistory;
  }

  // Create summary of older messages
  const summary = await createConversationSummary(olderMessages);

  return [
    {
      role: 'system',
      content: `Context summary: ${summary}`
    },
    ...recentMessages
  ];
}

async function createConversationSummary(messages) {
  // Simple keyword-based summarization for now
  // Can be enhanced with AI-based summarization later
  const topics = extractKeyTopics(messages);
  const userQueries = messages.filter(m => m.role === 'user').map(m => m.content.substring(0, 50));

  return `User discussed: ${topics.join(', ')}. Recent queries included: ${userQueries.slice(0, 3).join('; ')}`;
}

function extractKeyTopics(messages) {
  const allText = messages.map(m => m.content).join(' ').toLowerCase();
  const keywords = [
    'code', 'programming', 'javascript', 'react', 'api', 'database',
    'frontend', 'backend', 'design', 'error', 'fix', 'implement',
    'help', 'explain', 'show', 'create', 'build', 'learn'
  ];

  return keywords.filter(keyword => allText.includes(keyword)).slice(0, 5);
}

// Context Enhancement and Intent Detection
export function enhanceContext(userMessage, conversationHistory) {
  const intent = detectIntent(userMessage);
  const entities = extractEntities(userMessage);
  const contextType = determineContextType(userMessage);

  return {
    intent,
    entities,
    contextType,
    enhancedMessage: applyEnhancements(userMessage, intent, entities)
  };
}

function detectIntent(message) {
  const patterns = {
    code_request: /(code|function|script|implement|build|create).*(javascript|python|java|react|vue|angular)/i,
    question: /(what|how|why|when|where|explain|tell me)/i,
    debugging: /(error|bug|fix|issue|problem|not working)/i,
    learning: /(learn|understand|explain concept|tutorial)/i,
    comparison: /(compare|difference|vs|versus|better)/i,
    list: /(list|show me|examples|types of)/i
  };

  for (const [intent, pattern] of Object.entries(patterns)) {
    if (pattern.test(message)) {
      return intent;
    }
  }

  return 'general';
}

function extractEntities(message) {
  const entities = {
    languages: [],
    technologies: [],
    concepts: [],
    actions: []
  };

  // Extract programming languages
  const languages = ['javascript', 'python', 'java', 'react', 'vue', 'angular', 'node', 'html', 'css'];
  entities.languages = languages.filter(lang => message.toLowerCase().includes(lang));

  // Extract technical terms
  const techTerms = ['api', 'database', 'frontend', 'backend', 'algorithm', 'function', 'variable', 'array', 'object'];
  entities.technologies = techTerms.filter(tech => message.toLowerCase().includes(tech));

  // Extract concepts
  const concepts = ['async', 'await', 'promise', 'callback', 'closure', 'hoisting', 'scope', 'prototype'];
  entities.concepts = concepts.filter(concept => message.toLowerCase().includes(concept));

  return entities;
}

function determineContextType(message) {
  if (message.includes('```') || message.includes('code')) return 'code_heavy';
  if (message.length > 200) return 'detailed_question';
  if (message.includes('?')) return 'question';
  if (detectIntent(message) === 'debugging') return 'troubleshooting';
  return 'general';
}

function applyEnhancements(message, intent, entities) {
  let enhanced = message;

  // Add context hints based on intent
  switch (intent) {
    case 'code_request':
      enhanced += '\n[User is requesting code examples]';
      break;
    case 'debugging':
      enhanced += '\n[User needs help with debugging]';
      break;
    case 'learning':
      enhanced += '\n[User wants to learn a concept]';
      break;
  }

  // Add entity information
  if (entities.languages.length > 0) {
    enhanced += `\n[Context: Programming languages: ${entities.languages.join(', ')}]`;
  }

  return enhanced;
}

// Template System
export function getTemplateForIntent(intent, entities) {
  const templates = {
    code_request: {
      system: `Provide code examples that are:
- Well-commented and clear
- Following best practices
- Include explanations for key concepts
- Show common usage patterns`,
      response_format: 'Use markdown code blocks with syntax highlighting'
    },

    debugging: {
      system: `Help debug by:
- Analyzing the error systematically
- Providing step-by-step troubleshooting
- Suggesting common fixes
- Explaining root causes`,
      response_format: 'Use numbered steps for troubleshooting'
    },

    learning: {
      system: `Explain concepts by:
- Using simple analogies when possible
- Breaking down complex ideas
- Providing practical examples
- Checking understanding with questions`,
      response_format: 'Use headers and bullet points for clarity'
    },

    comparison: {
      system: `Compare items by:
- Highlighting key differences
- Showing pros and cons
- Providing use case scenarios
- Giving recommendations`,
      response_format: 'Use tables for side-by-side comparison'
    }
  };

  return templates[intent] || templates.general;
}

// Context Filtering and Ranking
export function filterAndRankContext(conversationHistory = [], userMessage) {
  if (!conversationHistory || conversationHistory.length === 0) {
    return [];
  }

  const scoredMessages = conversationHistory.map((message, index) => {
    const score = calculateRelevanceScore(message, userMessage, index, conversationHistory.length);
    return { ...message, relevanceScore: score };
  });

  // Sort by relevance and recency
  const ranked = scoredMessages
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 10); // Keep top 10 most relevant

  return ranked.map(({ relevanceScore, ...message }) => message);
}

function calculateRelevanceScore(message, currentMessage, index, totalMessages) {
  let score = 0;
  const messageText = message.content.toLowerCase();
  const currentText = currentMessage.toLowerCase();

  // Boost for recent messages
  if (totalMessages > 0) {
    score += (index / totalMessages) * 10;
  }

  // Boost for shared keywords
  const sharedWords = getSharedKeywords(messageText, currentText);
  score += sharedWords.length * 5;

  // Boost for same role patterns
  if (message.role === 'assistant' && currentText.includes('help')) {
    score += 10;
  }

  // Boost for technical content if current is technical
  if (isTechnical(currentText) && isTechnical(messageText)) {
    score += 15;
  }

  return score;
}

function getSharedKeywords(text1, text2) {
  const words1 = text1.split(/\s+/).filter(word => word.length > 3);
  const words2 = text2.split(/\s+/).filter(word => word.length > 3);

  return words1.filter(word => words2.includes(word));
}

function isTechnical(text) {
  const techKeywords = ['code', 'function', 'api', 'database', 'programming', 'javascript', 'react', 'error'];
  return techKeywords.some(keyword => text.includes(keyword));
}

// Context Quality Validation
// User Level Determination
export function determineUserLevel(conversationHistory) {
  if (!conversationHistory || conversationHistory.length === 0) {
    return 'intermediate'; // Default level
  }

  const userMessages = conversationHistory.filter(m => m.role === 'user');

  // Analyze user query patterns
  const indicators = {
    beginner: 0,
    intermediate: 0,
    advanced: 0
  };

  userMessages.forEach(message => {
    const content = message.content.toLowerCase();

    // Beginner indicators
    if (content.includes('explain') || content.includes('what is') ||
        content.includes('how to') || content.includes('learn')) {
      indicators.beginner++;
    }

    // Intermediate indicators
    if (content.includes('implement') || content.includes('function') ||
        content.includes('code') || content.includes('example')) {
      indicators.intermediate++;
    }

    // Advanced indicators
    if (content.includes('optimize') || content.includes('architecture') ||
        content.includes('pattern') || content.includes('best practices')) {
      indicators.advanced++;
    }
  });

  // Determine level based on highest score
  const maxScore = Math.max(...Object.values(indicators));
  if (maxScore === 0) return 'intermediate';

  return Object.keys(indicators).find(level => indicators[level] === maxScore);
}

export function validateContext(conversationHistory = []) {
  const issues = [];

  if (!conversationHistory || conversationHistory.length === 0) {
    return {
      isValid: true,
      issues: [],
      suggestions: []
    };
  }

  // Check for empty messages
  const emptyMessages = conversationHistory.filter(m => !m.content || m.content.trim().length === 0);
  if (emptyMessages.length > 0) {
    issues.push('Empty messages found');
  }

  // Check for very long messages
  const longMessages = conversationHistory.filter(m => m.content.length > 4000);
  if (longMessages.length > 0) {
    issues.push('Very long messages may cause token issues');
  }

  // Check for repetitive content
  const contentHashes = conversationHistory.map(m => hashContent(m.content));
  const duplicates = contentHashes.filter((hash, index) => contentHashes.indexOf(hash) !== index);
  if (duplicates.length > 0) {
    issues.push('Duplicate or repetitive messages detected');
  }

  return {
    isValid: issues.length === 0,
    issues,
    suggestions: generateSuggestions(issues)
  };
}

function hashContent(content) {
  // Simple hash function for duplicate detection
  return content.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 1000;
}

function generateSuggestions(issues) {
  const suggestions = [];

  if (issues.includes('Empty messages found')) {
    suggestions.push('Remove empty messages from conversation history');
  }

  if (issues.includes('Very long messages may cause token issues')) {
    suggestions.push('Consider summarizing long messages or splitting them');
  }

  if (issues.includes('Duplicate or repetitive messages detected')) {
    suggestions.push('Remove duplicate messages to improve context quality');
  }

  return suggestions;
}