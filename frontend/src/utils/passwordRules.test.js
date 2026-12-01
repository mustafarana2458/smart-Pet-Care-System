/**
 * Password policy (FR-1.6) in the browser must match the server's rules.
 * Run: npm test (frontend)
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passwordProblems, PASSWORD_RULES } from './passwordRules.js'

test('accepts strong passwords, including the demo and admin passwords', () => {
  for (const p of ['Demo@1234', 'Admin@1234', 'Abcdefg1!', 'My dog Sheru #1']) assert.deepEqual(passwordProblems(p), [], p)
})

test('names every broken rule with a clear message', () => {
  assert.deepEqual(passwordProblems('secret123'), [
    'Password must contain an uppercase letter (A–Z).',
    'Password must contain a special character, e.g. ! @ # $ % ^ & *.',
  ])
  assert.match(passwordProblems('Ab1!')[0], /at least 8/)
  assert.match(passwordProblems('A'.repeat(70) + 'a1!')[0], /at most 72/)
  assert.deepEqual(passwordProblems(' Abcdefg1!'), ['Password must not start or end with a space.'])
  assert.deepEqual(passwordProblems('Abcdefg1 2'), ['Password must contain a special character, e.g. ! @ # $ % ^ & *.'], 'a space is not a special character')
})

test('six rules, as listed in SRS FR-1.6', () => {
  assert.deepEqual(PASSWORD_RULES.map((r) => r.id), ['length', 'upper', 'lower', 'digit', 'special', 'spaces'])
})
