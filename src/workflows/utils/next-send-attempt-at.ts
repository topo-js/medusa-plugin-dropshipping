const FIRST_RETRY_MS = 5 * 60 * 1000;

// When to try a failed send again: 5, 10, 20... minutes after the `attempts`th
// try, or null once `maxAttempts` were spent (it then waits for the admin).
export const nextSendAttemptAt = (
  attempts: number,
  maxAttempts: number,
  now = new Date(),
): Date | null =>
  attempts >= maxAttempts
    ? null
    : new Date(now.getTime() + FIRST_RETRY_MS * 2 ** Math.max(attempts - 1, 0));
