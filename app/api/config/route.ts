/** Public, non-secret runtime flags for the UI. */
export async function GET() {
  return Response.json({
    tier: process.env.AI_TIER === "paid" ? "paid" : "free",
    demo: process.env.DEMO_MODE !== "false",
    backups: !!process.env.DATABASE_URL && !!process.env.AWS_ENDPOINT_URL_S3,
    aiConfigured: !!process.env.GEMINI_API_KEY && !!process.env.AI_MODEL,
  });
}
