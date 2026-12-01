/**
 * "Server is still starting" handling for sign-in, sign-up and the session check.
 *
 * Why: START.bat (and `npm run dev`) start the website and the API together. The website is
 * usually ready first, and until the API is listening the dev proxy answers 502 (or the
 * request fails with a network error). Before this fix the first sign-in after a restart
 * failed with "The server had a problem", and a signed-in user was shown the sign-in page.
 *
 * These statuses mean the request never reached our API (or it could not answer at all),
 * so repeating it is safe. Real answers (401 wrong password, 400, 409, 429...) are never retried.
 */
export const STARTUP_STATUSES = new Set([0, 502, 503, 504]) // 0 = network error (no response)

export function isServerStarting(err) {
  return !!err && STARTUP_STATUSES.has(err.status)
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Call `fn` and repeat it while the server is still starting.
 * @param {() => Promise<any>} fn
 * @param {object} [o]
 * @param {number} [o.maxWaitMs=15000]   give up after about this long and rethrow the last error
 * @param {number[]} [o.delays]          wait between attempts (the last value repeats)
 * @param {(attempt: number) => void} [o.onRetry] called before each repeat (e.g. show "Connecting…")
 * @param {(ms: number) => Promise<void>} [o.sleep] injectable for tests
 * @param {() => number} [o.now]         injectable for tests
 */
export async function withStartupRetry(fn, { maxWaitMs = 15000, delays = [500, 1000, 1500, 2000], onRetry, sleep = defaultSleep, now = Date.now } = {}) {
  const start = now()
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn()
    } catch (err) {
      const delay = delays[Math.min(attempt - 1, delays.length - 1)]
      if (!isServerStarting(err) || now() - start + delay > maxWaitMs) throw err
      onRetry?.(attempt)
      await sleep(delay)
    }
  }
}
