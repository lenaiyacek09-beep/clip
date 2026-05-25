import axios from "axios";

// LibreTranslate - free and open source
// Public instance: https://libretranslate.com (rate limited)
// You can also self-host for unlimited usage
const LIBRE_TRANSLATE_URL =
  process.env.LIBRETRANSLATE_URL || "https://libretranslate.com";
const LIBRE_TRANSLATE_KEY = process.env.LIBRETRANSLATE_API_KEY || "";

interface TranslateOptions {
  text: string;
  sourceLang: string;
  targetLang: string;
}

/**
 * Translate text using LibreTranslate API
 */
export async function translateText({
  text,
  sourceLang,
  targetLang,
}: TranslateOptions): Promise<string> {
  if (!text || text.trim().length === 0) {
    return "";
  }

  // If source and target are the same, return original
  if (sourceLang === targetLang) {
    return text;
  }

  try {
    const payload: Record<string, string> = {
      q: text,
      source: sourceLang,
      target: targetLang,
      format: "text",
    };

    // Add API key if configured
    if (LIBRE_TRANSLATE_KEY) {
      payload.api_key = LIBRE_TRANSLATE_KEY;
    }

    const response = await axios.post(
      `${LIBRE_TRANSLATE_URL}/translate`,
      payload,
      {
        headers: { "Content-Type": "application/json" },
        timeout: 30000,
      }
    );

    return response.data.translatedText;
  } catch (error: any) {
    // Fallback: try MyMemory API (free, no key needed, 5000 chars/day)
    console.warn("LibreTranslate failed, trying MyMemory fallback...");
    return translateWithMyMemory({ text, sourceLang, targetLang });
  }
}

/**
 * Fallback translator using MyMemory API (free, no API key needed)
 * Limit: 5000 characters/day for anonymous users
 */
async function translateWithMyMemory({
  text,
  sourceLang,
  targetLang,
}: TranslateOptions): Promise<string> {
  try {
    const langPair = `${sourceLang}|${targetLang}`;
    const response = await axios.get(
      `https://api.mymemory.translated.net/get`,
      {
        params: {
          q: text.substring(0, 500), // MyMemory has char limit per request
          langpair: langPair,
        },
        timeout: 15000,
      }
    );

    if (response.data.responseStatus === 200) {
      return response.data.responseData.translatedText;
    }

    return text; // Return original if translation fails
  } catch {
    return text; // Return original if all fails
  }
}

/**
 * Translate long text by splitting into chunks
 */
export async function translateLongText(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<string> {
  if (!text || sourceLang === targetLang) return text;

  // Split by sentences
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const chunks: string[] = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > 400) {
      if (currentChunk) chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += sentence;
    }
  }
  if (currentChunk) chunks.push(currentChunk.trim());

  // Translate each chunk
  const translatedChunks = await Promise.all(
    chunks.map((chunk) =>
      translateText({ text: chunk, sourceLang, targetLang })
    )
  );

  return translatedChunks.join(" ");
}

/**
 * Detect source language from transcript language code
 * Map AssemblyAI language codes to LibreTranslate codes
 */
export function mapLanguageCode(assemblyCode: string): string {
  const mapping: Record<string, string> = {
    en: "en",
    en_us: "en",
    en_uk: "en",
    id: "id",
    ms: "id", // Malay → Indonesian (close enough)
    es: "es",
    fr: "fr",
    de: "de",
    ja: "ja",
    ko: "ko",
    zh: "zh",
    pt: "pt",
    ru: "ru",
    ar: "ar",
    hi: "hi",
  };

  return mapping[assemblyCode.toLowerCase()] || "en";
}
