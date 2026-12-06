"use client";

/** Replaces the root layout when it fails. Plain HTML, both languages, no app styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f6f5f1", color: "#0b1045" }}>
        <title>Cachet</title>
        <main style={{ maxWidth: 440, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 28 }}>Something did not load</h1>
          <p lang="fr" style={{ color: "#2a2d45" }}>Un élément ne s&apos;est pas chargé.</p>
          <p style={{ color: "#2a2d45" }}>Your plan is still saved on this device.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: 16, minHeight: 44, padding: "0 20px", border: 0, borderRadius: 12, background: "#2236d1", color: "#fff", fontWeight: 700, fontSize: 16, cursor: "pointer" }}
          >
            Try again · Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
