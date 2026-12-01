/**
 * Admin route guard decisions (NFR-11). Run: npm test (frontend)
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adminRouteDecision, isAdmin } from './roles.js'

test('only admins may open admin pages', () => {
  assert.equal(adminRouteDecision({ status: 'loading', user: null }), 'wait')
  assert.equal(adminRouteDecision({ status: 'ready', user: null }), 'signin')
  assert.equal(adminRouteDecision({ status: 'ready', user: { role: 'user' } }), 'dashboard')
  assert.equal(adminRouteDecision({ status: 'ready', user: {} }), 'dashboard') // no role = ordinary user
  assert.equal(adminRouteDecision({ status: 'ready', user: { role: 'admin' } }), null)
})

test('isAdmin', () => {
  assert.equal(isAdmin({ role: 'admin' }), true)
  assert.equal(isAdmin({ role: 'user' }), false)
  assert.equal(isAdmin(null), false)
})
