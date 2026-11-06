import { renderArena, renderHeads, setEffect } from './art.js';

// Local presentation fixtures only. No storage, game imports, worker, account or financial calls.
const $ = id => document.getElementById(id);
const candidates = {
  illustrated: { cover: '../exports/culebreo-cover.webp', copy: 'Ilustración expresiva, cuerpo con volumen y luz contenida.' },
  clean: { cover: './exports/clean-art.svg', copy: 'Formas nítidas, bandas claras y superficies sin resplandor.' },
};
let treatment = new URLSearchParams(location.search).get('treatment');
if (!Object.hasOwn(candidates, treatment)) treatment = 'illustrated';
let effect = 'normal';
const dialog = document.querySelector('dialog');
let trigger;

function showCatalog() {
  $('catalog').hidden = false;
  $('detail').hidden = true;
  $('catalog-title').scrollIntoView({ block: 'nearest' });
}
function updateTreatment(next) {
  treatment = next;
  document.body.dataset.treatment = next;
  document.querySelectorAll('[data-treatment]').forEach(button => {
    if (button.tagName === 'BUTTON') button.setAttribute('aria-pressed', String(button.dataset.treatment === next));
  });
  $('cover').src = candidates[next].cover;
  $('candidate-copy').textContent = candidates[next].copy;
  renderArena($('arena'), next);
  setEffect($('arena'), effect);
  $('anchor-proof').toggleAttribute('hidden', !$('anchor').checked);
  renderHeads(next);
}
function updateAccount() {
  const account = $('account').value;
  $('account-notice').hidden = account !== 'unverified';
  $('account-link').textContent = account === 'signed-out' ? 'Entrar' : 'Mi cuenta';
  $('account-link').href = account === 'signed-out' ? '../account.html?view=login' : `../account.html?view=settings&account=${account}`;
}
function openAction(action, source) {
  const account = $('account').value;
  const practice = action === 'practice';
  trigger = source;
  if (practice) {
    $('access-title').textContent = account === 'signed-out' ? 'Entra para practicar' : 'Práctica a tu ritmo';
    $('access-copy').textContent = `${account === 'signed-out' ? 'Inicia sesión para practicar.' : account === 'unverified' ? 'Puedes practicar aunque tu correo siga sin confirmar.' : 'La práctica es a solas con un bot.'} Juega sin entrada, premios ni cambios en tus chapitas o ranking.`;
  } else {
    $('access-title').textContent = account === 'signed-out' ? 'Entra para ver las salas' : account === 'unverified' ? 'Confirma tu correo para competir' : 'Revisa antes de reservar';
    $('access-copy').textContent = account === 'signed-in' ? 'Consulta la entrada, duración, plazas y reparto de cada sala antes de reservar. Abrir esta muestra no reserva una plaza.' : 'Para competir necesitas una cuenta con correo confirmado. Puedes seguir explorando el juego.';
  }
  const blocked = account === 'signed-out' || (!practice && account === 'unverified');
  $('access-next').textContent = blocked ? account === 'signed-out' ? 'Iniciar sesión' : 'Confirmar correo' : practice ? 'Ir a práctica' : 'Ver salas y condiciones';
  $('access-next').href = account === 'signed-out' ? '../account.html?view=login' : !practice && account === 'unverified' ? '../account.html?view=verification&account=unverified' : practice ? `../practice.html?account=${account}` : '../rooms.html?account=signed-in';
  dialog.showModal();
  $('access-title').focus();
}
document.querySelectorAll('button[data-treatment]').forEach(button => button.addEventListener('click', () => updateTreatment(button.dataset.treatment)));
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => openAction(button.dataset.action, button)));
document.querySelectorAll('button[data-effect]').forEach(button => button.addEventListener('click', () => {
  effect = button.dataset.effect;
  setEffect($('arena'), effect);
  document.querySelectorAll('[data-effect]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.effect === effect)));
  $('effect-copy').textContent = effect === 'boost' ? 'Impulso: consume masa ganada, nunca chapitas.' : effect === 'protected' ? 'Reaparición protegida: no hay impulso durante la protección.' : 'Sin efecto activo. Las bandas y el rombo identifican tu cuerpo.';
}));
$('account').addEventListener('change', updateAccount);
$('long').addEventListener('change', () => {
  const long = $('long').checked;
  $('owner-name').textContent = long ? 'Tú · ArepitaConQuesoYGuasacacaDelÁvila' : 'Tú · Arepita';
  $('game-description').textContent = long ? 'Encuentra tu espacio entre cuerpos cada vez más largos, recoge masa ganada y decide cuándo te conviene usar el impulso.' : 'Recoge masa, encuentra tu espacio y mide cada impulso.';
});
$('anchor').addEventListener('change', () => { $('anchor-proof').toggleAttribute('hidden', !$('anchor').checked); });
$('view-game').addEventListener('click', () => { $('catalog').hidden = true; $('detail').hidden = false; $('detail-title').focus(); });
$('back').addEventListener('click', () => { showCatalog(); $('view-game').focus(); });
document.querySelectorAll('a[href="#catalog"]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); showCatalog(); $('main').focus(); }));
document.querySelector('.skip').addEventListener('click', () => $('main').focus());
$('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => trigger.focus());
updateTreatment(treatment);
updateAccount();
