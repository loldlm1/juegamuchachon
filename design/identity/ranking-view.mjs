import { formatAmount } from './ranking-model.mjs';
const date = value => new Intl.DateTimeFormat('es-VE', { timeZone:'America/Caracas',day:'2-digit',month:'2-digit',year:'numeric' }).format(new Date(value));
export const localTime = value => new Intl.DateTimeFormat('es-VE', { timeZone:'America/Caracas', day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false }).format(new Date(value));
export function describeRange(scope) {
  const start = date(scope.startsAt), last = date(new Date(Date.parse(scope.endsAt) - 1));
  return scope.period === 'history' ? `Todo el historial disponible: ${start} hasta el corte ${localTime(scope.cutoff)}` : `${start} al ${last} · ${scope.period === 'weekly' ? 'Semana desde el lunes' : 'Día de Caracas'}`;
}
const meaning = net => net > 0n ? 'Beneficio neto positivo' : net < 0n ? 'Pérdida neta acumulada' : 'Sin beneficio ni pérdida';
const longNames = ['ArepitaConQuesoYGuasacacaDelÁvila','CachapaConQuesoDeManoYMásQueso','GuayoyoEnLaPlazaDelPueblo','MangoBajitoDesdeElOriente'];
// Bounded reusable presentation seam: root owns these data attributes, state is one coherent bundle.
export function renderRanking(root, state, { ownId, longNames: long = false } = {}) {
  const find = name => root.querySelector(`[data-ranking="${name}"]`);
  const set = (name,value) => { find(name).textContent = value; };
  const { snapshot, status, scope } = state;
  set('range',describeRange(scope));
  set('last',state.lastSuccess ? `Última lectura completa: ${localTime(state.lastSuccess)} · Caracas` : 'Todavía no hay una lectura completa para esta selección.');
  const stale = status === 'stale' || status === 'loading' && snapshot;
  const feedback = status === 'loading' ? snapshot ? 'Consultando… Conservamos la lectura anterior de esta misma selección.' : 'Consultando esta selección…' : status === 'stale' ? 'No recibimos una lectura completa. Conservamos datos anteriores de esta misma selección; no están actualizados.' : status === 'unavailable' ? 'Resumen no disponible: la lectura falló, está incompleta o no corresponde a esta selección. No significa cero participantes.' : 'Lectura completa. Lista, participación y tu resultado comparten el mismo corte.';
  set('feedback',feedback);
  root.dataset.status = status;
  root.setAttribute('aria-busy',String(status === 'loading'));
  find('content').hidden = !snapshot;
  find('unavailable').hidden = Boolean(snapshot) || status === 'loading';
  find('summary').hidden = !snapshot;
  set('summary',snapshot ? `${snapshot.counts.positive} de ${snapshot.counts.total}` : 'Resumen no disponible');
  set('cutoff',snapshot ? `Datos hasta ${localTime(snapshot.scope.cutoff)} · Caracas${stale ? ' · Lectura anterior' : ''}` : 'Sin corte completo confirmado');
  find('rows').replaceChildren();
  if (!snapshot) return;
  const displayName = row => long ? longNames[[...String(row.accountId)].reduce((sum, character) => sum + character.codePointAt(0), 0) % longNames.length] : row.name;
  snapshot.top.forEach(entry => {
    const row = document.createElement('tr'); row.dataset.own = String(entry.accountId === ownId);
    const tied = entry.tied;
    const position = document.createElement('th');position.scope='row';position.textContent=`${entry.position}${tied ? ' · ' : ''}`;
    if (tied) { const label=document.createElement('span');label.className='ranking-tie';label.textContent='empate';position.append(label); }
    const player=document.createElement('td');player.textContent=displayName(entry);
    if (entry.accountId === ownId) { const label=document.createElement('small');label.textContent='Tú';player.append(label); }
    const net=document.createElement('td');net.dataset.label='Beneficio neto';const amount=document.createElement('span');amount.className='ranking-amount';amount.textContent=formatAmount(entry.netMinor,true);net.append(amount);
    row.append(position,player,net);find('rows').append(row);
  });
  find('table').hidden = snapshot.top.length === 0;
  find('empty').hidden = snapshot.top.length !== 0;
  set('empty',snapshot.counts.total === 0 ? 'Todavía no hay cuentas con partidas liquidadas en esta selección.' : `Hay ${snapshot.counts.total} cuentas con partidas liquidadas y ninguna suma un beneficio neto positivo.`);
  const own = snapshot.own;
  set('own-name',own ? `${displayName(own)} · Tú` : ownId ? 'Tu cuenta de ejemplo' : 'Sin sesión de ejemplo');
  set('own-net',own ? formatAmount(own.netMinor,true) : '—');
  set('own-meaning',own ? meaning(own.netMinor) : ownId ? 'Aún no tienes partidas liquidadas en esta selección.' : 'Entra a tu cuenta para consultar tu resultado personal.');
  set('own-position',own?.position ? `Puesto ${own.position}${snapshot.top.some(row => row.accountId === ownId) ? ' · En la lista' : ' · Fuera de los diez primeros'}` : own ? 'Sin puesto en la lista de beneficio positivo' : 'Sin puesto asignado');
  find('own').dataset.tone = own ? own.netMinor > 0n ? 'positive' : own.netMinor < 0n ? 'loss' : 'neutral' : 'neutral';
}
