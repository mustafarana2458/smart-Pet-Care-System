/**
 * Tests for the "server is still starting" retry used by sign-in, sign-up and the session check.
 * Regression for: "sign-in does not work on the first try" (first attempt after a restart got
 * 502 from the dev proxy because the API was not listening yet).
 * Run: npm test (frontend)
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withStartupRetry, isServerStarting } from './retry.js'

class ApiError extends Error { constructor(status, message) { super(message); this.status = status } }

/** Fake clock: sleep() advances time instantly. */
function clock() {
  let t = 0
  return { now: () => t, sleep: async (ms) => { t += ms } }
}

test('first sign-in after a restart: 502 while the API starts, then success, in one click', async () => {
  const answers = [new ApiError(502, 'proxy'), new ApiError(0, 'network'), { user: { id: 'u1' } }]
  let calls = 0
  const retries = []
  const result = await withStartupRetry(async () => {
    const a = answers[calls++]
    if (a instanceof Error) throw a
    return a
  }, { ...clock(), onRetry: (n) => retries.push(n) })
  assert.deepEqual(result, { user: { id: 'u1' } })
  assert.equal(calls, 3)
  assert.deepEqual(retries, [1, 2])
})

test('real answers are not retried: wrong password, validation, too many attempts', async () => {
  for (const status of [400, 401, 409, 429, 500]) {
    let calls = 0
    await assert.rejects(withStartupRetry(async () => { calls++; throw new ApiError(status, 'no') }, clock()),
      (e) => e.status === status)
    assert.equal(calls, 1, `status ${status} must not be retried`)
  }
})

test('gives up after maxWaitMs and reports the last error', async () => {
  let calls = 0
  const c = clock()
  await assert.rejects(
    withStartupRetry(async () => { calls++; throw new ApiError(502, 'down') }, { ...c, maxWaitMs: 5000, delays: [1000] }),
    (e) => e.status === 502)
  assert.equal(calls, 6) // attempts at 0, 1, 2, 3, 4 and 5 s (the next would pass 5 s)
  assert.ok(c.now() <= 5000)
})

test('isServerStarting recognises proxy, gateway and network errors only', () => {
  assert.equal(isServerStarting(new ApiError(0)), true)
  assert.equal(isServerStarting(new ApiError(502)), true)
  assert.equal(isServerStarting(new ApiError(503)), true)
  assert.equal(isServerStarting(new ApiError(504)), true)
  assert.equal(isServerStarting(new ApiError(401)), false)
  assert.equal(isServerStarting(null), false)
})
