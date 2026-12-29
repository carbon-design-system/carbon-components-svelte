export const before = `package com.example.payments.retry;

import java.time.Duration;
import java.util.Set;

/** When a payment is sent again. */
final class RetryPolicy {
  private static final Duration BACKOFF = Duration.ofMillis(200);
  private static final Set<String> FINAL = Set.of("AC04", "AM04");

  private final int maxAttempts;

  RetryPolicy(int maxAttempts) {
    this.maxAttempts = maxAttempts;
  }

  boolean isFinal(String reason) {
    return FINAL.contains(reason);
  }

  boolean mayRetry(int attempt) {
    return attempt < maxAttempts;
  }

  Duration next(int attempt) {
    // Waits longer after each attempt.
    return BACKOFF.multipliedBy(attempt);
  }

  int attemptsLeft(int attempt) {
    return maxAttempts - attempt;
  }

  String describe() {
    return "at most " + maxAttempts;
  }
}
`;

export const after = before
  .replace(
    "import java.util.Set;",
    "import java.util.Map;\nimport java.util.Set;",
  )
  .replace(
    "return BACKOFF.multipliedBy(attempt);",
    `if (attempt > MAX_BACKOFF_ATTEMPTS) return Duration.ofSeconds(30).plus(BACKOFF.multipliedBy(jitter()));
    return BACKOFF.multipliedBy(1L << attempt);`,
  )
  .replace("    // Waits longer after each attempt.\n", "");
