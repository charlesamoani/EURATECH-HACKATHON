"use client";
import { ErrorView } from "@/components/ErrorView";

export default function RootError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="min-h-dvh bg-papier px-5">
      <ErrorView retry={retry} />
    </main>
  );
}
