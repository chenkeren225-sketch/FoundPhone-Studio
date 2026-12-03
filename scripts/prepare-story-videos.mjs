import { execFileSync } from "node:child_process";
import { basename, extname } from "node:path";
import { copyFile } from "node:fs/promises";

const ffmpegOptions = ["-nostdin", "-loglevel", "error", "-y"];

export async function publishStoryVideo(original, name, items) {
  const legacyUrl = `./photos/${name}`;
  await copyFile(original, `public/${legacyUrl}`);
  const targets = items.filter((item) => item.kind === "video" && item.media === legacyUrl);
  if (!targets.length) return;

  const stem = basename(name, extname(name));
  const videoUrl = `./photos/${stem}-stream.mp4`;
  const posterUrl = `./photos/${stem}-poster.jpg`;
  execFileSync("ffmpeg", [
    ...ffmpegOptions,
    "-i", original,
    "-map", "0:v:0", "-map", "0:a:0?",
    "-vf", "scale='min(iw,720)':'min(ih,1280)':force_original_aspect_ratio=decrease:force_divisible_by=2",
    "-c:v", "libx264", "-preset", "fast", "-crf", "25", "-pix_fmt", "yuv420p",
    "-maxrate", "1400k", "-bufsize", "2800k",
    "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart",
    `public/${videoUrl}`,
  ]);
  execFileSync("ffmpeg", [
    ...ffmpegOptions,
    "-ss", "0.3", "-i", `public/${videoUrl}`, "-frames:v", "1",
    "-vf", "scale='min(iw,480)':-2", "-q:v", "4",
    `public/${posterUrl}`,
  ]);
  for (const item of targets) {
    item.media = videoUrl;
    item.meta.poster = posterUrl;
  }
}
