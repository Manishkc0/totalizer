import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const MAX_BYTES = 8 * 1024 * 1024;

const allowedTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

/**
 * Stores a meter photo outside /public so it cannot be fetched by guessing a URL.
 * Call only from an authenticated server action/API after checking the user's
 * role and that the plant belongs to the user's industry.
 */
export async function saveMeterPhoto(input: {
  industryId: string;
  file: File;
}): Promise<string> {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(input.industryId)) {
    throw new Error("Invalid industry identifier.");
  }

  const extension = allowedTypes[input.file.type];
  if (!extension) {
    throw new Error("Only JPG, PNG and WEBP images are allowed.");
  }

  if (input.file.size <= 0 || input.file.size > MAX_BYTES) {
    throw new Error("Photo must be between 1 byte and 8 MB.");
  }

  const bytes = Buffer.from(await input.file.arrayBuffer());
  const validSignature = extension === ".jpg"
    ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : extension === ".png"
      ? bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!validSignature) throw new Error("The uploaded file does not match its image type.");
  const relativePath = path.join(input.industryId, `${randomUUID()}${extension}`);
  const absolutePath = path.join(process.cwd(), "data", "uploads", relativePath);

  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, bytes, { flag: "wx" });

  // Store this relative path in Reading.photoPath. Never expose the filesystem path.
  return relativePath.split(path.sep).join("/");
}
