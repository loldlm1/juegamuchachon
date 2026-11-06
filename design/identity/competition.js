import { renderScene, renderArenaBase } from './practice-art.js';
import { boostPresentation } from './culebreo-art-model.mjs';

// Fixed presentation moments only: no transport, clock, simulation or settlement.
const byId = id => document.getElementById(id);
const dialog = byId('competition-dialog');
const stage = byId('competition-stage');
const choice = byId('sample-state');
const boost = byId('boost');
const moments = {
  connecting: ['↻ Conectando · última vista', 'Volviendo a tu partida'],
  active: ['● En curso · muestra fija', 'Tu partida sigue'],
  reconnecting: ['↻ Reconectando · última vista', 'Se perdió la conexión'],
  partial: ['ⓘ Datos parciales · última vista', 'Tu partida sigue'],
  error: ['⊘ Vista no disponible · última vista', 'No pudimos recuperar la vista'],
  recovered: ['✓ Conexión recuperada · muestra fija', 'Tu partida sigue'],
  ended: ['■ Tiempo terminado · resultado pendiente', 'El tiempo llegó a cero'],
};
let moment = 'connecting';
let held = false;
renderArenaBase(byId('arena-backdrop'));
renderArenaBase(byId('crowded-backdrop'));
// Separate SVGs share the same kit; give the second background's resource a local ID.
byId('crowded-backdrop').querySelector('pattern').id = 'crowded-grid';
byId('crowded-backdrop').querySelector('rect[fill="url(#grid)"]').setAttribute('fill', 'url(#crowded-grid)');
renderScene({ participants: byId('crowded-participants'), food: byId('crowded-food'), density: 'crowded' });
const playable = () => ['active', 'partial', 'recovered'].includes(moment);
const uncertain = () => ['connecting', 'reconnecting', 'partial', 'error'].includes(moment);

function drawEffect() {
  const selected = byId('effect').value;
  const availability = byId('boost-availability').value;
  const { effect } = boostPresentation({ held: selected === 'boost' || held, enabled: availability !== 'disabled', paid: availability === 'paid', protected: selected === 'protected' });
  stage.dataset.effect = effect;
  byId('owner-protection').toggleAttribute('hidden', effect !== 'protected');
  byId('owner-trail').toggleAttribute('hidden', effect !== 'boost');
  const label = effect === 'protected' ? '◌ Reaparición protegida' : effect === 'boost' ? '» Impulso · gasta masa' : effect === 'unavailable' ? '» Sin impulso disponible' : '● Sin efecto';
  byId('effect-label').textContent = `${uncertain() ? 'Última señal: ' : moment === 'ended' ? 'Al cierre: ' : ''}${label}`;
  boost.setAttribute('aria-pressed', String(held));
  byId('control-feedback').textContent = effect === 'protected' ? 'Reaparición protegida: no hay impulso durante la protección. Señal de muestra.' : effect === 'boost' ? 'Impulso de muestra: consume masa ganada, nunca chapitas. Solo un efecto fijo; no hay aceleración real.' : effect === 'unavailable' ? availability === 'disabled' ? 'Este perfil no permite impulso. Pulsar no activa la estela.' : 'Sin masa pagada ni crédito disponible en esta muestra. Pulsar no activa la estela.' : 'Prueba los controles: solo muestran su respuesta visual. Mantén Impulso para revisar la pulsación.';
  if (!playable()) byId('control-feedback').textContent = moment === 'ended' ? 'Tiempo terminado. Los controles ya no están disponibles.' : 'Controles no disponibles mientras vuelve la conexión. El efecto visible pertenece a la última vista.';
  if (moment === 'partial') byId('control-feedback').textContent = 'Datos parciales: la señal visible es de la última vista. Los controles solo muestran respuesta local; no confirman el estado actual.';
  renderScene({ participants: byId('participants'), food: byId('food-layer'), density: 'sparse', relaxed: effect === 'protected' });
}

function release() {
  held = false;
  drawEffect();
}
function closePanel() {
  dialog.close();
  byId('menu-open').focus();
}
function showPanel(panel) {
  release();
  if (dialog.open) dialog.close();
  for (const name of ['connecting', 'reconnecting', 'error', 'ended', 'menu']) byId(`${name}-panel`).hidden = name !== panel;
  byId('dialog-title').textContent = panel === 'menu' ? moment === 'ended' ? 'Tu partida terminó' : 'Tu partida sigue' : moments[panel][1];
  byId('menu-note').textContent = moment === 'ended' ? 'El tiempo llegó a cero; aún no hay premio ni saldo confirmado. El enlace abre un momento posterior de ejemplo con un resultado guardado y liquidación pendiente. Este reloj no confirma ese guardado ni la liquidación.' : 'El tiempo de la partida continúa mientras revisas el menú. No hay pausa. Desconectarte no garantiza devolución ni reemplazo por un bot.';
  byId('menu-retry').hidden = !['connecting', 'reconnecting', 'error'].includes(moment);
  byId('menu-recovered').hidden = !['reconnecting', 'error'].includes(moment);
  byId('menu-result').hidden = moment !== 'ended';
  dialog.showModal();
  byId('dialog-title').focus();
}

function setMoment(next) {
  if (dialog.open) dialog.close();
  held = false;
  moment = Object.hasOwn(moments, next) ? next : 'connecting';
  choice.value = moment;
  stage.dataset.state = moment;
  stage.setAttribute('aria-busy', String(moment === 'connecting'));
  byId('competition-status').textContent = moments[moment][0];
  byId('snapshot-freshness').textContent = moment === 'ended' ? 'Cierre sin confirmar' : moment === 'active' ? 'Muestra fija' : moment === 'recovered' ? 'Muestra recuperada' : 'Última vista';
  byId('data-notice').textContent = moment === 'ended' ? 'Reloj cerrado en esta muestra. El resultado y su liquidación aún no están confirmados.' : moment === 'active' ? 'Datos de muestra · 02:14 y 248 puntos son un instante fijo; no hay reloj ni servidor conectado.' : moment === 'recovered' ? 'Conexión recuperada de ejemplo: misma partida, mismos 2 participantes y una sola entrada. 02:06 y 256 puntos son otro instante fijo, sin servidor conectado.' : 'Datos de la última vista de muestra. No podemos confirmar el estado actual; el tiempo real seguiría en el servidor.';
  if (['ended', 'active', 'recovered'].includes(moment)) {
    byId('score').textContent = moment === 'ended' ? '312' : moment === 'recovered' ? '256' : '248';
    byId('match-clock').textContent = moment === 'ended' ? '00:00' : moment === 'recovered' ? '02:06' : '02:14';
  }
  byId('joystick').disabled = !playable();
  boost.disabled = !playable();
  byId('result-transition').hidden = moment !== 'ended';
  drawEffect();
  if (!playable()) showPanel(moment);
}

byId('see-active').addEventListener('click', () => setMoment('active'));
document.querySelectorAll('.recovered-action').forEach(button => button.addEventListener('click', () => setMoment('recovered')));
byId('menu-open').addEventListener('click', () => showPanel('menu'));
byId('resume').addEventListener('click', closePanel);
document.querySelectorAll('.retry').forEach(button => button.addEventListener('click', () => setMoment('connecting')));
dialog.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
choice.addEventListener('change', () => setMoment(choice.value));
byId('hand').addEventListener('change', event => { stage.dataset.hand = event.target.value; });
byId('boost-position').addEventListener('change', event => { stage.dataset.boostPosition = event.target.value; });
byId('effect').addEventListener('change', release);
byId('boost-availability').addEventListener('change', release);
byId('crowded').addEventListener('change', event => { byId('crowded-plate').hidden = !event.target.checked; });
byId('long-names').addEventListener('change', event => {
  byId('player-name').textContent = event.target.checked ? 'TÚ · ArepitaConQuesoYGuasacacaDelÁvila' : 'TÚ · Arepita';
});
boost.addEventListener('pointerdown', event => {
  if (boost.disabled) return;
  held = true;
  if (event.isTrusted) boost.setPointerCapture(event.pointerId);
  drawEffect();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) boost.addEventListener(type, release);
boost.addEventListener('keydown', event => {
  if (boost.disabled || ![' ', 'Enter'].includes(event.key)) return;
  event.preventDefault(); held = true; drawEffect();
});
boost.addEventListener('keyup', event => { if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); release(); } });
for (const type of ['blur', 'resize', 'pagehide']) window.addEventListener(type, release);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') release(); });
byId('joystick').addEventListener('click', () => { byId('control-feedback').textContent = 'Dirección: derecha. Señal de muestra; la escena sigue fija.'; });
byId('joystick').addEventListener('keydown', event => {
  const directions = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' };
  if (!Object.hasOwn(directions, event.key)) return;
  event.preventDefault();
  byId('control-feedback').textContent = `Dirección: ${directions[event.key]}. Señal de muestra; la escena sigue fija.`;
});
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('competition-main').focus(); });
setMoment('connecting');
