// Keeps the generated error boundary compatible with the local Vite application.
export function reportLovableError(error: unknown, context?: Record<string, unknown>) {
  console.error("CogNote UI error", { error, ...context });
}
