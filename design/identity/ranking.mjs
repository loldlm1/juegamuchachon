import { createRankingController } from './ranking-controller.mjs';
import { createFixtureReader } from './ranking-fixtures.mjs';
const byId = id => document.getElementById(id);
const scenario = byId('ranking-scenario'), outcome = byId('data-state'), own = byId('ranking-own-choice'), long = byId('long-content');
const reader = createFixtureReader({ scenario: () => scenario.value, outcome: () => outcome.value });
const report = () => { byId('read-count').textContent = `${reader.count} lecturas locales · ${reader.pending} retenidas · sin consultas al servidor`; };
const controller = createRankingController({ root: byId('ranking-component'), reader, ownId: own.value || null, longNames: () => long.checked, period: new URLSearchParams(location.search).get('period') || 'weekly', onRender: report });
long.addEventListener('change', controller.render);
byId('apply-ranking-scenario').addEventListener('click', () => controller.reset(own.value || null));
byId('release-ranking-read').addEventListener('click', () => { reader.release(); controller.render(); });
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('main').focus(); });
// Explicit synthetic reviewer seam; never an authentication/API seam.
window.rankingReview = Object.freeze({ release: (index = 0) => { reader.release(index); controller.render(); }, get reads() { return reader.count; }, get pending() { return reader.pending; } });
