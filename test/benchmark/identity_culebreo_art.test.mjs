import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artMapping, mapArtPoint, headingFromTrail, sampleCurve, ribbonPath, boostPresentation } from '../../design/identity/culebreo-art-model.mjs';

test('art center maps to the unchanged logical head in every heading, scale and expression', () => {
  for (const angle of [0, Math.PI / 4, Math.PI / 2, -Math.PI, -Math.PI / 2]) {
    for (const scale of [.5, 1, 2]) {
      const pose = { x: 525, y: 325, angle, scale };
      assert.deepEqual(mapArtPoint(artMapping.center, pose), { x: 525, y: 325 });
      const neck = mapArtPoint(artMapping.neck, pose);
      assert.ok(Math.abs(Math.hypot(neck.x - 525, neck.y - 325) - 23.875 * scale) < 1e-8);
    }
  }
  assert.equal(artMapping.expressions.focused, artMapping.expressions.relaxed);
});
test('heading follows the outward tangent and rejects absent or degenerate trails', () => {
  assert.equal(headingFromTrail({ x: 5, y: 5 }, { x: 0, y: 5 }), 0);
  assert.equal(headingFromTrail({ x: 5, y: 5 }, { x: 5, y: 0 }), Math.PI / 2);
  assert.equal(headingFromTrail({ x: 5, y: 5 }, { x: 5, y: 5 }), 0);
  assert.equal(headingFromTrail({ x: 5, y: 5 }), 0);
});
test('sampled tube retains the logical start and curve endpoints, including tight turns', () => {
  const curve = [{ x: 0, y: 0 }, { x: -50, y: 0 }, { x: -5, y: 45 }, { x: -50, y: 50 }];
  const points = sampleCurve(curve);
  assert.deepEqual(points[0], curve[0]); assert.deepEqual(points.at(-1), curve[3]);
  assert.ok(points.length > 20);
  assert.match(ribbonPath(points, -8, 8), /^M/); assert.ok(ribbonPath(points, -8, 8).endsWith('Z'));
  assert.equal(ribbonPath([], -8, 8), '');
  assert.equal(ribbonPath([{ x: 0, y: 0 }, { x: 0, y: 0 }], -8, 8).includes('NaN'), false);
});
test('boost artwork follows paid availability and protection, independently of held input', () => {
  assert.equal(boostPresentation({ held: true, enabled: true, protected: false, paid: false }).effect, 'unavailable');
  assert.equal(boostPresentation({ held: true, enabled: true, protected: false, paid: true }).effect, 'boost');
  assert.equal(boostPresentation({ held: true, enabled: false, protected: false, paid: true }).effect, 'unavailable');
  assert.equal(boostPresentation({ held: true, enabled: true, protected: true, paid: true }).effect, 'protected');
  assert.equal(boostPresentation({ held: false, enabled: true, protected: false, paid: true }).effect, 'normal');
  assert.equal(boostPresentation({ held: false, enabled: true, protected: true, paid: false }).effect, 'protected');
});
