import { scopeFor, createRankingStore } from './ranking-model.mjs';
import { renderRanking } from './ranking-view.mjs';

// One bounded presentation controller shared by the detail and the utility master.
// Reading is injected; neither this controller nor its renderer schedules background work.
export function createRankingController({ root, reader, ownId = null, longNames = () => false, period = 'weekly', onRender = () => {} }) {
  let store, unsubscribe, appliedOwnId;
  const scope = selected => scopeFor(selected, reader.cutoff());
  const periods = [...root.querySelectorAll('[data-ranking-period]')];
  const refreshes = [...root.querySelectorAll('[data-ranking-action="refresh"]')];
  function render() {
    renderRanking(root, store.state, { ownId: appliedOwnId, longNames: longNames() });
    periods.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.rankingPeriod === store.state.scope.period)));
    refreshes.forEach(button => { button.disabled = store.state.status === 'loading'; });
    onRender(store.state);
  }
  function reset(identity = appliedOwnId, selected = store?.state.scope.period ?? period) {
    unsubscribe?.();
    appliedOwnId = identity;
    store = createRankingStore({ read: reader.read, scope: scope(selected), ownId: appliedOwnId });
    unsubscribe = store.subscribe(render);
    store.load();
  }
  const select = event => store.select(scope(event.currentTarget.dataset.rankingPeriod));
  const refresh = () => store.refresh(scope(store.state.scope.period));
  periods.forEach(button => button.addEventListener('click', select));
  refreshes.forEach(button => button.addEventListener('click', refresh));
  reset(ownId, period);
  return { render, reset };
}
