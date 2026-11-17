/**
 * Integrity checks for the seeded content (no database needed).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breedProfiles } from '../src/seed/data/breeds/index.js';
import { healthGuides } from '../src/seed/data/healthGuides.js';
import { vetClinics } from '../src/seed/data/vetClinics.js';

test('every AI breed label maps to exactly one breed profile (checked when the data loads)', () => {
  assert.ok(breedProfiles.length >= 130);
  const tiers = new Set(breedProfiles.map((b) => b.tier));
  assert.deepEqual([...tiers].sort(), ['basic', 'full', 'short']);
});

test('breed issues only link to existing health guide topics', () => {
  const slugs = new Set(healthGuides.map((g) => g.slug));
  for (const b of breedProfiles) {
    for (const i of b.healthIssues) {
      if (i.healthGuideSlug) assert.ok(slugs.has(i.healthGuideSlug), `${b.slug} → ${i.healthGuideSlug}`);
    }
  }
});

test('full and short profiles have sources and sensible ranges', () => {
  for (const b of breedProfiles.filter((x) => x.tier !== 'basic')) {
    assert.ok(b.sources.length > 0, `${b.slug} has no sources`);
    for (const sex of ['male', 'female']) {
      const r = b.weightKg?.[sex];
      if (r) assert.ok(r.min > 0 && r.min <= r.max && r.max < 100, `${b.slug} ${sex} weight ${r.min}-${r.max}`);
    }
    const l = b.lifeExpectancyYears;
    if (l) assert.ok(l.min >= 5 && l.min <= l.max && l.max <= 25, `${b.slug} life ${l.min}-${l.max}`);
  }
});

test('health topics and clinics have sources and unique slugs', () => {
  for (const list of [healthGuides, vetClinics]) {
    const slugs = list.map((x) => x.slug);
    assert.equal(new Set(slugs).size, slugs.length);
  }
  for (const g of healthGuides) assert.ok(g.sources.length > 0, `${g.slug} has no sources`);
  for (const c of vetClinics) assert.ok(c.source?.url, `${c.slug} has no source`);
});
