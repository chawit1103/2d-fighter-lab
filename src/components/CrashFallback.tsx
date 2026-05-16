"use client";

interface CrashFallbackProps {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function CrashFallback({
  title = "The game hit a runtime error.",
  message = "Your uploaded roster is stored locally. Try reloading the screen, then clear browser storage only if the issue repeats.",
  actionLabel = "Try again",
  onAction,
}: CrashFallbackProps) {
  return (
    <main className="appShell">
      <section className="fallbackPanel" role="alert">
        <p className="kicker">Production-safe fallback</p>
        <h1>{title}</h1>
        <p>{message}</p>
        {onAction ? (
          <button type="button" className="primaryButton" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null}
      </section>
    </main>
  );
}
