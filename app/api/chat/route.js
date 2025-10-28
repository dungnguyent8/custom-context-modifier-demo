import OpenAI from "openai";
import { readFile } from 'fs/promises';
import { join } from 'path';
import {
  summarizeConversation,
  enhanceContext,
  getTemplateForIntent,
  filterAndRankContext,
  validateContext,
  determineUserLevel
} from '../../../lib/contextOptimizer.js';
import {
  getUserPreferences,
  updateUserPreferences,
  learnFromInteraction,
  getPersonalizedSystemPrompt,
  getContextualHints
} from '../../../lib/userPreferences.js';
import { searchDocuments } from '../../../lib/documentProcessor.js';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL
});

// Cache for system prompt to avoid repeated file reads
let systemPromptCache = {
    content: null,
    lastRead: 0,
    cacheKey: null,
    cacheDuration: 5 * 60 * 1000 // 5 minutes
};

// Fallback hardcoded prompt
const FALLBACK_SYSTEM_PROMPT = `Bạn là một trợ lý AI hữu ích và chuyên nghiệp. Hãy trả lời câu hỏi một cách rõ ràng, có cấu trúc.

Sử dụng markdown để định dạng câu trả lời của bạn:
- Sử dụng headers (##, ###) cho các phần chính và ý quan trọng
- Sử dụng bullet points (-) hoặc numbered lists cho danh sách
- Sử dụng **bold** cho nhấn mạnh thông tin quan trọng
- Sử dụng *italic* cho nhấn mạnh nhẹ
- Sử dụng code blocks (\\\`\\\`\\\`) cho code, commands, hoặc technical content
- Sử dụng inline code (\\\`) cho tên biến, file paths, hoặc terms kỹ thuật
- Sử dụng > cho blockquote khi trích dẫn hoặc highlight
- Sử dụng tables khi so sánh thông tin

Giữ câu trả lời ngắn gọn nhưng đầy đủ thông tin. Tập trung vào chất lượng và sự rõ ràng.`;

async function getSystemPrompt(variables = {}) {
    const now = Date.now();

    // Check cache first (but check if variables are different)
    const cacheKey = JSON.stringify(variables);
    if (systemPromptCache.content &&
        systemPromptCache.cacheKey === cacheKey &&
        (now - systemPromptCache.lastRead) < systemPromptCache.cacheDuration) {
        return systemPromptCache.content;
    }

    let basePrompt;

    // Check for environment variable override
    if (process.env.SYSTEM_PROMPT_OVERRIDE) {
        console.log('Using SYSTEM_PROMPT_OVERRIDE from environment');
        basePrompt = process.env.SYSTEM_PROMPT_OVERRIDE;
    } else {
        try {
            // Try to read from file
            const promptPath = join(process.cwd(), 'prompts', 'system.md');
            const fileContent = await readFile(promptPath, 'utf-8');

            // Validate content
            if (!fileContent || fileContent.trim().length === 0) {
                throw new Error('Empty system prompt file');
            }

            basePrompt = fileContent.trim();
            console.log('Successfully loaded system prompt from file');
        } catch (error) {
            console.error('Failed to read system prompt file:', error.message);
            console.log('Using fallback hardcoded system prompt');
            basePrompt = FALLBACK_SYSTEM_PROMPT;
        }
    }

    // Apply variable substitution
    const processedPrompt = applyVariableSubstitution(basePrompt, variables);

    // Update cache
    systemPromptCache.content = processedPrompt;
    systemPromptCache.lastRead = now;
    systemPromptCache.cacheKey = cacheKey;

    return processedPrompt;
}

function applyVariableSubstitution(prompt, variables) {
    let processedPrompt = prompt;

    // Default variables
    const defaultVars = {
        date: new Date().toLocaleDateString('vi-VN'),
        time: new Date().toLocaleTimeString('vi-VN'),
        user_level: variables.userLevel || 'intermediate',
        language: variables.language || 'Vietnamese',
        domain: variables.domain || 'general',
        tone: variables.tone || 'helpful',
        format: variables.format || 'markdown'
    };

    // Merge with provided variables
    const allVars = { ...defaultVars, ...variables };

    // Replace {{variable}} patterns
    for (const [key, value] of Object.entries(allVars)) {
        const regex = new RegExp(`{{${key}}}`, 'g');
        processedPrompt = processedPrompt.replace(regex, value);
    }

    // Handle conditional sections {{#if condition}}...{{/if}}
    processedPrompt = processedPrompt.replace(
        /{{#if (\w+)}}([\s\S]*?){{\/if}}/g,
        (match, condition, content) => {
            return allVars[condition] ? content : '';
        }
    );

    return processedPrompt;
}

export async function POST(request) {
  try {
    const { message, conversationHistory, userId = 'default' } = await request.json();

    // Get user preferences and personalized system prompt
    const userPreferences = await getUserPreferences(userId);
    const personalizedPrompt = await getPersonalizedSystemPrompt(userId);

    // Validate context quality
    const contextValidation = validateContext(conversationHistory);
    if (!contextValidation.isValid) {
      console.log('Context quality issues:', contextValidation.issues);
    }

    // Step 1: Filter and rank context for relevance
    const rankedContext = filterAndRankContext(conversationHistory, message);

    // Step 2: Summarize conversation if too long
    const optimizedContext = await summarizeConversation(rankedContext, 6);

    // Step 3: Enhance context with intent detection and entity extraction
    const contextEnhancement = enhanceContext(message, optimizedContext);

    // Step 4: Search relevant documents for additional context
    const documentContext = await searchDocuments(userId, message, 3);

    // Step 5: Get template based on detected intent
    const template = getTemplateForIntent(contextEnhancement.intent, contextEnhancement.entities);

    // Input validation
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'Message is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (message.length > 4000) {
      return new Response(
        JSON.stringify({ error: 'Message too long' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!Array.isArray(conversationHistory)) {
      return new Response(
        JSON.stringify({ error: 'Invalid conversation history' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Sanitize message to prevent injection
    const sanitizedMessage = message.trim().substring(0, 4000);

    // Get contextual hints from user preferences
    const contextualHints = await getContextualHints(userId, contextEnhancement.intent, contextEnhancement.entities);

    // Get system prompt dynamically with variables
    const systemPromptVariables = {
      userLevel: determineUserLevel(conversationHistory),
      domain: contextEnhancement.entities.technologies.length > 0 ? 'technical' : 'general',
      language: personalizedPrompt.language || 'Vietnamese',
      tone: personalizedPrompt.tone || (contextEnhancement.intent === 'debugging' ? 'analytical' : 'helpful'),
      intent: contextEnhancement.intent,
      technologies: contextEnhancement.entities.technologies.slice(0, 3).join(', '),
      experienceLevel: personalizedPrompt.experienceLevel || 'new',
      preferredLanguages: personalizedPrompt.preferredLanguages || '',
      detailLevel: personalizedPrompt.detailLevel || 'medium',
      technicalLevel: personalizedPrompt.technicalLevel || 'intermediate',
      prefersExamples: personalizedPrompt.prefersExamples || false,
      prefersStepByStep: personalizedPrompt.prefersStepByStep || false
    };

    let systemPrompt = await getSystemPrompt(systemPromptVariables);

    // Enhance system prompt with intent-specific instructions and contextual hints
    if (template && template.system) {
      systemPrompt += "\n\n" + template.system;
    }

    if (contextualHints && contextualHints.length > 0) {
      systemPrompt += "\n\n**Contextual hints based on user preferences:**\n";
      systemPrompt += contextualHints.map(hint => `- ${hint}`).join('\n');
    }

    // Build enhanced messages array
    let messages = [
      {
        "role": "system",
        "content": systemPrompt
      },
      ...optimizedContext
    ];

    // Add document context if available
    if (documentContext && documentContext.length > 0) {
      const documentInfo = documentContext.map(doc =>
        `From document "${doc.documentName}":\n${doc.content.substring(0, 500)}...`
      ).join('\n\n');

      messages.push({
        "role": "system",
        "content": `**Relevant information from user's documents:**\n\n${documentInfo}\n\nUse this information to provide more accurate and contextual responses.`
      });

      console.log(`Added ${documentContext.length} document chunks to context`);
    }

    messages.push({"role": "user", "content": contextEnhancement.enhancedMessage});

    console.log(`Intent detected: ${contextEnhancement.intent}`);
    console.log(`Context optimized: ${conversationHistory.length} → ${optimizedContext.length} messages`);

    const completion = await openai.chat.completions.create({
      model: "glm-4.6",
      messages,
      stream: true,
    });

    // Create a readable stream
    const encoder = new TextEncoder();
    let currentPhase = 'thinking'; // 'thinking' or 'answering'

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of completion) {
            const reasoning = chunk.choices[0]?.delta?.reasoning_content;
            const content = chunk.choices[0]?.delta?.content;

            // Detect phase change from thinking to answering
            if (content && currentPhase === 'thinking') {
              currentPhase = 'answering';
              // Send phase change signal
              const phaseData = JSON.stringify({ phase: 'answering' });
              controller.enqueue(encoder.encode(`data: ${phaseData}\n\n`));
            }

            // Send thinking content
            if (reasoning && currentPhase === 'thinking') {
              const data = JSON.stringify({
                type: 'thinking',
                content: reasoning
              });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }

            // Send answer content
            if (content && currentPhase === 'answering') {
              const data = JSON.stringify({
                type: 'answering',
                content: content
              });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }

          // Send done signal
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));

          // Learn from this interaction asynchronously
          setImmediate(async () => {
            try {
              await learnFromInteraction(userId, {
                intent: contextEnhancement.intent,
                entities: contextEnhancement.entities,
                topics: [...contextEnhancement.entities.languages, ...contextEnhancement.entities.concepts],
                messageLength: message.length,
                responseQuality: 4, // Default, could be based on user feedback later
                wasHelpful: true, // Default assumption
                timestamp: new Date().toISOString()
              });
            } catch (error) {
              console.error('Failed to learn from interaction:', error);
            }
          });

          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          const errorData = JSON.stringify({ error: 'Streaming failed' });
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('Chat API Error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to start streaming' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}