// Presentation state only. No simulation, player input, score or transport.
export function previewMode(state) {
  if (state.failed) return 'error';
  if (!state.ready) return 'loading';
  if (state.reduced || state.staticChoice) return 'static';
  if (state.paused) return 'paused';
  if (!state.visible || !state.pageVisible || !state.attached) return 'suspended';
  return 'running';
}
export function previewFrame(elapsed) {
  const angle = (elapsed % 12000) / 12000 * Math.PI * 2;
  return [[Math.sin(angle) * 45, (Math.cos(angle) - 1) * 15], [-Math.sin(angle) * 32, Math.sin(angle) * 22]];
}
