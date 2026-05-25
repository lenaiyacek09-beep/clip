import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execAsync = promisify(exec);

const TEMP_DIR = "/tmp/autoclip";

// Ensure temp directory exists
function ensureTempDir() {
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
}

/**
 * Download video from YouTube or TikTok using yt-dlp
 */
export async function downloadVideo(
  url: string,
  outputId: string
): Promise<{ videoPath: string; audioPath: string }> {
  ensureTempDir();

  const videoPath = path.join(TEMP_DIR, `${outputId}.mp4`);
  const audioPath = path.join(TEMP_DIR, `${outputId}.mp3`);

  // Download video
  const videoCmd = `yt-dlp -f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" --merge-output-format mp4 -o "${videoPath}" "${url}"`;
  await execAsync(videoCmd, { timeout: 120000 });

  // Extract audio for transcription
  const audioCmd = `ffmpeg -i "${videoPath}" -vn -acodec libmp3lame -q:a 4 "${audioPath}" -y`;
  await execAsync(audioCmd, { timeout: 60000 });

  return { videoPath, audioPath };
}

/**
 * Clip video to specific time range using ffmpeg
 */
export async function clipVideo(
  inputPath: string,
  outputId: string,
  startTime: string,
  endTime: string
): Promise<string> {
  ensureTempDir();

  const outputPath = path.join(TEMP_DIR, `${outputId}_clipped.mp4`);

  const cmd = `ffmpeg -i "${inputPath}" -ss ${startTime} -to ${endTime} -c:v libx264 -c:a aac -y "${outputPath}"`;
  await execAsync(cmd, { timeout: 120000 });

  return outputPath;
}

/**
 * Clip audio to specific time range
 */
export async function clipAudio(
  inputPath: string,
  outputId: string,
  startTime: string,
  endTime: string
): Promise<string> {
  ensureTempDir();

  const outputPath = path.join(TEMP_DIR, `${outputId}_clipped.mp3`);

  const cmd = `ffmpeg -i "${inputPath}" -ss ${startTime} -to ${endTime} -acodec libmp3lame -q:a 4 -y "${outputPath}"`;
  await execAsync(cmd, { timeout: 60000 });

  return outputPath;
}

/**
 * Get video duration in seconds
 */
export async function getVideoDuration(videoPath: string): Promise<number> {
  const cmd = `ffprobe -v error -show_entries format=duration -of csv=p=0 "${videoPath}"`;
  const { stdout } = await execAsync(cmd);
  return parseFloat(stdout.trim());
}

/**
 * Cleanup temp files for a specific job
 */
export function cleanupFiles(outputId: string) {
  const patterns = [
    `${outputId}.mp4`,
    `${outputId}.mp3`,
    `${outputId}_clipped.mp4`,
    `${outputId}_clipped.mp3`,
    `${outputId}_subtitled.mp4`,
  ];

  for (const pattern of patterns) {
    const filePath = path.join(TEMP_DIR, pattern);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}
