"use client";
import { ErrorView } from "@/components/ErrorView";

export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorView retry={retry} />;
}
