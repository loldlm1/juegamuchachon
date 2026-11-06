// Standalone synthetic specimens. Exact hundredths mirror Money/Payments policy;
// no account, provider, storage or application boundary is imported or called.
const byId = id => document.getElementById(id);
const maxMinor = 9000000000000n;
const accountChoice = byId('account-state');
const activityChoice = byId('activity-state');
const requestChoice = byId('request-state');
const longChoice = byId('long-content');
const unknownReads = ['loading', 'error', 'unavailable'];
const requestedAccount = new URLSearchParams(location.search).get('account');
if (requestedAccount !== null) accountChoice.value = ['signed-in', 'signed-out', 'unverified'].includes(requestedAccount) ? requestedAccount : 'signed-out';
let request = null;

function format(minor) {
  const negative = minor < 0n;
  const amount = negative ? -minor : minor;
  const whole = (amount / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const fraction = amount % 100n;
  return `${negative ? '−' : ''}${whole}${fraction ? `,${fraction.toString().padStart(2, '0')}` : ''}`;
}
function parse(value, kind) {
  if (value.length > 16) return null;
  const match = /^([0-9]{1,11})(?:[.,]([0-9]{1,2}))?$/.exec(value);
  if (!match) return null;
  const amount = BigInt(match[1]) * 100n + BigInt((match[2] || '').padEnd(2, '0'));
  return amount > 0n && amount <= maxMinor && (kind !== 'recharge' || amount % 100n === 0n) ? amount : null;
}
function base() {
  if (activityChoice.value === 'empty') return { available: 0n, reserved: 0n };
  return { available: longChoice.checked ? 8999999989999n : 38333n, reserved: 10000n };
}
function current() {
  const wallet = base();
  if (!request) return wallet;
  const { kind, amount } = request;
  const status = requestChoice.value;
  if (kind === 'recharge' && status === 'completed') wallet.available += amount;
  if (kind === 'withdrawal' && status !== 'failed') {
    wallet.available -= amount;
    if (status === 'pending') wallet.reserved += amount;
  }
  return wallet;
}
function errorFor(kind, value) {
  const amount = parse(value, kind);
  if (amount === null) return kind === 'recharge'
    ? 'Revisa el importe: usa chapitas enteras y positivas, hasta 90.000.000.000, sin separadores de miles.'
    : 'Revisa el importe: usa un número positivo con hasta dos decimales, hasta 90.000.000.000, sin separadores de miles.';
  const wallet = base();
  if (kind === 'recharge' && wallet.available + wallet.reserved > maxMinor - amount) return 'Esta recarga supera el límite total de chapitas. Prueba con un importe menor.';
  if (kind === 'withdrawal' && amount > wallet.available) return 'No tienes tantas chapitas disponibles. Las reservadas no se pueden usar en otra solicitud.';
  return '';
}
function fieldError(kind, message) {
  byId(`${kind}-error`).textContent = message;
  byId(`${kind}-error`).hidden = !message;
  byId(`${kind}-amount`).setAttribute('aria-invalid', String(Boolean(message)));
}
function resetRequest() {
  request = null;
  requestChoice.value = 'pending';
  requestChoice.disabled = true;
  ['recharge', 'withdrawal'].forEach(kind => fieldError(kind, ''));
}
function renderBalances() {
  const wallet = current();
  const unknown = unknownReads.includes(activityChoice.value);
  const retained = ['partial', 'stale'].includes(activityChoice.value);
  byId('available-balance').textContent = unknown ? 'Sin confirmar' : format(wallet.available);
  byId('reserved-balance').textContent = unknown ? 'Sin confirmar' : format(wallet.reserved);
  byId('available-help').textContent = unknown ? 'Confirma el saldo antes de preparar otra solicitud.'
    : activityChoice.value === 'stale' ? 'Este importe pertenece a la última consulta confirmada. Vuelve a consultar antes de otra solicitud.'
    : 'Puedes usarlas en otra entrada u operación simulada.';
  byId('balance-confirmation').textContent = unknown
    ? 'No hay un saldo confirmado para esta consulta. Sin confirmar no significa cero.'
    : `${retained ? 'Último saldo confirmado' : 'Saldo confirmado'} de esta muestra · 06/11/2026, 10:30 · Caracas${request ? ' · con el estado de solicitud local elegido' : ''}`;
  const entrada = base().reserved;
  byId('reserved-help').textContent = entrada === 0n ? 'Todavía no apartaste una entrada.'
    : `${format(entrada)} chapitas apartadas para una entrada. Todavía no están comprometidas al bote.`;
  if (request?.kind === 'withdrawal' && requestChoice.value === 'pending') {
    byId('reserved-help').textContent += ` Además, ${format(request.amount)} chapitas reservadas para el retiro simulado pendiente.`;
  }
  if (unknown) byId('reserved-help').textContent = 'La consulta no confirma las reservas actuales. El estado de tu solicitud se revisa por separado.';
}
const activityMessages = {
  empty: 'ⓘ Todavía no hay movimientos. Tu cuenta nueva comienza con 0 chapitas disponibles y 0 reservadas. Puedes explorar una recarga simulada gratuita.',
  loading: '◷ Buscando tus movimientos… Esta es una muestra fija de carga; no hay una consulta en curso. Puedes volver a ver el ejemplo.',
  error: '! No pudimos mostrar los movimientos. El error de consulta no confirma ni repite una operación. Vuelve a consultar el ejemplo.',
  partial: 'ⓘ Solo se muestra parte del historial. Los importes de este resumen pertenecen a la muestra completa; no se recalculan sumando las filas visibles.',
  stale: '◷ Los movimientos están desactualizados. Conservamos el último dato confirmado de esta misma cuenta, no una lectura actual. Volver a consultar no repite ni completa una solicitud.',
  unavailable: 'ⓘ El historial no está disponible por ahora. Esto no cambia ni confirma el estado de una operación. Puedes volver a consultar el ejemplo.',
  success: '✓ Ya puedes revisar los movimientos otra vez. Consulta cada estado antes de preparar otra solicitud.',
};
function activityRows() {
  const initial = longChoice.checked ? maxMinor : 50000n;
  const prize = longChoice.checked ? 9999n : 8333n;
  return [
    ['Reserva de entrada', 10000n, 'Entrada reservada', '◷ Reservada', 'Apartada antes del inicio: sigue siendo una reserva, sin comisión.'],
    ['Premio de partida', prize, 'Premio', '✓ Liquidado', `Entrada ya comprometida: 100 chapitas · Premio: ${format(prize)} chapitas · Beneficio neto: ${format(prize - 10000n)} chapitas. Recuperaste parte de la entrada. No fue una devolución completa.`],
    ['Entrada comprometida', 10000n, 'Entrada al bote', '✓ Completada', 'Al comenzar la partida, salió de reservadas hacia el bote una sola vez.'],
    ['Reserva de entrada', 10000n, 'Entrada reservada', '✓ Comprometida al comenzar', 'Esta reserva anterior se usó en la partida del premio de arriba.'],
    ['Recarga simulada', 1000n, 'Importe no acreditado', '! Fallida', 'Intento de 10 chapitas sin acreditar saldo. No es un premio ni una compra.'],
    ['Recarga simulada gratuita', initial, 'Importe acreditado', '✓ Completada', 'Chapitas de prueba acreditadas en esta muestra, sin pago de dinero real.'],
  ];
}
function appendRow(row, index) {
  const [title, amount, label, status, detail] = row;
  const li = document.createElement('li'); li.className = 'activity-row';
  const intro = document.createElement('div');
  const heading = document.createElement('h3'); heading.textContent = title;
  const meta = document.createElement('p'); meta.className = 'activity-meta'; meta.textContent = `Ejemplo · movimiento ${6-index} · ${longChoice.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : 'Arepita'}`;
  const state = document.createElement('p'); state.className = 'activity-status'; state.textContent = status;
  intro.append(heading, meta, state);
  const dl = document.createElement('dl'); dl.className = 'activity-amount';
  const pair = document.createElement('div'); const dt = document.createElement('dt'); dt.textContent = label;
  const dd = document.createElement('dd'); const numeric = document.createElement('strong'); numeric.className = 'amount-number'; numeric.textContent = format(amount);
  const unit = document.createElement('span'); unit.className = 'activity-unit'; unit.textContent = ' chapitas de prueba';
  dd.append(numeric, unit); pair.append(dt, dd); dl.append(pair);
  const p = document.createElement('p'); p.className = 'activity-detail'; p.textContent = detail;
  li.append(intro, dl, p); byId('activity-list').append(li);
}
function renderActivity() {
  const state = activityChoice.value;
  const unknown = unknownReads.includes(state);
  byId('activity-scope').textContent = `Solo tu cuenta · ${longChoice.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : 'Arepita'} · chapitas de prueba`;
  byId('activity-freshness').textContent = unknown ? 'Última consulta: sin confirmar · muestra fija, sin conexión'
    : `${state === 'stale' ? 'Último dato confirmado' : 'Consulta de muestra confirmada'}: 06/11/2026, 10:30 · Caracas`;
  byId('activity-completeness').textContent = unknown ? 'Sin confirmar: no conocemos la cantidad de movimientos.'
    : state === 'empty' ? 'Cuenta nueva conocida · 0 movimientos en esta muestra completa.'
    : state === 'partial' ? '3 de 6 movimientos de esta muestra · contenido parcial; faltan filas.'
    : '6 movimientos de esta muestra · orden más reciente primero. El alcance de la cuenta completa no está confirmado.';
  byId('activity-message').hidden = !activityMessages[state];
  byId('activity-feedback').textContent = activityMessages[state] || '';
  byId('activity-recovery').textContent = state === 'empty' ? 'Ver ejemplo con movimientos' : 'Volver a ver movimientos';
  byId('activity-list').hidden = ['empty', 'loading', 'error', 'unavailable'].includes(state);
  byId('activity-list').replaceChildren();
  const rows = activityRows();
  (state === 'partial' ? rows.slice(0, 3) : rows).forEach(appendRow);
}
function renderRequest() {
  byId('request-panel').hidden = !request;
  const eligible = accountChoice.value === 'signed-in';
  document.querySelectorAll('form button').forEach(button => { button.disabled = Boolean(request) || !eligible || unknownReads.includes(activityChoice.value) || activityChoice.value === 'stale'; });
  if (!request) return;
  const status = requestChoice.value;
  const recharge = request.kind === 'recharge';
  byId('request-panel').dataset.state = status;
  byId('request-title').textContent = recharge ? 'Tu solicitud de recarga simulada' : 'Tu solicitud de retiro simulado';
  byId('request-status').textContent = { pending: '◷ Pendiente', completed: '✓ Completada', failed: '! Fallida' }[status];
  byId('request-amount').textContent = format(request.amount);
  byId('incoming-capacity').hidden = !recharge || status !== 'pending';
  byId('incoming-capacity').textContent = `${format(request.amount)} chapitas de capacidad apartada para esta recarga pendiente: no es saldo disponible ni una reserva de entrada. Cuenta para el límite total.`;
  byId('request-copy').textContent = recharge ? {
    pending: 'Solicitud recibida en esta muestra. Todavía no se acreditó saldo. Esperar no garantiza que se complete.',
    completed: 'Recarga simulada completada: se acreditó el importe de prueba. No hubo una compra ni un pago real.',
    failed: 'La recarga simulada falló: no se acreditó saldo. Revisa el estado antes de preparar otra muestra.',
  }[status] : {
    pending: 'Solicitud recibida en esta muestra. El importe quedó reservado mientras se procesa; todavía no es un retiro completado.',
    completed: 'Retiro simulado completado: el importe salió de la reserva de esta solicitud. No se transfirió dinero real.',
    failed: 'El retiro simulado falló y su reserva se liberó: el importe volvió a disponibles. No se transfirió dinero real.',
  }[status];
}
function render() {
  const eligible = accountChoice.value === 'signed-in';
  byId('wallet-content').hidden = !eligible;
  byId('access-panel').hidden = eligible;
  const signedOut = accountChoice.value === 'signed-out';
  byId('wallet-account').textContent = signedOut ? 'Sin sesión' : `${longChoice.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : 'Arepita'} ${eligible ? '✓' : '· correo sin confirmar'}`;
  byId('access-title').textContent = signedOut ? 'Primero, entra a tu cuenta' : 'Un pasito más: confirma tu correo';
  byId('access-copy').textContent = signedOut ? 'Inicia sesión con correo confirmado para consultar y usar las chapitas de prueba. Puedes seguir explorando los juegos.' : 'Confirma tu correo para consultar el saldo y usar sus operaciones. Mientras tanto, puedes explorar y practicar desde los juegos.';
  byId('access-next').href = signedOut ? './account.html?view=login' : './account.html?view=verification&account=unverified';
  byId('access-next').textContent = signedOut ? 'Iniciar sesión' : 'Confirmar correo';
  byId('access-practice').href = `./practice.html?account=${accountChoice.value}`;
  renderBalances(); renderActivity(); renderRequest();
}
['recharge', 'withdrawal'].forEach(kind => {
  byId(`${kind}-form`).addEventListener('submit', event => {
    event.preventDefault();
    if (request || accountChoice.value !== 'signed-in' || unknownReads.includes(activityChoice.value) || activityChoice.value === 'stale') return;
    const input = byId(`${kind}-amount`);
    const error = errorFor(kind, input.value);
    fieldError(kind, error);
    if (error) { input.focus(); return; }
    request = { kind, amount: parse(input.value, kind) };
    requestChoice.value = 'pending'; requestChoice.disabled = false;
    renderBalances(); renderRequest(); byId('request-title').focus();
  });
  byId(`${kind}-amount`).addEventListener('input', () => {
    if (!byId(`${kind}-error`).hidden && !errorFor(kind, byId(`${kind}-amount`).value)) fieldError(kind, '');
  });
});
byId('request-reset').addEventListener('click', () => {
  const kind = request.kind;
  resetRequest(); render(); byId(`${kind}-amount`).focus();
});
function recoverActivity(loadExample = false) {
  if (activityChoice.value !== 'empty' || loadExample) {
    if (activityChoice.value === 'empty') resetRequest();
    activityChoice.value = 'success';
    previousActivity = 'success';
  }
  render(); byId('activity-title').focus();
}
byId('activity-recovery').addEventListener('click', () => recoverActivity(true));
byId('activity-refresh').addEventListener('click', () => recoverActivity());
let previousActivity = activityChoice.value;
activityChoice.addEventListener('change', () => {
  if (activityChoice.value === 'empty' || previousActivity === 'empty') resetRequest();
  previousActivity = activityChoice.value;
  render();
});
[accountChoice, longChoice].forEach(choice => choice.addEventListener('change', () => { resetRequest(); render(); }));
requestChoice.addEventListener('change', () => { renderBalances(); renderRequest(); });
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('main').focus(); });
render();
