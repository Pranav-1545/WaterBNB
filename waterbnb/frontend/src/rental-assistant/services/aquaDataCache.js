const cache = new Map();
const inFlight = new Map();

export async function getCachedData(key, loader, ttlMs) {
    const now = Date.now();
    const cached = cache.get(key);

    if (cached && cached.expiresAt > now) {
        return cached.value;
    }

    if (inFlight.has(key)) {
        return inFlight.get(key);
    }

    const request = (async () => {
        try {
            const value = await loader();

            cache.set(key, {
                value,
                expiresAt: Date.now() + ttlMs,
            });

            return value;
        } finally {
            inFlight.delete(key);
        }
    })();

    inFlight.set(key, request);
    return request;
}

export function invalidateAquaCache(key) {
    if (key) {
        cache.delete(key);
        return;
    }

    cache.clear();
}

export function getAquaCacheStats() {
    return {
        cachedEntries: cache.size,
        pendingRequests: inFlight.size,
    };
}
