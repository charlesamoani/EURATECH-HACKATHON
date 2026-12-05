import { errorJson, guard } from "@/lib/guard";
import { normaliseCode } from "@/lib/backupFormat";
import { db, dbConfigured } from "@/lib/server/db";
import { storage, storageConfigured } from "@/lib/server/storage";

type Ctx = { params: Promise<{ code: string }> };

const notFound = () => errorJson({ status: 404, code: "NOT_FOUND", message: "No backup with this code, or it has expired." });

async function find(raw: string) {
  const id = normaliseCode(raw);
  if (!id) return null;
  const row = await db().backup.findUnique({ where: { id } });
  if (!row) return null;
  if (row.expiresAt < new Date()) {
    await remove(row.id, row.objectKey);
    return null;
  }
  return row;
}

async function remove(id: string, objectKey: string) {
  await storage().delete(objectKey).catch(() => undefined);
  await db().backup.delete({ where: { id } }).catch(() => undefined);
}

/** Return the ciphertext. Decryption happens in the browser. */
export async function GET(req: Request, { params }: Ctx) {
  const g = await guard(req);
  if (g) return errorJson(g);
  if (!dbConfigured() || !storageConfigured()) return errorJson({ status: 503, code: "NOT_CONFIGURED", message: "Backups are not available on this server." });
  const row = await find((await params).code);
  if (!row) return notFound();
  const file = await storage().download(row.objectKey);
  const bytes = new Uint8Array(await file.arrayBuffer());
  return new Response(bytes, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } });
}

/** Erase a backup now instead of waiting for it to expire. */
export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guard(req);
  if (g) return errorJson(g);
  if (!dbConfigured() || !storageConfigured()) return errorJson({ status: 503, code: "NOT_CONFIGURED", message: "Backups are not available on this server." });
  const row = await find((await params).code);
  if (!row) return notFound();
  await remove(row.id, row.objectKey);
  return Response.json({ deleted: true });
}
