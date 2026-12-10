// Fixed unlock timestamp: January 5, 2027, 12:00:00 AM Asia/Kolkata (UTC+05:30)
export const FIXED_UNLOCK_TIMESTAMP_MS = Date.parse('2027-01-05T00:00:00+05:30');

export interface ServerTimeAnchor {
  serverNowMs: number;
  perfAtSync: number;
  unlockAtMs: number;
  unlocked: boolean;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalRemainingMs: number;
}

/**
 * Fetches authoritative server time from /api/unlock-status (or falls back to
 * the HTTP Date response header from the hosting server if needed).
 * Never uses the visitor's local Date.now() clock.
 */
export async function syncServerTime(): Promise<ServerTimeAnchor> {
  const perfBefore = performance.now();

  try {
    const res = await fetch(`/api/unlock-status?_t=${Math.round(perfBefore)}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
      },
    });

    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          serverNowMs?: number;
          unlockAtMs?: number;
          unlocked?: boolean;
        };
        if (typeof data.serverNowMs === 'number' && Number.isFinite(data.serverNowMs)) {
          const perfAfter = performance.now();
          const rttHalf = Math.max(0, (perfAfter - perfBefore) / 2);
          const unlockAtMs = FIXED_UNLOCK_TIMESTAMP_MS;
          const serverNowMs = data.serverNowMs + rttHalf;
          return {
            serverNowMs,
            perfAtSync: perfAfter,
            unlockAtMs,
            unlocked: serverNowMs >= unlockAtMs,
          };
        }
      }
    }
  } catch {
    // Fall through to HTTP Date header check on same origin
  }

  // Fallback: inspect hosting server HTTP Date header (still server time, never device clock)
  const headRes = await fetch(`${window.location.origin}/?_t=${Math.round(performance.now())}`, {
    method: 'HEAD',
    cache: 'no-store',
  });
  const dateHeader = headRes.headers.get('date');
  const parsedDateMs = dateHeader ? Date.parse(dateHeader) : NaN;
  if (!Number.isFinite(parsedDateMs)) {
    throw new Error('Server time unavailable');
  }
  const perfAfter = performance.now();
  return {
    serverNowMs: parsedDateMs,
    perfAtSync: perfAfter,
    unlockAtMs: FIXED_UNLOCK_TIMESTAMP_MS,
    unlocked: parsedDateMs >= FIXED_UNLOCK_TIMESTAMP_MS,
  };
}

/**
 * Computes current estimated server timestamp using monotonic performance.now()
 * elapsed since the last server sync — immune to visitor changing OS/browser clock.
 */
export function getEstimatedServerNowMs(anchor: ServerTimeAnchor): number {
  const elapsedSinceSync = Math.max(0, performance.now() - anchor.perfAtSync);
  return anchor.serverNowMs + elapsedSinceSync;
}

export function splitRemainingTime(remainingMs: number): CountdownParts {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    totalRemainingMs: Math.max(0, remainingMs),
  };
}
