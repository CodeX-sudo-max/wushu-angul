export function createRateLimiter({ windowMs = 60_000, max = 20, message = 'Too many requests. Please try again shortly.' } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key) || [];
    const recent = record.filter((ts) => now - ts < windowMs);

    if (recent.length >= max) {
      return res.status(429).json({ error: message });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
}
