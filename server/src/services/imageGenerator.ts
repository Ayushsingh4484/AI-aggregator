import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DATA_DIR, db } from '../db/index.js';

export const IMAGES_DIR = path.join(DATA_DIR, 'images');

if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

export interface ImageGenerationOptions {
  model?: string;
  width?: number;
  height?: number;
  seed?: number;
  enhance?: boolean;
  nologo?: boolean;
}

export interface ImageGenerationResult {
  imageUrl: string;
  filename: string;
  prompt: string;
  model: string;
  width: number;
  height: number;
  latencyMs: number;
  contentType: string;
}

export interface ImageCommandDetection {
  isImageRequest: boolean;
  isExplicitCommand: boolean;
  prompt: string;
  options: ImageGenerationOptions;
}

/**
 * Parse optional inline flags like --model=flux --width=1024 --height=768 --seed=42
 */
function parsePromptAndOptions(rawPrompt: string): { prompt: string; options: ImageGenerationOptions } {
  const options: ImageGenerationOptions = {};
  let cleaned = rawPrompt;

  cleaned = cleaned.replace(/--model=([^\s]+)/gi, (_, val) => {
    options.model = val;
    return '';
  });
  cleaned = cleaned.replace(/--width=(\d+)/gi, (_, val) => {
    options.width = Math.min(2048, Math.max(256, parseInt(val, 10)));
    return '';
  });
  cleaned = cleaned.replace(/--height=(\d+)/gi, (_, val) => {
    options.height = Math.min(2048, Math.max(256, parseInt(val, 10)));
    return '';
  });
  cleaned = cleaned.replace(/--seed=(\d+)/gi, (_, val) => {
    options.seed = parseInt(val, 10);
    return '';
  });

  return {
    prompt: cleaned.replace(/\s+/g, ' ').trim(),
    options,
  };
}

/**
 * Detect whether a chat message is an explicit slash command (/image, /img, /imagine)
 * or a direct natural-language request to generate an image.
 */
export function detectImageCommand(message: string): ImageCommandDetection {
  const trimmed = message.trim();

  // Explicit slash commands: /image, /img, /imagine, /generate-image
  const slashMatch = trimmed.match(/^\/(?:image|img|imagine|generate-image)(?:\s+([\s\S]+))?$/i);
  if (slashMatch) {
    const { prompt, options } = parsePromptAndOptions(slashMatch[1] || '');
    return {
      isImageRequest: true,
      isExplicitCommand: true,
      prompt,
      options,
    };
  }

  // Natural-language image generation intent (avoid matching coding/explanation queries)
  const codeOrExplainPattern = /\b(code|script|function|component|react|html|css|python|javascript|typescript|api|tutorial|explain|how to|how does)\b/i;
  if (!codeOrExplainPattern.test(trimmed)) {
    const naturalMatch = trimmed.match(
      /^(?:please\s+|can you\s+|could you\s+|hey\s+|hi\s+)?(?:generate|create|make|draw|paint|render|design|produce|sketch)\s+(?:me\s+)?(?:an?\s+)?(?:ai\s+)?(?:image|picture|photo|photograph|illustration|artwork|painting|drawing|portrait|wallpaper|logo|icon|poster|banner)(?:\s+(?:of|for|with|showing|depicting|about|in)\s+|\s*[:\-]\s*|\s+)(.+)$/i
    );

    if (naturalMatch && naturalMatch[1]) {
      const { prompt, options } = parsePromptAndOptions(naturalMatch[1]);
      if (prompt.length >= 2) {
        return {
          isImageRequest: true,
          isExplicitCommand: false,
          prompt,
          options,
        };
      }
    }
  }

  return {
    isImageRequest: false,
    isExplicitCommand: false,
    prompt: '',
    options: {},
  };
}

function extensionFromContentType(contentType: string): string {
  const lower = contentType.toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('gif')) return 'gif';
  return 'jpg';
}

export class ImageGeneratorService {
  /**
   * Generate an image via Pollinations.ai (gen.pollinations.ai) using the configured secret key,
   * save it to server/data/images, and return a local /api/images/... URL.
   */
  async generateImage(
    prompt: string,
    options: ImageGenerationOptions = {}
  ): Promise<ImageGenerationResult> {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      throw new Error('Image prompt is required. Usage: /image <description of the image>');
    }

    const apiKey = db.getProviderKey('pollinations') || process.env.POLLINATIONS_API_KEY;
    if (!apiKey) {
      throw new Error('No POLLINATIONS_API_KEY configured. Please set it in server/.env or Settings > API Keys.');
    }

    const model = options.model || 'flux';
    const width = options.width || 1024;
    const height = options.height || 1024;
    const nologo = options.nologo !== false;

    const params = new URLSearchParams({
      model,
      width: String(width),
      height: String(height),
      nologo: String(nologo),
    });

    if (options.seed !== undefined) {
      params.set('seed', String(options.seed));
    }
    if (options.enhance) {
      params.set('enhance', 'true');
    }

    const endpoint = `https://gen.pollinations.ai/image/${encodeURIComponent(cleanPrompt)}?${params.toString()}`;
    const startTime = Date.now();

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      let message = `Pollinations API returned HTTP ${response.status}`;
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.error?.message) message = parsed.error.message;
        else if (parsed.message) message = parsed.message;
        else if (parsed.error && typeof parsed.error === 'string') message = parsed.error;
      } catch {
        if (errorText) message += `: ${errorText.slice(0, 200)}`;
      }
      throw new Error(message);
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/')) {
      const bodyText = await response.text().catch(() => '');
      throw new Error(`Unexpected response from Pollinations (${contentType}): ${bodyText.slice(0, 200)}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0) {
      throw new Error('Pollinations returned an empty image.');
    }

    if (!fs.existsSync(IMAGES_DIR)) {
      fs.mkdirSync(IMAGES_DIR, { recursive: true });
    }

    const ext = extensionFromContentType(contentType);
    const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const filePath = path.join(IMAGES_DIR, filename);
    fs.writeFileSync(filePath, buffer);

    return {
      imageUrl: `/api/images/${filename}`,
      filename,
      prompt: cleanPrompt,
      model,
      width,
      height,
      latencyMs: Date.now() - startTime,
      contentType,
    };
  }
}

export const imageGeneratorService = new ImageGeneratorService();
