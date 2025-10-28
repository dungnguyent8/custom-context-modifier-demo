/**
 * User Preferences Management
 * Simple file-based storage for user preferences and learning
 */

import { writeFile, readFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const PREFERENCES_DIR = join(process.cwd(), 'data', 'preferences');
const DEFAULT_PREFERENCES = {
  userId: 'default',
  preferences: {
    // Communication preferences
    language: 'Vietnamese',
    tone: 'helpful',
    detailLevel: 'medium', // low, medium, high
    technicalLevel: 'intermediate', // beginner, intermediate, advanced

    // Technical preferences
    preferredLanguages: [],
    preferredFrameworks: [],
    codeStyle: 'modern', // modern, traditional, verbose

    // Learning preferences
    learningStyle: 'visual', // visual, textual, practical
    prefersExamples: true,
    prefersStepByStep: true,

    // Content preferences
    maxCodeLength: 50,
    includeExplanations: true,
    includeBestPractices: true,

    // Behavioral data
    commonTopics: [],
    frequentQuestions: [],
    previousInteractions: 0,
    satisfactionScores: [],

    // Timestamps
    createdAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  }
};

class UserPreferencesManager {
  constructor() {
    this.ensurePreferencesDir();
  }

  async ensurePreferencesDir() {
    try {
      if (!existsSync(PREFERENCES_DIR)) {
        await mkdir(PREFERENCES_DIR, { recursive: true });
      }
    } catch (error) {
      console.error('Failed to create preferences directory:', error);
    }
  }

  async getUserPreferences(userId = 'default') {
    try {
      const filePath = join(PREFERENCES_DIR, `${userId}.json`);
      const data = await readFile(filePath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      console.log(`Preferences not found for user ${userId}, creating default`);
      const defaultPrefs = { ...DEFAULT_PREFERENCES };
      defaultPrefs.userId = userId;
      await this.saveUserPreferences(userId, defaultPrefs);
      return defaultPrefs;
    }
  }

  async saveUserPreferences(userId, preferences) {
    try {
      await this.ensurePreferencesDir();
      const filePath = join(PREFERENCES_DIR, `${userId}.json`);
      preferences.preferences.lastUpdated = new Date().toISOString();
      await writeFile(filePath, JSON.stringify(preferences, null, 2));
      return true;
    } catch (error) {
      console.error('Failed to save user preferences:', error);
      return false;
    }
  }

  async updateUserPreferences(userId, updates) {
    const currentPrefs = await this.getUserPreferences(userId);
    const updatedPrefs = {
      ...currentPrefs,
      preferences: {
        ...currentPrefs.preferences,
        ...updates
      }
    };

    return await this.saveUserPreferences(userId, updatedPrefs);
  }

  async learnFromInteraction(userId, interactionData) {
    const {
      intent,
      entities,
      responseQuality, // 1-5 scale
      topics,
      messageLength,
      wasHelpful
    } = interactionData;

    const prefs = await this.getUserPreferences(userId);

    // Update common topics
    if (topics && topics.length > 0) {
      topics.forEach(topic => {
        const existingTopic = prefs.preferences.commonTopics.find(t => t.name === topic);
        if (existingTopic) {
          existingTopic.frequency += 1;
          existingTopic.lastSeen = new Date().toISOString();
        } else {
          prefs.preferences.commonTopics.push({
            name: topic,
            frequency: 1,
            lastSeen: new Date().toISOString()
          });
        }
      });

      // Keep only top 20 topics
      prefs.preferences.commonTopics.sort((a, b) => b.frequency - a.frequency);
      prefs.preferences.commonTopics = prefs.preferences.commonTopics.slice(0, 20);
    }

    // Update technical level based on interaction
    if (entities && entities.technologies.length > 0) {
      entities.technologies.forEach(tech => {
        if (!prefs.preferences.preferredLanguages.includes(tech)) {
          prefs.preferences.preferredLanguages.push(tech);
        }
      });
    }

    // Update satisfaction scores
    if (responseQuality) {
      prefs.preferences.satisfactionScores.push({
        score: responseQuality,
        timestamp: new Date().toISOString(),
        intent
      });

      // Keep only last 50 scores
      if (prefs.preferences.satisfactionScores.length > 50) {
        prefs.preferences.satisfactionScores = prefs.preferences.satisfactionScores.slice(-50);
      }
    }

    // Update interaction count
    prefs.preferences.previousInteractions += 1;

    // Adjust detail level based on message length and feedback
    if (messageLength > 200 && wasHelpful) {
      prefs.preferences.detailLevel = 'high';
    } else if (messageLength < 100 && !wasHelpful) {
      prefs.preferences.detailLevel = 'low';
    }

    return await this.saveUserPreferences(userId, prefs);
  }

  async getPersonalizedSystemPrompt(userId = 'default') {
    const prefs = await this.getUserPreferences(userId);
    const { preferences } = prefs;

    return {
      language: preferences.language,
      tone: preferences.tone,
      detailLevel: preferences.detailLevel,
      technicalLevel: preferences.technicalLevel,
      preferredLanguages: preferences.preferredLanguages.slice(0, 3).join(', '),
      codeStyle: preferences.codeStyle,
      prefersExamples: preferences.prefersExamples,
      prefersStepByStep: preferences.prefersStepByStep,
      maxCodeLength: preferences.maxCodeLength,
      experienceLevel: preferences.previousInteractions > 10 ? 'experienced' : 'new'
    };
  }

  async getContextualHints(userId, currentIntent, entities) {
    const prefs = await this.getUserPreferences(userId);
    const hints = [];

    // Add hints based on user preferences
    if (prefs.preferences.prefersExamples && currentIntent === 'learning') {
      hints.push('Include practical examples');
    }

    if (prefs.preferences.prefersStepByStep && currentIntent === 'debugging') {
      hints.push('Provide step-by-step guidance');
    }

    // Add hints based on common topics
    const relevantTopics = prefs.preferences.commonTopics.filter(topic =>
      entities.concepts.includes(topic.name) ||
      entities.technologies.includes(topic.name)
    );

    if (relevantTopics.length > 0) {
      hints.push(`User has previously asked about: ${relevantTopics.map(t => t.name).join(', ')}`);
    }

    // Add hints based on satisfaction history
    const recentScores = prefs.preferences.satisfactionScores.slice(-5);
    const avgScore = recentScores.reduce((sum, s) => sum + s.score, 0) / recentScores.length;

    if (avgScore < 3) {
      hints.push('Focus on clarity and detailed explanations');
    } else if (avgScore > 4) {
      hints.push('User is satisfied with current approach');
    }

    return hints;
  }

  async cleanupOldUsers(daysThreshold = 30) {
    try {
      const threshold = Date.now() - (daysThreshold * 24 * 60 * 60 * 1000);
      // Implementation for cleaning up old user data
      // This would require reading all files and checking lastUpdated
      console.log('User cleanup not implemented yet');
    } catch (error) {
      console.error('Failed to cleanup old users:', error);
    }
  }
}

// Singleton instance
const preferencesManager = new UserPreferencesManager();

// Export convenience functions
export async function getUserPreferences(userId) {
  return await preferencesManager.getUserPreferences(userId);
}

export async function updateUserPreferences(userId, updates) {
  return await preferencesManager.updateUserPreferences(userId, updates);
}

export async function learnFromInteraction(userId, interactionData) {
  return await preferencesManager.learnFromInteraction(userId, interactionData);
}

export async function getPersonalizedSystemPrompt(userId) {
  return await preferencesManager.getPersonalizedSystemPrompt(userId);
}

export async function getContextualHints(userId, intent, entities) {
  return await preferencesManager.getContextualHints(userId, intent, entities);
}

export default preferencesManager;