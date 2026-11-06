import { renderScene, renderArenaBase } from './practice-art.js';
import { boostPresentation } from './culebreo-art-model.mjs';
const byId = id => document.getElementById(id);
const dialog = byId('practice-dialog');
const account = byId('practice-account');
const stateChoice = byId('sample-state');
const stage = byId('practice-stage');
renderArenaBase(byId('arena-backdrop'));
const panels = ['instructions', 'menu', 'completed', 'error'];
let terminalState = null;
const titles = { instructions: 'Agárrale el truco', menu: 'Tu rato de práctica', completed: '¡Buena vuelta!', error: 'La práctica tropezó' };
const requestedAccount = new URLSearchParams(location.search).get('account');
account.value = ['signed-in', 'unverified'].includes(requestedAccount) ? requestedAccount : 'signed-out';

function draw() {
  const density = byId('density').value;
  const counts = renderScene({ participants: byId('participants'), food: byId('food-layer'), density, relaxed: byId('effect').value === 'protected' });
  byId('density-note').textContent = `${counts.participants} participantes · ${counts.natural} comidas naturales · ${counts.collision} de colisión. ${density === 'crowded' ? 'Lámina de arte concurrida; no representa la capacidad ni cambia Práctica a solas con un bot.' : 'Escena despejada de Práctica: tú y un bot.'} Vista SVG 1000 × 650, recortada alrededor de tu serpiente.`;
}
function effect() {
  const current = byId('effect').value;
  const availability = byId('boost-availability').value;
  const { effect: shown } = boostPresentation({ held:current === 'boost', enabled:availability !== 'disabled', paid:availability === 'paid', protected:current === 'protected' });
  stage.dataset.effect = shown;
  byId('owner-protection').toggleAttribute('hidden', shown !== 'protected');
  byId('owner-trail').toggleAttribute('hidden', shown !== 'boost');
  byId('effect-label').textContent = shown === 'protected' ? '◌ Reaparición protegida' : shown === 'boost' ? '» Impulso · gasta masa' : shown === 'unavailable' ? '» Sin impulso disponible' : '● Sin efecto';
  byId('boost').setAttribute('aria-pressed', String(current === 'boost'));
  byId('control-feedback').textContent = shown === 'protected' ? 'Reaparición protegida: no hay impulso durante la protección. Señal de muestra.' : shown === 'boost' ? 'Señal: Impulso; consume masa ganada, nunca chapitas. Tramo pagado: 1 de masa por 250 ms en este perfil de muestra.' : shown === 'unavailable' ? availability === 'disabled' ? 'Este perfil no permite impulso. Pulsar no activa la estela.' : 'Sin masa pagada ni crédito disponible: pulsar no activa la estela.' : 'Sin efecto. Prueba los controles: solo muestran su respuesta visual.';
  draw();
}
function show(next) {
  if (dialog.open) dialog.close();
  if (next === 'instructions') terminalState = null;
  if (next === 'completed' || next === 'error') terminalState = next;
  if (next === 'completed') byId('score').textContent = '248';
  stateChoice.value = ['menu', 'active'].includes(next) ? terminalState || 'active' : next;
  if (next === 'active') {
    byId('practice-status').textContent = terminalState === 'completed' ? 'Práctica completada · panel cerrado; vuelve al menú para empezar de cero.' : terminalState === 'error' ? 'Error local · panel cerrado; vuelve al menú para empezar de cero.' : 'Escena activa · muestra fija';
    return;
  }
  panels.forEach(panel => { byId(`${panel}-panel`).hidden = panel !== next; });
  byId('dialog-title').textContent = titles[next];
  byId('practice-status').textContent = next === 'menu' ? `Menú abierto · ${terminalState === 'completed' ? 'Práctica completada' : terminalState === 'error' ? 'Error local' : 'muestra fija'}` : next === 'completed' ? 'Práctica completada · muestra fija' : next === 'error' ? 'Error local · muestra fija' : 'Instrucciones · muestra fija';
  dialog.showModal();
  byId('dialog-title').focus();
}
function reset(next) {
  terminalState = null;
  byId('score').textContent = '0';
  byId('effect').value = 'normal';
  byId('boost-availability').value = 'empty';
  effect();
  byId('control-feedback').textContent = 'Empezamos de cero. Tus chapitas y tu ranking siguen igual.';
  show(next);
}
function access() {
  const signedOut = account.value === 'signed-out';
  if (dialog.open) dialog.close();
  byId('access-gate').hidden = !signedOut;
  byId('practice-content').hidden = signedOut;
  byId('menu-open').disabled = signedOut;
  stateChoice.disabled = signedOut;
  byId('verification-note').hidden = account.value !== 'unverified';
  if (!signedOut) show('instructions');
}
byId('start').addEventListener('click', () => show('active'));
byId('menu-open').addEventListener('click', () => show('menu'));
byId('resume').addEventListener('click', () => show('active'));
byId('reset').addEventListener('click', () => reset('instructions'));
byId('again').addEventListener('click', () => reset('active'));
byId('retry').addEventListener('click', () => reset('instructions'));
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  show('active');
  byId('menu-open').focus();
});
byId('hand').addEventListener('change', event => { stage.dataset.hand = event.target.value; });
byId('boost-position').addEventListener('change', event => { stage.dataset.boostPosition = event.target.value; });
stateChoice.addEventListener('change', () => {
  if (stateChoice.value === 'active') terminalState = null;
  show(stateChoice.value);
});
account.addEventListener('change', access);
byId('density').addEventListener('change', draw);
byId('effect').addEventListener('change', effect);
byId('boost-availability').addEventListener('change', effect);
byId('long-names').addEventListener('change', event => {
  byId('player-name').textContent = event.target.checked ? 'TÚ · ArepitaConQuesoYGuasacacaDelÁvila' : 'TÚ · Arepita';
});
byId('boost').addEventListener('click', () => {
  if (byId('effect').value === 'protected') {
    byId('control-feedback').textContent = 'Reaparición protegida: no hay impulso durante la protección. Señal de muestra.';
    return;
  }
  byId('effect').value = byId('effect').value === 'boost' ? 'normal' : 'boost';
  effect();
  if (byId('effect').value !== 'boost') byId('control-feedback').textContent = 'Impulso suelto. Señal de muestra.';
});
byId('joystick').addEventListener('click', () => { byId('control-feedback').textContent = 'Dirección: derecha. Señal de muestra; la escena sigue fija.'; });
byId('joystick').addEventListener('keydown', event => {
  const directions = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' };
  if (!Object.hasOwn(directions, event.key)) return;
  event.preventDefault();
  byId('control-feedback').textContent = `Dirección: ${directions[event.key]}. Señal de muestra; la escena sigue fija.`;
});
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('practice-main').focus(); });
effect();
access();
