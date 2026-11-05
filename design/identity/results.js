// #69: source-controlled synthetic data only. No wallet, settlement or authorization API.
const byId = id => document.getElementById(id);
const ranking = document.body.dataset.view === 'ranking';
const query = new URLSearchParams(location.search);
const dataChoice = byId('data-state');
const resultChoice = byId('result-state');
const longChoice = byId('long-content');
const states = ['settled', 'partial', 'tied', 'zero', 'pending', 'review', 'refund'];
let period = query.get('period') === 'weekly' ? 'weekly' : 'daily';
if (resultChoice) resultChoice.value = states.includes(query.get('state')) ? query.get('state') : 'settled';

function amount(minor, signed = false) {
  const absolute = minor < 0n ? -minor : minor;
  const whole = (absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const fraction = (absolute % 100n).toString().padStart(2, '0');
  return `${minor < 0n ? '−' : signed && minor > 0n ? '+' : ''}${whole},${fraction}`;
}
function text(id, value) { byId(id).textContent = value; }
function name(index) {
  return longChoice.checked
    ? ['ArepitaConQuesoYGuasacacaDelÁvila', 'CachapaConQuesoDeManoYMásQueso', 'GuayoyoEnLaPlazaDelPueblo', 'MangoBajitoDesdeElOriente'][index % 4]
    : ['Arepita', 'Cachapa', 'Guayoyo', 'MangoBajito'][index % 4];
}
function netMeaning(net) { return net > 0n ? 'Beneficio neto positivo' : net < 0n ? 'Pérdida neta' : 'Sin beneficio ni pérdida'; }
function cell(row, tag, value) { const node = document.createElement(tag); node.textContent = value; row.append(node); return node; }
function annotate(node, value, className = '') { const small = document.createElement('small'); small.textContent = value; small.className = className; node.append(small); }

function renderReceipt() {
  const state = resultChoice.value, zero = state === 'zero', refunded = state === 'refund';
  const pending = state === 'pending' || state === 'review';
  const entry = longChoice.checked ? 750000000000n : 10000n;
  // Exact source schedule at each allowed saved entrada, not a scaled approximation.
  let prizes = zero ? [entry, entry] : longChoice.checked ? [915000000000n, 734567901200n, 562932098800n, 337500000000n] : [12200n, 9800n, 7500n, 4500n];
  if (state === 'tied') { const share = (prizes[1] + prizes[2]) / 2n; prizes = [prizes[0], share, share, prizes[3]]; }
  const own = state === 'partial' || state === 'tied' ? 1 : 0;
  const net = prizes[own] - entry;
  text('own-name', name(own)); text('entry', amount(entry));
  text('prize', pending ? 'Por confirmar' : refunded ? 'No aplica' : amount(prizes[own]));
  text('net', pending ? 'Por confirmar' : refunded ? '0,00' : amount(net, true));
  text('refund', amount(entry)); byId('refund-line').hidden = !refunded;
  const status = pending ? state === 'review' ? 'ⓘ Resultado en revisión' : '◷ Liquidación pendiente' : refunded ? '↩ Entrada devuelta completa' : net > 0n ? '↑ Beneficio neto positivo' : net < 0n ? '↓ Recuperación parcial de la entrada' : '= Sin beneficio ni pérdida';
  text('result-status', status);
  byId('result-summary').dataset.tone = pending ? 'pending' : refunded || net === 0n ? 'neutral' : net > 0n ? 'positive' : 'loss';
  text('result-explanation', pending
    ? state === 'review' ? 'No hay una liquidación confirmada. La resolución necesita revisión; no se presenta ningún premio ni devolución como acreditados.' : 'En este momento de ejemplo ya hay un resultado final guardado. La liquidación sigue pendiente: todavía no hay un premio acreditado ni un beneficio neto confirmado. El cierre del reloj o consultar esta vista no confirma por sí mismo ese guardado.'
    : refunded ? 'La interrupción de la plataforma dejó esta partida sin un resultado final válido guardado. Se anuló y la entrada del ejemplo se devolvió completa, sin comisión. No hay premio y la partida parcial no se reanuda.'
      : net > 0n ? `El premio supera tu entrada en ${amount(net)} chapitas. La entrada ya estaba comprometida: no se descuenta otra vez al consultar.`
        : net < 0n ? `Recibiste un premio, pero es menor que tu entrada. Recuperaste parte de lo aportado; la diferencia es una pérdida de ${amount(-net)} chapitas, no una devolución por anulación.`
          : 'El premio iguala tu entrada. Recuperaste lo aportado mediante el premio: no hay beneficio ni pérdida, y no es una devolución por anulación.');
  text('net-meaning', pending ? 'Todavía no está confirmado' : refunded ? 'Sin ganancia por la devolución' : `${netMeaning(net)} · premio menos entrada`);
  byId('consult-result').hidden = !pending; byId('query-feedback').hidden = true;
  const count = zero ? 2n : 4n, pot = entry * count, fee = zero || refunded ? 0n : pot * 1500n / 10000n;
  text('conditions-copy', `Condiciones de esta muestra: ${count} participantes, entrada de ${amount(entry)} y comisión de ${zero ? '0' : '15'}%.`);
  text('pot', amount(pot)); text('fee', pending ? 'Por confirmar' : amount(fee)); text('pool', pending ? 'Por confirmar' : refunded ? 'No aplica' : amount(pot - fee));
  text('pot-explanation', pending ? 'El bote corresponde a las entradas del plantel inicial. Las condiciones conservan la comisión; no se presenta un reparto como acreditado antes de liquidar.' : refunded ? `Se devolvieron ${amount(pot)} chapitas en total al plantel. La comisión cotizada no se aplica; esta devolución no genera premios ni ganancias para el ranking.` : `${amount(pot)} de bote − ${amount(fee)} de comisión = ${amount(pot - fee)} para premios. La comisión se aplica una sola vez al bote real, no se resta otra vez a cada premio.`);
  byId('settled-content').hidden = pending || refunded;
  byId('result-rows').replaceChildren();
  prizes.forEach((prize, index) => {
    const row = document.createElement('tr'); row.dataset.own = String(index === own);
    const tied = zero || state === 'tied' && (index === 1 || index === 2);
    const rank = zero ? 1 : tied ? 2 : index + 1;
    cell(row, 'th', `${rank}${tied ? ' · empate' : ''}`).scope = 'row';
    const player = cell(row, 'td', name(index)); if (index === own) annotate(player, 'Tú');
    annotate(player, `${zero ? 40 : [60, 40, state === 'tied' ? 40 : 30, 20][index]} puntos`);
    cell(row, 'td', amount(prize)).dataset.label = 'Premio';
    const diff = cell(row, 'td', amount(prize - entry, true)); diff.dataset.label = 'Beneficio neto'; annotate(diff, netMeaning(prize - entry), 'net-label');
    byId('result-rows').append(row);
  });
  text('tie-explanation', state === 'tied' ? longChoice.checked ? 'Los puestos 2 y 3 comparten sus premios: 6.487.500.000,00 por persona. El siguiente puesto es el 4.' : '98,00 + 75,00 = 173,00; entre 2: 86,50 por persona.' : zero ? 'Empate en el primer puesto: el bote completo sin comisión se divide entre 2. Cada persona recibe una entrada y su beneficio neto es cero.' : 'Un premio puede ser menor que la entrada. Por eso cada fila muestra también su beneficio o pérdida neta.');
}

function renderRanking() {
  const weekly = period === 'weekly';
  byId('period-daily').setAttribute('aria-pressed', String(!weekly)); byId('period-weekly').setAttribute('aria-pressed', String(weekly));
  text('period-copy', `${weekly ? '02/11/2026 al 08/11/2026' : '05/11/2026'} · Hora de Caracas (America/Caracas)`);
  // A synthetic period can include multiple settled matches. No wallet balance is used.
  const win = longChoice.checked ? 165000000000n : 2200n;
  const totals = [win * (weekly ? 100n : 10n), win, win, 0n, -200n, -400n, -600n, -1000n, -2500n, -5000n];
  const labels = [name(0), name(1), name(2), 'Panita', 'CaféConLeche', 'Cocada', 'Mandarina', 'Papelón', 'Quesillo', name(3)];
  const show = dataChoice.value === 'partial' ? 2 : 10;
  byId('ranking-rows').replaceChildren();
  totals.slice(0, show).forEach((net, index) => {
    const row = document.createElement('tr'), tied = index === 1 || index === 2;
    cell(row, 'th', `${tied ? 2 : index + 1}${tied ? ' · empate' : ''}`).scope = 'row';
    cell(row, 'td', labels[index]); const diff = cell(row, 'td', amount(net, true)); diff.dataset.label = 'Beneficio neto'; annotate(diff, netMeaning(net), 'net-label');
    byId('ranking-rows').append(row);
  });
  byId('own-position-copy').replaceChildren();
  if (dataChoice.value === 'empty') { text('own-position-copy', 'Aún no tienes partidas liquidadas en este período.'); }
  else { const copy = byId('own-position-copy'); const player = document.createElement('span'); player.textContent = `Puesto 12 · ${longChoice.checked ? 'TequeñoConMuchísimoQuesoYGuasacaca' : 'Tequeño'} · Tú`; copy.append(player); const net = document.createElement('strong'); net.textContent = '−55,00'; copy.append(net); annotate(copy, 'Pérdida neta acumulada · chapitas de prueba'); }
}

const messages = {
  loading: ['Cargando la muestra…', 'Ejemplo fijo de carga. No hay una consulta en curso: puedes volver a mostrar los datos de ejemplo cuando quieras.'],
  error: ['No pudimos mostrar los datos', 'Falló la consulta del ejemplo. No deduzcas que una operación falló ni que cambió un saldo. Puedes volver a mostrar la misma muestra.'],
  unavailable: ['Estos datos no están disponibles', 'No podemos mostrar este resultado ahora. Puedes volver al catálogo o recuperar la muestra local; no se concede acceso a información de otra cuenta.'],
  empty: ['Todavía no hay partidas liquidadas', 'No hay resultados liquidados para mostrar en este ejemplo. Puedes explorar juegos o volver a la muestra completa.'],
};
function render() {
  document.body.classList.toggle('long-figures', longChoice.checked);
  if (ranking) renderRanking(); else renderReceipt();
  const state = dataChoice.value, message = messages[state];
  // Empty ranking keeps the own-position explanation; receipt empty has no invented result.
  byId('data-content').hidden = Boolean(message) && !(ranking && state === 'empty');
  byId('data-message').hidden = !message;
  if (message) { text('message-title', message[0]); text('message-copy', message[1]); }
  if (ranking) byId('ranking-table').hidden = state === 'empty';
  const feedback = byId('data-feedback'); feedback.replaceChildren(); feedback.hidden = !['partial', 'success'].includes(state);
  if (state === 'partial') { feedback.append(document.createTextNode(ranking ? 'ⓘ Vista parcial: solo se muestran dos filas; no es el ranking completo. Tu posición de ejemplo está identificada por separado.' : 'ⓘ Vista parcial: puedes leer el resumen, pero faltan las filas del plantel. Esta consulta incompleta no confirma una liquidación ni cambia el resultado.')); const button = document.createElement('button'); button.type = 'button'; button.className = 'button secondary'; button.textContent = 'Ver la muestra completa'; button.addEventListener('click', recover); feedback.append(button); if (!ranking) byId('settled-content').hidden = true; }
  if (state === 'success') feedback.textContent = '✓ Muestra completa recuperada. Solo cambió esta vista local; no se resolvió ni acreditó ninguna operación.';
}
function recover() { dataChoice.value = 'success'; render(); byId('data-feedback').tabIndex = -1; byId('data-feedback').focus(); }
byId('data-recovery').addEventListener('click', recover);
dataChoice.addEventListener('change', render); longChoice.addEventListener('change', render);
if (resultChoice) resultChoice.addEventListener('change', render);
if (ranking) {
  ['daily', 'weekly'].forEach(value => byId(`period-${value}`).addEventListener('click', () => { period = value; render(); }));
} else {
  byId('consult-result').addEventListener('click', () => { byId('query-feedback').hidden = false; text('query-feedback', 'Sigue pendiente. Esta consulta local no resuelve la liquidación ni acredita un premio.'); });
}
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('main').focus(); });
render();
