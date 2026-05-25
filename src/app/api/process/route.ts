import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import {
  downloadVideo,
  clipVideo,
  clipAudio,
  getVideoDuration,
  cleanupFiles,
} from "@/lib/downloader";
import {
  transcribeAudio,
  findHighlightSegments,
  msToTimestamp,
} from "@/lib/transcriber";
import { translateLongText, mapLanguageCode } from "@/lib/translator";

export const maxDuration = 300; // 5 minutes max for Vercel Pro

interface ProcessRequest {
  url: string;
  language: "en" | "id";
  clipMode: "duration" | "highlight";
  startTime?: string;
  endTime?: string;
}

export async function POST(request: NextRequest) {
  const jobId = uuidv4();

  try {
    const body: ProcessRequest = await request.json();
    const { url, language, clipMode, startTime, endTime } = body;

    // Validate URL
    if (!url) {
      return NextResponse.json({ error: "URL diperlukan" }, { status: 400 });
    }

    const isYouTube =
      url.includes("youtube.com") || url.includes("youtu.be");
    const isTikTok = url.includes("tiktok.com");

    if (!isYouTube && !isTikTok) {
      return NextResponse.json(
        { error: "Hanya URL YouTube dan TikTok yang didukung" },
        { status: 400 }
      );
    }

    // Step 1: Download video and extract audio
    console.log(`[${jobId}] Downloading video...`);
    const { videoPath, audioPath } = await downloadVideo(url, jobId);

    // Step 2: Determine clip range
    let clipStartTime = startTime || "00:00:00";
    let clipEndTime = endTime || "00:01:00";
    let audioToTranscribe = audioPath;

    if (clipMode === "duration" && startTime && endTime) {
      // Clip video to specified duration
      console.log(`[${jobId}] Clipping video ${startTime} - ${endTime}...`);
      await clipVideo(videoPath, jobId, startTime, endTime);
      audioToTranscribe = await clipAudio(audioPath, jobId, startTime, endTime);
    } else if (clipMode === "highlight") {
      // First transcribe the full audio to find highlights
      console.log(`[${jobId}] Transcribing full audio for highlight detection...`);
      const fullTranscript = await transcribeAudio(audioPath);

      // Find most interesting 60-second segment
      const duration = await getVideoDuration(videoPath);
      const maxClipDuration = Math.min(60, duration);
      const highlight = findHighlightSegments(
        fullTranscript.words,
        maxClipDuration
      );

      clipStartTime = msToTimestamp(highlight.start);
      clipEndTime = msToTimestamp(highlight.end);

      console.log(
        `[${jobId}] Best highlight: ${clipStartTime} - ${clipEndTime}`
      );

      // Clip the video
      await clipVideo(videoPath, jobId, clipStartTime, clipEndTime);
      audioToTranscribe = await clipAudio(
        audioPath,
        jobId,
        clipStartTime,
        clipEndTime
      );
    }

    // Step 3: Transcribe the clipped audio
    console.log(`[${jobId}] Transcribing audio...`);
    const transcript = await transcribeAudio(audioToTranscribe);

    // Step 4: Translate subtitle
    console.log(`[${jobId}] Translating to ${language}...`);
    const sourceLang = mapLanguageCode(transcript.language_code);
    const targetLang = language;

    let translatedText = transcript.text;
    if (sourceLang !== targetLang) {
      translatedText = await translateLongText(
        transcript.text,
        sourceLang,
        targetLang
      );
    }

    // Step 5: Generate SRT subtitle format
    const subtitleSrt = generateSrt(transcript.text, translatedText, clipMode === "duration" ? startTime : clipStartTime);

    // Cleanup temp files
    cleanupFiles(jobId);

    // Return result
    return NextResponse.json({
      success: true,
      message: "Video berhasil diproses!",
      subtitles: translatedText,
      subtitleSrt,
      originalText: transcript.text,
      detectedLanguage: transcript.language_code,
      clipRange: {
        start: clipStartTime,
        end: clipEndTime,
      },
      // Note: In production, you'd upload the clipped video to a storage service
      // and return a download URL. For demo, we return the subtitle text.
      downloadUrl: null,
    });
  } catch (error: any) {
    console.error(`[${jobId}] Error:`, error);

    // Cleanup on error
    cleanupFiles(jobId);

    const message =
      error.message || "Terjadi kesalahan saat memproses video";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Generate simple SRT subtitle format
 */
function generateSrt(
  originalText: string,
  translatedText: string,
  startTime?: string
): string {
  const sentences = translatedText.match(/[^.!?]+[.!?]+/g) || [translatedText];
  let srt = "";
  let index = 1;
  let currentMs = 0;

  for (const sentence of sentences) {
    const words = sentence.trim().split(" ").length;
    const durationMs = Math.max(words * 400, 2000); // ~400ms per word, min 2s

    const start = formatSrtTime(currentMs);
    const end = formatSrtTime(currentMs + durationMs);

    srt += `${index}\n`;
    srt += `${start} --> ${end}\n`;
    srt += `${sentence.trim()}\n\n`;

    currentMs += durationMs;
    index++;
  }

  return srt;
}

function formatSrtTime(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")},${String(milliseconds).padStart(3, "0")}`;
}
