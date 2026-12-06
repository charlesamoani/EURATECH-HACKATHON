import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

/** The private bucket declared in neon.ts. */
export const BUCKET = "uploads";

let files: Files | null = null;

export function storageConfigured(): boolean {
  return !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_ENDPOINT_URL_S3);
}

/** Files SDK over Neon Object Storage. Credentials come from the AWS_* env vars on the server. */
export function storage(): Files {
  if (!files) files = new Files({ adapter: neon({ bucket: BUCKET }) });
  return files;
}
