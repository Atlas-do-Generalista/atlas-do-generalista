/**
 * Temporary, non-clinical fixture for validating the nightly Aider/Groq
 * discovery pipeline. This file is not imported by the application.
 *
 * Expected review target: input validation and edge-case handling.
 */
export function formatElapsedSeconds(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
