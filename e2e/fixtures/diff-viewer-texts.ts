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

export const poolBefore = `package com.example.payments.settlement;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import io.micrometer.core.instrument.MeterRegistry;
import java.time.Duration;
import org.springframework.context.annotation.Bean;

/** Connections to the ledger. */
final class LedgerPool {
  /** SEPA Instant allows 10 s from end to end. Waiting may take half of it. */
  static final Duration CHECKOUT_LIMIT = Duration.ofMillis(5_000);

  static final Duration MAX_LIFETIME = Duration.ofMinutes(30);

  private final Settings settings;
  private final MeterRegistry meters;

  LedgerPool(Settings settings, MeterRegistry meters) {
    this.settings = settings;
    this.meters = meters;
  }

  @Bean
  HikariDataSource ledger() {
    var config = new HikariConfig();
    config.setJdbcUrl(settings.url());
    config.setMaximumPoolSize(settings.size());
    config.setConnectionTimeout(CHECKOUT_LIMIT.toMillis());
    config.setMaxLifetime(MAX_LIFETIME.toMillis());
    config.setMetricRegistry(meters);
    return new HikariDataSource(config);
  }
}
`;

export const poolAfter = poolBefore
  .replace(
    "  static final Duration MAX_LIFETIME = Duration.ofMinutes(30);",
    `  /** The slowest reservation of the last 30 days took 1.9 s. */
  static final Duration SOCKET_LIMIT = Duration.ofSeconds(3);

  static final Duration MAX_LIFETIME = Duration.ofMinutes(10);`,
  )
  .replace(
    "    config.setMetricRegistry(meters);\n",
    "    config.setKeepaliveTime(Duration.ofSeconds(30).toMillis());\n    config.setMetricRegistry(meters);\n",
  );
