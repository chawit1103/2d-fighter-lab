"use client";

import { useEffect } from "react";
import { CrashFallback } from "@/components/CrashFallback";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Runtime error boundary caught an error", error);
  }, [error]);

  return <CrashFallback onAction={reset} />;
}
