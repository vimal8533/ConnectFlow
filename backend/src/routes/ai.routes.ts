import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { status: 'error', message: 'AI rate limit exceeded. Please try again later.' },
});

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest';

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError('AI features are not configured on the server.', 503);
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const res = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt.slice(0, 6000) }] }],
    }),
  });

  if (!res.ok) {
    throw new AppError(`AI provider error (HTTP ${res.status}).`, 502);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new AppError('AI provider returned an empty response.', 502);
  }
  return text;
}

export const aiRouter = Router();

aiRouter.use(requireAuth);
aiRouter.use(aiRateLimiter);

aiRouter.post('/smart-replies', async (req, res, next) => {
  try {
    const { messages } = req.body as { messages?: unknown };
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new AppError('messages array is required.', 400);
    }
    const context = messages
      .slice(-10)
      .filter((m): m is string => typeof m === 'string')
      .map((m) => m.slice(0, 300))
      .join('\n');

    const prompt = `Suggest exactly 3 short, friendly, natural chat reply options (one per line, no numbering or quotes) for this recent conversation:\n${context}`;
    const raw = await callGemini(prompt);
    const replies = raw
      .split('\n')
      .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
      .filter(Boolean)
      .slice(0, 3);

    res.status(200).json({ status: 'ok', replies });
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/summarize', async (req, res, next) => {
  try {
    const { messages } = req.body as { messages?: unknown };
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new AppError('messages array is required.', 400);
    }
    const context = messages
      .slice(-30)
      .filter((m): m is string => typeof m === 'string')
      .map((m) => m.slice(0, 400))
      .join('\n');

    const summary = await callGemini(
      `Provide a concise 2-3 bullet summary of this chat conversation:\n${context}`,
    );
    res.status(200).json({ status: 'ok', summary });
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/translate', async (req, res, next) => {
  try {
    const { text, targetLanguage } = req.body as {
      text?: unknown;
      targetLanguage?: unknown;
    };
    if (typeof text !== 'string' || text.trim().length === 0) {
      throw new AppError('text is required.', 400);
    }
    if (typeof targetLanguage !== 'string' || targetLanguage.trim().length === 0) {
      throw new AppError('targetLanguage is required.', 400);
    }
    const translation = await callGemini(
      `Translate the following message into ${targetLanguage.trim()}. Return only the translated text:\n${text.slice(0, 2000)}`,
    );
    res.status(200).json({ status: 'ok', translation });
  } catch (error) {
    next(error);
  }
});

aiRouter.post('/rewrite', async (req, res, next) => {
  try {
    const { text, tone } = req.body as { text?: unknown; tone?: unknown };
    if (typeof text !== 'string' || text.trim().length === 0) {
      throw new AppError('text is required.', 400);
    }
    const style =
      typeof tone === 'string' && tone.trim().length > 0 ? tone.trim() : 'clear and polite';
    const rewritten = await callGemini(
      `Fix grammar and rewrite the following message to be ${style}. Return only the rewritten message:\n${text.slice(0, 2000)}`,
    );
    res.status(200).json({ status: 'ok', rewritten });
  } catch (error) {
    next(error);
  }
});
