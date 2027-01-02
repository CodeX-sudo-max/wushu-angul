function pruneWindow(timestamps, now, windowMs) {
  return timestamps.filter((ts) => now - ts < windowMs);
}

export function normalizeClientIp(rawIp) {
  const ip = String(rawIp || '').trim();
  if (!ip) return 'unknown';
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

export function getClientIp(req) {
  return normalizeClientIp(req?.ip || req?.socket?.remoteAddress || 'unknown');
}

export function createKeyedLimiter({ windowMs = 15 * 60 * 1000, max = 10 } = {}) {
  const records = new Map();

  function sweepExpired(now) {
    if (records.size < 1000) return;
    for (const [key, list] of records.entries()) {
      const active = pruneWindow(list, now, windowMs);
      if (active.length === 0) records.delete(key);
      else records.set(key, active);
    }
  }

  function getActive(key, now = Date.now()) {
    const normalizedKey = String(key || '').trim();
    if (!normalizedKey) return [];
    const active = pruneWindow(records.get(normalizedKey) || [], now, windowMs);
    if (active.length === 0) {
      records.delete(normalizedKey);
    } else {
      records.set(normalizedKey, active);
    }
    return active;
  }

  return {
    isBlocked(key) {
      return getActive(key).length >= max;
    },
    getCount(key) {
      return getActive(key).length;
    },
    recordFailure(key) {
      const normalizedKey = String(key || '').trim();
      if (!normalizedKey) return 0;
      const now = Date.now();
      sweepExpired(now);
      const active = getActive(normalizedKey, now);
      active.push(now);
      records.set(normalizedKey, active);
      return active.length;
    },
    reset(key) {
      const normalizedKey = String(key || '').trim();
      if (normalizedKey) records.delete(normalizedKey);
    },
  };
}

export function createRateLimiter({
  windowMs = 60_000,
  max = 20,
  message = 'Too many requests. Please try again shortly.',
} = {}) {
  const limiter = createKeyedLimiter({ windowMs, max });

  return (req, res, next) => {
    const key = getClientIp(req);
    if (limiter.isBlocked(key)) {
      return res.status(429).json({ error: message });
    }
    limiter.recordFailure(key);
    return next();
  };
}
