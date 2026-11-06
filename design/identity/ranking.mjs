import { scopeFor, createRankingStore } from './ranking-model.mjs';
import { createFixtureReader } from './ranking-fixtures.mjs';
import { renderRanking } from './ranking-view.mjs';
const byId = id => document.getElementById(id);
const root = byId('ranking-component');
const scenario = byId('ranking-scenario'), outcome = byId('data-state'), own = byId('ranking-own-choice'), long = byId('long-content');
const reader = createFixtureReader({ scenario:()=>scenario.value, outcome:()=>outcome.value });
let store, unsubscribe, appliedOwnId;
const readScope = period => scopeFor(period,reader.cutoff());
function render() {
  renderRanking(root,store.state,{ownId:appliedOwnId,longNames:long.checked});
  for (const period of ['daily','weekly','history']) byId(`period-${period}`).setAttribute('aria-pressed',String(period === store.state.scope.period));
  for (const id of ['ranking-refresh','ranking-retry']) byId(id).disabled = store.state.status === 'loading';
  byId('read-count').textContent=`${reader.count} lecturas locales · ${reader.pending} retenidas · sin consultas al servidor`;
}
function start(period) {
  unsubscribe?.();
  appliedOwnId=own.value || null;
  store=createRankingStore({read:reader.read,scope:readScope(period),ownId:appliedOwnId});
  unsubscribe=store.subscribe(render);render();store.load();render();
}
for (const period of ['daily','weekly','history']) byId(`period-${period}`).addEventListener('click',()=>{store.select(readScope(period));render();});
for (const id of ['ranking-refresh','ranking-retry']) byId(id).addEventListener('click',()=>{store.refresh(readScope(store.state.scope.period));render();});
long.addEventListener('change',render);
byId('apply-ranking-scenario').addEventListener('click',()=>start(store.state.scope.period));
byId('release-ranking-read').addEventListener('click',()=>{reader.release();render();});
document.querySelector('.skip-link').addEventListener('click',event=>{event.preventDefault();byId('main').focus();});
// Explicit synthetic reviewer seam for controlled response ordering; never an authentication/API seam.
window.rankingReview = Object.freeze({ release:(index=0)=>{reader.release(index);render();}, get reads(){return reader.count;}, get pending(){return reader.pending;} });
start(new URLSearchParams(location.search).get('period') || 'weekly');
