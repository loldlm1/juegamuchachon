import { renderScene } from './practice-art.js';

// Fixed presentation moments only: no transport, clock, simulation or settlement.
const byId = id => document.getElementById(id);
const dialog = byId('competition-dialog');
const stage = byId('competition-stage');
const choice = byId('sample-state');
const moments = {
  connecting: ['↻ Conectando · muestra fija', 'Volviendo a tu partida'],
  active: ['● En curso · muestra fija', 'Tu partida sigue'],
  reconnecting: ['↻ Reconectando · última vista', 'Se perdió la conexión'],
  partial: ['ⓘ Datos parciales · última vista', 'Tu partida sigue'],
  error: ['⊘ Vista no disponible · última vista', 'No pudimos recuperar la vista'],
  ended: ['■ Tiempo terminado · resultado pendiente', 'El tiempo llegó a cero'],
};
let moment = 'connecting';

function drawEffect() {
  const effect = byId('effect').value;
  stage.dataset.effect = effect;
  byId('owner-protection').toggleAttribute('hidden', effect !== 'protected');
  byId('owner-trail').toggleAttribute('hidden', effect !== 'boost');
  byId('effect-label').textContent = effect === 'protected' ? '◌ Reaparición protegida' : effect === 'boost' ? '» Impulso · gasta masa' : '● Sin efecto';
  byId('boost').setAttribute('aria-pressed', String(effect === 'boost'));
  byId('control-feedback').textContent = effect === 'protected' ? 'Reaparición protegida: no hay impulso durante la protección. Señal de muestra.' : effect === 'boost' ? 'Impulso: consume masa ganada, nunca chapitas. Señal de muestra.' : 'Prueba los controles: solo muestran su respuesta visual.';
  if (!['active', 'partial'].includes(moment)) byId('control-feedback').textContent = moment === 'ended' ? 'Tiempo terminado. Los controles ya no están disponibles.' : 'Controles no disponibles mientras vuelve la conexión.';
  renderScene({ participants: byId('participants'), food: byId('food-layer'), density: 'sparse', relaxed: effect === 'protected' });
}

function closePanel() {
  dialog.close();
  byId('menu-open').focus();
}

function showPanel(panel) {
  if (dialog.open) dialog.close();
  for (const name of ['connecting', 'reconnecting', 'error', 'ended', 'menu']) byId(`${name}-panel`).hidden = name !== panel;
  byId('dialog-title').textContent = panel === 'menu' ? moment === 'ended' ? 'Tu partida terminó' : 'Tu partida sigue' : moments[panel][1];
  byId('menu-note').textContent = moment === 'ended' ? 'El tiempo llegó a cero. Revisa el estado del resultado; aún no hay premio ni saldo confirmado.' : 'El tiempo de la partida continúa mientras revisas el menú. No hay pausa. Desconectarte no garantiza devolución ni reemplazo por un bot.';
  byId('menu-retry').hidden = !['connecting', 'reconnecting', 'error'].includes(moment);
  byId('menu-result').hidden = moment !== 'ended';
  dialog.showModal();
  byId('dialog-title').focus();
}

function setMoment(next) {
  if (dialog.open) dialog.close();
  moment = Object.hasOwn(moments, next) ? next : 'connecting';
  choice.value = moment;
  stage.dataset.state = moment;
  stage.setAttribute('aria-busy', String(moment === 'connecting'));
  byId('competition-status').textContent = moments[moment][0];
  byId('data-notice').textContent = moment === 'ended' ? 'Reloj cerrado en esta muestra. El resultado y su liquidación aún no están confirmados.' : moment === 'active' ? 'Datos de muestra · 02:14 y 248 puntos son un instante fijo; no hay reloj ni servidor conectado.' : 'Datos de la última vista de muestra. No podemos confirmar el estado actual; el tiempo real seguiría en el servidor.';
  if (moment === 'ended' || moment === 'active') {
    byId('score').textContent = moment === 'ended' ? '312' : '248';
    byId('match-clock').textContent = moment === 'ended' ? '00:00' : '02:14';
  }
  const unavailable = !['active', 'partial'].includes(moment);
  byId('joystick').disabled = unavailable;
  byId('boost').disabled = unavailable;
  byId('result-transition').hidden = moment !== 'ended';
  drawEffect();
  if (!['active', 'partial'].includes(moment)) showPanel(moment);
}

byId('see-active').addEventListener('click', () => setMoment('active'));
byId('menu-open').addEventListener('click', () => showPanel('menu'));
byId('resume').addEventListener('click', closePanel);
document.querySelectorAll('.retry').forEach(button => button.addEventListener('click', () => setMoment('connecting')));
dialog.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
choice.addEventListener('change', () => setMoment(choice.value));
byId('hand').addEventListener('change', event => { stage.dataset.hand = event.target.value; });
byId('boost-position').addEventListener('change', event => { stage.dataset.boostPosition = event.target.value; });
byId('effect').addEventListener('change', drawEffect);
byId('long-names').addEventListener('change', event => {
  byId('player-name').textContent = event.target.checked ? 'TÚ · ArepitaConQuesoYGuasacacaDelÁvila' : 'TÚ · Arepita';
});
byId('boost').addEventListener('click', () => {
  if (byId('effect').value === 'protected') {
    byId('control-feedback').textContent = 'Reaparición protegida: no hay impulso durante la protección. Señal de muestra.';
    return;
  }
  byId('effect').value = byId('effect').value === 'boost' ? 'normal' : 'boost';
  drawEffect();
});
byId('joystick').addEventListener('click', () => { byId('control-feedback').textContent = 'Dirección: derecha. Señal de muestra; la escena sigue fija.'; });
byId('joystick').addEventListener('keydown', event => {
  const directions = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' };
  if (!Object.hasOwn(directions, event.key)) return;
  event.preventDefault();
  byId('control-feedback').textContent = `Dirección: ${directions[event.key]}. Señal de muestra; la escena sigue fija.`;
});
document.querySelectorAll('.result-link').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  closePanel();
  byId('result-title').focus();
  byId('result-transition').scrollIntoView({ behavior: 'instant', block: 'start' });
}));
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('competition-main').focus(); });
setMoment('connecting');
