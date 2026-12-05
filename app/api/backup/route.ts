import { randomBytes } from "node:crypto";
import { errorJson, guard } from "@/lib/guard";
import { BACKUP_DAYS, BACKUP_MAX_BYTES, hasMagic, newCode } from "@/lib/backupFormat";
import { db, dbConfigured } from "@/lib/server/db";
import { storage, storageConfigured } from "@/lib/server/storage";

/** Store an encrypted backup. The body is ciphertext only; it is never logged. */
export async function POST(req: Request) {
  const g = await guard(req, process.env, BACKUP_MAX_BYTES);
  if (g) return errorJson(g);
  if (!dbConfigured() || !storageConfigured()) return errorJson({ status: 503, code: "NOT_CONFIGURED", message: "Backups are not available on this server." });

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > BACKUP_MAX_BYTES) return errorJson({ status: 413, code: "TOO_LARGE", message: "This backup is too large." });
  if (!hasMagic(bytes)) return errorJson({ status: 400, code: "BAD_REQUEST", message: "This is not a Cachet backup." });

  const id = newCode((n) => new Uint8Array(randomBytes(n)));
  const objectKey = `backups/${id}.bin`;
  const expiresAt = new Date(Date.now() + BACKUP_DAYS * 86_400_000);
  await storage().upload(objectKey, bytes, { contentType: "application/octet-stream" });
  await db().backup.create({ data: { id, objectKey, sizeBytes: bytes.length, expiresAt } });
  return Response.json({ code: id, expiresAt: expiresAt.toISOString() });
}
