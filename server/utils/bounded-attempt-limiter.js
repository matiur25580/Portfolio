class BoundedAttemptLimiter {
  constructor({ windowMs, maxAttempts, maxTrackedKeys }) {
    if (!Number.isSafeInteger(windowMs) || windowMs < 1) throw new TypeError('windowMs must be a positive integer');
    if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) throw new TypeError('maxAttempts must be a positive integer');
    if (!Number.isSafeInteger(maxTrackedKeys) || maxTrackedKeys < 1) throw new TypeError('maxTrackedKeys must be a positive integer');
    this.windowMs = windowMs;
    this.maxAttempts = maxAttempts;
    this.maxTrackedKeys = maxTrackedKeys;
    this.entries = new Map();
  }

  pruneExpired(now) {
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(key);
    }
  }

  consume(key, now = Date.now()) {
    if (typeof key !== 'string' || !key) throw new TypeError('key must be a non-empty string');
    if (!Number.isFinite(now)) throw new TypeError('now must be a finite timestamp');

    let entry = this.entries.get(key);
    if (entry && entry.resetAt <= now) {
      this.entries.delete(key);
      entry = undefined;
    }

    if (!entry) {
      if (this.entries.size >= this.maxTrackedKeys) {
        this.pruneExpired(now);
        if (this.entries.size >= this.maxTrackedKeys) {
          let earliestResetAt = Infinity;
          for (const tracked of this.entries.values()) earliestResetAt = Math.min(earliestResetAt, tracked.resetAt);
          return Math.max(1, Math.ceil((earliestResetAt - now) / 1000));
        }
      }
      entry = { count: 0, resetAt: now + this.windowMs };
    }

    if (entry.count >= this.maxAttempts) {
      this.entries.set(key, entry);
      return Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    }

    entry.count += 1;
    this.entries.set(key, entry);
    return 0;
  }

  delete(key) {
    return this.entries.delete(key);
  }

  get size() {
    return this.entries.size;
  }
}

module.exports = { BoundedAttemptLimiter };
