/**
 * Unit tests for the Google + our-clinics merge (run: npm test in frontend/).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nameSimilarity, isSameClinic, mergeClinics, withoutDuplicates, matchesQuery } from './clinicMerge.js'

// ~0.0009° latitude ≈ 100 m
const ours = { id: 'o1', name: 'Pet Care Clinic DHA', lat: 31.4800, lng: 74.4000 }

test('name similarity ignores generic words', () => {
  assert.equal(nameSimilarity('Saleem Veterinary Clinic', 'Saleem Pet Clinic'), 1)
  assert.equal(nameSimilarity('Pet Clinic', 'Animal Hospital'), 0, 'only generic words: no evidence')
  assert.equal(nameSimilarity('Zia Vet Clinic (DHA)', 'Pets Choice Clinic'), 0)
})

test('same door counts as the same clinic even with another name', () => {
  assert.ok(isSameClinic({ name: 'Something Else', lat: 31.48015, lng: 74.4 }, ours))
})

test('neighbours in the same market stay separate unless names match', () => {
  const nextDoor = { name: 'Zia Vet Clinic', lat: 31.4809, lng: 74.4 } // ~100 m, different name
  assert.equal(isSameClinic(nextDoor, ours), false)
  const sameName = { name: 'DHA Pet Care Clinic', lat: 31.4809, lng: 74.4 } // ~100 m, similar name
  assert.ok(isSameClinic(sameName, ours))
})

test('a clearly matching name within 1 km is the same clinic; beyond 1 km never', () => {
  const pinOff = { id: 'o2', name: 'Round Lake Animal Hospital', lat: 31.47, lng: 74.40 }
  assert.ok(isSameClinic({ name: 'Round Lake Animal Hospital', lat: 31.4765, lng: 74.40 }, pinOff)) // ~720 m
  assert.equal(isSameClinic({ name: 'Round Lake Animal Hospital', lat: 31.49, lng: 74.40 }, pinOff), false) // ~2.2 km: a branch
})

test('merge drops duplicates and sorts by distance from the origin', () => {
  const google = [
    { id: 'g1', name: 'Pet Care Clinic', lat: 31.48005, lng: 74.40005 }, // duplicate of ours
    { id: 'g2', name: 'Far Clinic', lat: 31.50, lng: 74.40 },
    { id: 'g3', name: 'Near Clinic', lat: 31.4795, lng: 74.401 },
  ]
  assert.deepEqual(withoutDuplicates(google, [ours]).map((c) => c.id), ['g2', 'g3'])
  const merged = mergeClinics([ours], google, { lat: 31.4795, lng: 74.401 })
  assert.deepEqual(merged.map((c) => c.id), ['g3', 'o1', 'g2'])
  assert.ok(merged.every((c) => typeof c.distanceKm === 'number'))
  assert.deepEqual(mergeClinics([ours], google, null).map((c) => c.id), ['o1', 'g2', 'g3'])
})

test('text filter for Google results', () => {
  const g = { name: 'Lahore Pet Hospital', address: 'Main Blvd, Gulberg III, Lahore' }
  assert.ok(matchesQuery(g, 'gulberg'))
  assert.ok(matchesQuery(g, ''))
  assert.equal(matchesQuery(g, 'karachi'), false)
})
