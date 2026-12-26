import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGES = 5;
const MAX_BASE64_LEN = 4_500_000; // ~3.3MB per compressed image

const HOUSE_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Short cozy Russian name for the home based on the photos/notes' },
    exteriorWallColor: { type: 'string', description: 'Hex color (#RRGGBB) of exterior facade walls' },
    roofColor: { type: 'string', description: 'Hex color (#RRGGBB) of roof' },
    trimColor: { type: 'string', description: 'Hex color (#RRGGBB) of window/door wooden trim' },
    yardNote: { type: 'string', description: 'Short Russian summary of the yard/surroundings observed' },
    rooms: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Must be one of: living, kitchen, bedroom' },
          name: { type: 'string', description: 'Russian room title' },
          wallColor: { type: 'string', description: 'Hex color (#RRGGBB) of room walls' },
          floorStyle: { type: 'string', description: 'One of: parquet, tile, laminate, carpet' },
          rugColor: { type: 'string', description: 'Hex color (#RRGGBB) for room rug' },
        },
        required: ['id', 'name', 'wallColor', 'floorStyle'],
      },
    },
    furniture: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            description: 'One of: sofa, coffee_table, fireplace, kitchen_counter, dining_table, bed, wardrobe, armchair',
          },
          roomId: { type: 'string', description: 'living, kitchen, or bedroom' },
          color: { type: 'string', description: 'Main hex color (#RRGGBB) seen in photo' },
          accentColor: { type: 'string', description: 'Accent cushion/blanket hex color (#RRGGBB)' },
        },
        required: ['kind', 'roomId', 'color'],
      },
    },
    summary: {
      type: 'string',
      description: 'Short 1-2 sentence Russian explanation of what palette and details were extracted from the photos',
    },
  },
  required: ['name', 'exteriorWallColor', 'roofColor', 'trimColor', 'rooms', 'furniture', 'summary'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '18mb' }));

  app.post('/api/analyze-house', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY не настроен на сервере. Вы можете редактировать схему дома вручную во вкладке «Редактор».',
        });
      }

      const body = req.body as {
        images?: Array<{ mimeType?: string; data?: string }>;
        description?: string;
      };

      const rawImages = Array.isArray(body?.images) ? body.images : [];
      const description = typeof body?.description === 'string' ? body.description.trim().slice(0, 2000) : '';

      if (rawImages.length === 0 && !description) {
        return res.status(400).json({
          error: 'Добавьте хотя бы одну фотографию комнаты/плана или короткое текстовое описание дома.',
        });
      }
      if (rawImages.length > MAX_IMAGES) {
        return res.status(400).json({
          error: `Можно загрузить не более ${MAX_IMAGES} изображений за один раз.`,
        });
      }

      const inputBlocks: Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = [];

      for (const img of rawImages) {
        if (
          !img ||
          typeof img.mimeType !== 'string' ||
          !ALLOWED_IMAGE_MIMES.has(img.mimeType) ||
          typeof img.data !== 'string' ||
          img.data.length === 0 ||
          img.data.length > MAX_BASE64_LEN
        ) {
          return res.status(400).json({
            error: 'Некорректный формат изображения. Поддерживаются JPG, PNG и WEBP до 3 МБ.',
          });
        }
        inputBlocks.push({
          type: 'image',
          mime_type: img.mimeType,
          data: img.data,
        });
      }

      inputBlocks.push({
        type: 'text',
        text:
          `Проанализируй приложенные фотографии/план частного дома и описание пользователя: "${description || 'нет дополнительного описания'}". ` +
          'Извлеки гармоничную, узнаваемую палитру фасада, крыши, стен комнат (living, kitchen, bedroom), типа полов (parquet, tile, laminate, carpet) и цветов ключевой мебели (sofa, bed, kitchen_counter, fireplace, dining_table, armchair, wardrobe), чтобы перенести атмосферу реального дома в уютную 3D-диораму в духе The Sims. ' +
          'Ответь строго в JSON по заданной схеме.',
      });

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputBlocks,
        system_instruction:
          'You are an architectural interior analyst translating real home photos and floorplan descriptions into clean, tasteful hex color palettes and room configurations for a cozy stylized 3D diorama house. Always return valid #RRGGBB hex colors (never harsh neon) and natural Russian labels.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: HOUSE_ANALYSIS_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Сервис анализа вернул пустой ответ. Попробуйте ещё раз.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json({ blueprint: parsed, summary: parsed.summary ?? 'Палитра и комнаты обновлены по вашим фото.' });
    } catch (err) {
      console.error('Error in /api/analyze-house:', err);
      const message = err instanceof Error ? err.message : 'Ошибка анализа фотографий';
      return res.status(500).json({ error: `Не удалось разобрать фото: ${message}` });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
