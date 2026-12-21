import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/greetings/generate', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      senderName?: unknown;
      recipientName?: unknown;
      occasion?: unknown;
      themeName?: unknown;
    };

    const senderName =
      typeof body.senderName === 'string' ? body.senderName.trim().slice(0, 80) : '';
    const recipientName =
      typeof body.recipientName === 'string'
        ? body.recipientName.trim().slice(0, 80)
        : '';
    const occasion =
      typeof body.occasion === 'string' ? body.occasion.trim().slice(0, 60) : 'Welcome';
    const themeName =
      typeof body.themeName === 'string'
        ? body.themeName.trim().slice(0, 60)
        : 'Cosmic Twilight';

    const promptParts = [
      `Occasion or tone: ${occasion}.`,
      `Visual theme mood: ${themeName}.`,
      recipientName
        ? `Recipient name: ${recipientName}.`
        : 'No specific recipient name provided; keep it welcoming for a friend or colleague.',
      senderName
        ? `Sender name: ${senderName}.`
        : 'No sender name provided.',
      'Write a short, warm greeting card headline (2 to 6 words), a sincere personal message (1 to 2 sentences, max 160 characters), and one original short inspirational quote (max 110 characters) with an attribution.',
    ];

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptParts.join(' '),
        system_instruction:
          'You craft crisp, warm, human greeting card copy without clichés or emojis. Return valid JSON matching the schema.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: {
                type: 'string',
                description: 'Short greeting headline, 2 to 6 words.',
              },
              message: {
                type: 'string',
                description: 'Warm personal greeting message, 1 to 2 sentences.',
              },
              quoteText: {
                type: 'string',
                description: 'Short uplifting quote without surrounding quotation marks.',
              },
              quoteAuthor: {
                type: 'string',
                description: 'Short attribution for the quote, e.g. Sender or Studio Note.',
              },
            },
            required: ['headline', 'message', 'quoteText', 'quoteAuthor'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        headline?: string;
        message?: string;
        quoteText?: string;
        quoteAuthor?: string;
      };

      res.json({
        headline: String(parsed.headline || 'Hello there!').trim(),
        message: String(parsed.message || '').trim(),
        quoteText: String(parsed.quoteText || '').trim(),
        quoteAuthor: String(parsed.quoteAuthor || senderName || 'Studio Note').trim(),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate greeting with Gemini.';
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
