// Art authoring units only. No saved world/contact/steering parameter is defined here.
const geometry = Object.freeze({ frame: Object.freeze({ width: 96, height: 64 }), center: Object.freeze({ x: 42, y: 32.9375 }), neck: Object.freeze({ x: 18.125, y: 32.9375 }), forward: Object.freeze({ x: 1, y: 0 }), outerWidth: 18.75, skinWidth: 17.25, opaqueUnderlap: 4 });
export const artMapping = Object.freeze({ ...geometry, expressions: Object.freeze({ focused: geometry, relaxed: geometry }) });
export function mapArtPoint(point, { x, y, angle = 0, scale = 1 }) {
  const dx = (point.x - artMapping.center.x) * scale, dy = (point.y - artMapping.center.y) * scale;
  return { x: x + dx * Math.cos(angle) - dy * Math.sin(angle), y: y + dx * Math.sin(angle) + dy * Math.cos(angle) };
}
export function headingFromTrail(head, next = head) {
  return Math.atan2(head.y - next.y, head.x - next.x);
}
export function sampleCurve([a, b, c, d], steps = 32) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, s = 1 - t;
    return { x: s ** 3 * a.x + 3 * s ** 2 * t * b.x + 3 * s * t ** 2 * c.x + t ** 3 * d.x, y: s ** 3 * a.y + 3 * s ** 2 * t * b.y + 3 * s * t ** 2 * c.y + t ** 3 * d.y };
  });
}
export function ribbonPath(points, low, high) {
  if (!points.length) return '';
  const side = offset => points.map((point, i) => {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const dx = after.x - before.x, dy = after.y - before.y, length = Math.hypot(dx, dy) || 1;
    return `${(point.x - dy / length * offset).toFixed(3)} ${(point.y + dx / length * offset).toFixed(3)}`;
  });
  return `M${side(low).join('L')}L${side(high).reverse().join('L')}Z`;
}
export function boostPresentation(state) {
  const effect = state.protected ? 'protected' : !state.held ? 'normal' : state.enabled && state.paid ? 'boost' : 'unavailable';
  return { effect, held: state.held };
}

// Shared authored cylindrical material, in cross-section order.
export const bodyMaterial = Object.freeze(['#a6dfff','#06d7ff','#00c8ff','#008dfb','#0752f8','#1535df','#4120eb','#8424ef','#df37fc']);
