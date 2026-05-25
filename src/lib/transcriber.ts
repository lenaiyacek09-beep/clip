import axios from "axios";
import fs from "fs";

const ASSEMBLY_AI_KEY = process.env.ASSEMBLYAI_API_KEY || "";
const ASSEMBLY_API_URL = "https://api.assemblyai.com/v2";

interface TranscriptWord {
  text: string;
  start: number;
  end: number;
  confidence: number;
}

interface TranscriptResult {
  text: string;
  words: TranscriptWord[];
  language_code: string;
}

/**
 * Upload audio file to AssemblyAI
 */
async function uploadAudio(audioPath: string): Promise<string> {
  const data = fs.readFileSync(audioPath);

  const response = await axios.post(`${ASSEMBLY_API_URL}/upload`, data, {
    headers: {
      authorization: ASSEMBLY_AI_KEY,
      "content-type": "application/octet-stream",
      "transfer-encoding": "chunked",
    },
    maxBodyLength: Infinity,
  });

  return response.data.upload_url;
}

/**
 * Transcribe audio using AssemblyAI
 * Returns full transcript with word-level timestamps
 */
export async function transcribeAudio(
  audioPath: string
): Promise<TranscriptResult> {
  if (!ASSEMBLY_AI_KEY) {
    throw new Error(
      "ASSEMBLYAI_API_KEY tidak ditemukan. Tambahkan ke environment variables."
    );
  }

  // Step 1: Upload the audio
  const uploadUrl = await uploadAudio(audioPath);

  // Step 2: Create transcription request
  const transcriptResponse = await axios.post(
    `${ASSEMBLY_API_URL}/transcript`,
    {
      audio_url: uploadUrl,
      language_detection: true,
    },
    {
      headers: { authorization: ASSEMBLY_AI_KEY },
    }
  );

  const transcriptId = transcriptResponse.data.id;

  // Step 3: Poll for completion
  let result;
  while (true) {
    const pollResponse = await axios.get(
      `${ASSEMBLY_API_URL}/transcript/${transcriptId}`,
      {
        headers: { authorization: ASSEMBLY_AI_KEY },
      }
    );

    result = pollResponse.data;

    if (result.status === "completed") {
      break;
    } else if (result.status === "error") {
      throw new Error(`Transcription failed: ${result.error}`);
    }

    // Wait 3 seconds before polling again
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }

  return {
    text: result.text,
    words: result.words || [],
    language_code: result.language_code || "en",
  };
}

/**
 * Analyze transcript to find the most interesting segments
 * Uses word density, pauses, and keyword detection
 */
export function findHighlightSegments(
  words: TranscriptWord[],
  maxDuration: number = 60
): { start: number; end: number } {
  if (words.length === 0) {
    return { start: 0, end: maxDuration * 1000 };
  }

  const windowMs = maxDuration * 1000; // Convert to milliseconds
  let bestStart = 0;
  let bestScore = 0;

  // Keywords that indicate interesting content
  const interestingKeywords = [
    "amazing", "incredible", "important", "secret", "best",
    "worst", "never", "always", "must", "breaking",
    "wow", "crazy", "insane", "perfect", "finally",
    "luar biasa", "penting", "rahasia", "terbaik", "terburuk",
    "harus", "gila", "sempurna", "akhirnya",
  ];

  // Slide window across transcript
  for (let i = 0; i < words.length; i++) {
    const windowStart = words[i].start;
    const windowEnd = windowStart + windowMs;

    // Get words in this window
    const windowWords = words.filter(
      (w) => w.start >= windowStart && w.end <= windowEnd
    );

    if (windowWords.length === 0) continue;

    // Score: word density (more words = more speech = more interesting)
    let score = windowWords.length;

    // Bonus for high confidence words
    score += windowWords.filter((w) => w.confidence > 0.9).length * 0.5;

    // Bonus for interesting keywords
    for (const word of windowWords) {
      if (
        interestingKeywords.some((kw) =>
          word.text.toLowerCase().includes(kw)
        )
      ) {
        score += 3;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestStart = windowStart;
    }
  }

  // Convert ms to seconds for ffmpeg
  const startSec = Math.floor(bestStart / 1000);
  const endSec = startSec + maxDuration;

  return { start: startSec * 1000, end: endSec * 1000 };
}

/**
 * Format milliseconds to HH:MM:SS format
 */
export function msToTimestamp(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
