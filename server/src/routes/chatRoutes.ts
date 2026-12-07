import { Router } from 'express';
import { db } from '../db/index.js';
import { aiProviderService } from '../services/aiProviders.js';
import { routePrompt } from '../services/aiRouter.js';
import { calculateCost, estimateTokenCount } from '../services/costCalculator.js';
import { detectImageCommand, imageGeneratorService } from '../services/imageGenerator.js';

export const chatRouter = Router();

/**
 * Persist user + assistant messages to a conversation when conversationId is provided.
 */
async function persistConversationTurn(params: {
  conversationId?: string;
  userMessageId?: string;
  userContent?: string;
  assistantContent: string;
  modelId: string;
  provider?: 'openai' | 'anthropic' | 'google' | 'groq' | 'deepseek' | 'pollinations';
  latencyMs: number;
  metrics: Record<string, any>;
  thinking?: string;
}) {
  if (!params.conversationId) return;
  const conv = await db.getConversation(params.conversationId);
  if (!conv) return;

  if (params.userContent !== undefined) {
    const hasUser = conv.messages.some(
      (m) => m.id === params.userMessageId || (m.role === 'user' && m.content === params.userContent)
    );
    if (!hasUser) {
      conv.messages.push({
        id: params.userMessageId || ('m-' + Date.now() + '-usr'),
        role: 'user',
        content: params.userContent,
        timestamp: Date.now() - params.latencyMs
      });
    }
  }

  conv.messages.push({
    id: 'm-' + Date.now() + '-asst',
    role: 'assistant',
    content: params.assistantContent,
    modelId: params.modelId,
    provider: params.provider,
    timestamp: Date.now(),
    metrics: {
      ...params.metrics,
      firstTokenMs: Math.min(params.latencyMs, 250)
    },
    thinking: params.thinking || undefined
  });
  conv.updatedAt = Date.now();
  await db.saveConversation(conv);
}

/**
 * Direct image generation endpoint (Pollinations.ai)
 */
chatRouter.post('/generate-image', async (req, res) => {
  const { prompt, model, width, height, seed, enhance, conversationId, userMessageId, rawUserMessage } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required for image generation' });
  }

  try {
    const result = await imageGeneratorService.generateImage(prompt, { model, width, height, seed, enhance });
    const inputTokens = estimateTokenCount(prompt);
    const markdownContent = `![${result.prompt}](${result.imageUrl})\n\n*Generated via **Pollinations.ai (${result.model})** • ${result.width}×${result.height} • ${result.latencyMs}ms*`;

    await db.recordUsage({
      id: 'u-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      timestamp: Date.now(),
      modelId: `pollinations-${result.model}`,
      provider: 'pollinations',
      inputTokens,
      outputTokens: 0,
      costUSD: 0,
      latencyMs: result.latencyMs,
      success: true
    });

    const metrics = {
      inputTokens,
      outputTokens: 0,
      costUSD: 0,
      latencyMs: result.latencyMs,
      isSimulated: false
    };

    await persistConversationTurn({
      conversationId,
      userMessageId,
      userContent: rawUserMessage || prompt,
      assistantContent: markdownContent,
      modelId: `pollinations-${result.model}`,
      provider: 'pollinations',
      latencyMs: result.latencyMs,
      metrics
    });

    res.json({
      success: true,
      ...result,
      content: markdownContent,
      metrics
    });
  } catch (err: any) {
    console.error('[Image Generation Error]', err);
    res.status(500).json({ error: err.message || 'Image generation failed' });
  }
});

/**
 * Route recommendation endpoint
 */
chatRouter.post('/route-recommend', (req, res) => {
  const { prompt, preference } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Prompt is required' });
  }
  const recommendation = routePrompt(prompt, preference);
  res.json(recommendation);
});

/**
 * Streaming chat endpoint using Server-Sent Events (SSE)
 */
chatRouter.post('/stream', async (req, res) => {
  const { conversationId, modelId, messages, systemPrompt, userMessageId } = req.body;

  if (!modelId || !messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid request body' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let fullContent = '';
  let fullThinking = '';

  const lastUserMsg = messages[messages.length - 1];
  const isPollinationsModelSelected = typeof modelId === 'string' && modelId.startsWith('pollinations-');
  const imageDetection = lastUserMsg?.role === 'user' && typeof lastUserMsg.content === 'string'
    ? detectImageCommand(lastUserMsg.content)
    : { isImageRequest: false, isExplicitCommand: false, prompt: '', options: {} };

  if (imageDetection.isImageRequest || isPollinationsModelSelected) {
    const effectivePrompt = imageDetection.prompt || (typeof lastUserMsg?.content === 'string' ? lastUserMsg.content.trim() : '');
    const effectiveOptions = imageDetection.options || {};
    const resolvedModelId = `pollinations-${effectiveOptions.model || 'flux'}`;

    try {
      if (!effectivePrompt) {
        const usageMsg = `Please provide an image description after the command.\n\n**Examples:**\n- \`/image futuristic neon Tokyo street in rain\`\n- \`/image minimalist red and black logo --width=1024 --height=1024\``;
        res.write(`data: ${JSON.stringify({ type: 'token', token: usageMsg })}\n\n`);
        res.write(`data: ${JSON.stringify({
          type: 'done',
          metrics: { inputTokens: 0, outputTokens: estimateTokenCount(usageMsg), costUSD: 0, latencyMs: 10, isSimulated: false },
          content: usageMsg,
          modelId: resolvedModelId
        })}\n\n`);
        res.end();
        return;
      }

      const statusThought = `Routing to Pollinations.ai (${effectiveOptions.model || 'flux'}) for prompt: "${effectivePrompt}"...\n`;
      fullThinking = statusThought;
      res.write(`data: ${JSON.stringify({ type: 'thinking', thought: statusThought })}\n\n`);

      const imgResult = await imageGeneratorService.generateImage(effectivePrompt, effectiveOptions);
      const inputTokens = estimateTokenCount(effectivePrompt);
      const markdownContent = `![${imgResult.prompt}](${imgResult.imageUrl})\n\n*Generated via **Pollinations.ai (${imgResult.model})** • ${imgResult.width}×${imgResult.height} • ${imgResult.latencyMs}ms*`;
      fullContent = markdownContent;

      const metrics = {
        inputTokens,
        outputTokens: 0,
        costUSD: 0,
        latencyMs: imgResult.latencyMs,
        isSimulated: false
      };

      await db.recordUsage({
        id: 'u-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        timestamp: Date.now(),
        modelId: `pollinations-${imgResult.model}`,
        provider: 'pollinations',
        inputTokens,
        outputTokens: 0,
        costUSD: 0,
        latencyMs: imgResult.latencyMs,
        success: true
      });

      await persistConversationTurn({
        conversationId,
        userMessageId,
        userContent: lastUserMsg?.content,
        assistantContent: markdownContent,
        modelId: `pollinations-${imgResult.model}`,
        provider: 'pollinations',
        latencyMs: imgResult.latencyMs,
        metrics,
        thinking: fullThinking
      });

      res.write(`data: ${JSON.stringify({ type: 'token', token: markdownContent })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done', metrics, content: markdownContent, thinking: fullThinking, modelId: `pollinations-${imgResult.model}` })}\n\n`);
      res.end();
      return;
    } catch (err: any) {
      const errorMsg = `> ⚠️ **Image Generation Error (Pollinations.ai)**: ${err.message || 'Failed to generate image'}`;
      res.write(`data: ${JSON.stringify({ type: 'token', token: errorMsg })}\n\n`);
      res.write(`data: ${JSON.stringify({
        type: 'done',
        metrics: { inputTokens: 0, outputTokens: estimateTokenCount(errorMsg), costUSD: 0, latencyMs: 0, isSimulated: false },
        content: errorMsg
      })}\n\n`);
      res.end();
      return;
    }
  }

  try {
    await aiProviderService.streamResponse(
      modelId,
      messages,
      systemPrompt,
      {
        onToken: (token: string) => {
          fullContent += token;
          res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
        },
        onThinking: (thought: string) => {
          fullThinking += thought;
          res.write(`data: ${JSON.stringify({ type: 'thinking', thought })}\n\n`);
        },
        onComplete: async (metrics) => {
          // Record usage metrics in DB
          const usageId = 'u-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
          await db.recordUsage({
            id: usageId,
            timestamp: Date.now(),
            modelId,
            provider: modelId.startsWith('claude') ? 'anthropic' : modelId.startsWith('gemini') ? 'google' : modelId.startsWith('groq') ? 'groq' : modelId.startsWith('deepseek') ? 'deepseek' : 'openai',
            inputTokens: metrics.inputTokens,
            outputTokens: metrics.outputTokens,
            costUSD: metrics.costUSD,
            latencyMs: metrics.latencyMs,
            success: true
          });

          // If conversationId is supplied, persist messages
          if (conversationId) {
            const conv = await db.getConversation(conversationId);
            if (conv) {
              const lastUserMsg = messages[messages.length - 1];
              const assistantMsg = {
                id: 'm-' + Date.now() + '-asst',
                role: 'assistant' as const,
                content: fullContent,
                modelId,
                timestamp: Date.now(),
                metrics: {
                  ...metrics,
                  firstTokenMs: Math.min(metrics.latencyMs, 250)
                },
                thinking: fullThinking || undefined
              };

              // Make sure user message is present
              const hasUser = conv.messages.some(m => m.id === userMessageId || (m.role === 'user' && m.content === lastUserMsg.content));
              if (!hasUser && lastUserMsg) {
                conv.messages.push({
                  id: userMessageId || ('m-' + Date.now() + '-usr'),
                  role: 'user',
                  content: lastUserMsg.content,
                  timestamp: Date.now() - metrics.latencyMs
                });
              }

              conv.messages.push(assistantMsg);
              conv.updatedAt = Date.now();
              await db.saveConversation(conv);
            }
          }

          res.write(`data: ${JSON.stringify({ type: 'done', metrics, content: fullContent, thinking: fullThinking })}\n\n`);
          res.end();
        },
        onError: (err) => {
          res.write(`data: ${JSON.stringify({ type: 'error', error: err.message || 'Stream error' })}\n\n`);
          res.end();
        }
      }
    );
  } catch (err: any) {
    res.write(`data: ${JSON.stringify({ type: 'error', error: err.message || 'Stream failed' })}\n\n`);
    res.end();
  }
});

/**
 * Compare endpoint: run prompt against multiple models in parallel
 */
chatRouter.post('/compare', async (req, res) => {
  const { prompt, modelIds, systemPrompt } = req.body;

  if (!prompt || !modelIds || !Array.isArray(modelIds) || modelIds.length === 0) {
    return res.status(400).json({ error: 'Prompt and modelIds array are required' });
  }

  const results = await Promise.all(
    modelIds.map(async (modelId) => {
      let content = '';
      let thinking = '';
      const startTime = Date.now();

      return new Promise((resolve) => {
        aiProviderService.streamResponse(
          modelId,
          [{ role: 'user', content: prompt }],
          systemPrompt,
          {
            onToken: (tok) => { content += tok; },
            onThinking: (th) => { thinking += th; },
            onComplete: async (metrics) => {
              // Log usage
              await db.recordUsage({
                id: 'u-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
                timestamp: Date.now(),
                modelId,
                provider: modelId.startsWith('claude') ? 'anthropic' : modelId.startsWith('gemini') ? 'google' : modelId.startsWith('groq') ? 'groq' : modelId.startsWith('deepseek') ? 'deepseek' : 'openai',
                inputTokens: metrics.inputTokens,
                outputTokens: metrics.outputTokens,
                costUSD: metrics.costUSD,
                latencyMs: metrics.latencyMs,
                success: true
              });

              resolve({
                modelId,
                content,
                thinking: thinking || undefined,
                metrics: {
                  ...metrics,
                  totalTimeMs: Date.now() - startTime
                },
                success: true
              });
            },
            onError: (err) => {
              resolve({
                modelId,
                content: `Error generating response: ${err.message || 'Unknown error'}`,
                metrics: {
                  inputTokens: estimateTokenCount(prompt),
                  outputTokens: 0,
                  costUSD: 0,
                  latencyMs: Date.now() - startTime,
                  isSimulated: false
                },
                success: false,
                error: err.message
              });
            }
          }
        );
      });
    })
  );

  res.json({ results });
});
