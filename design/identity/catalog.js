const byId = id => document.getElementById(id);
const accountChoice = byId('account-state');
const catalogChoice = byId('catalog-state');
const longChoice = byId('long-content');
const dialog = byId('local-dialog');

function showDialog(title, copy, returnToGame = false) {
  byId('practice-sample')?.remove();
  byId('dialog-title').textContent = title;
  byId('dialog-copy').textContent = copy;
  byId('dialog-close').textContent = returnToGame ? 'Volver al juego' : 'Cerrar';
  dialog.showModal();
}

function showAccount() {
  if (accountChoice.value === 'signed-out') {
    showDialog('Qué bueno verte por aquí', 'Inicia sesión para competir y practicar. Explora los juegos con calma y escoge tu próximo reto.');
  } else if (accountChoice.value === 'unverified') {
    showDialog(byId('account-button').textContent, 'Correo sin confirmar. Puedes explorar los juegos y practicar. Confirma tu correo para ver salas, competir y usar las operaciones con chapitas.');
  } else {
    showDialog(byId('account-button').textContent, 'Correo confirmado. Puedes explorar juegos, practicar y revisar las salas antes de reservar.');
  }
}

function showPractice() {
  const effects = 'a solas con bots, sin entrada, premios ni cambios en tus chapitas o ranking.';
  const copy = accountChoice.value === 'signed-out'
    ? `Inicia sesión para practicar ${effects}`
    : accountChoice.value === 'unverified'
      ? `Puedes practicar aunque tu correo siga sin confirmar: ${effects}`
      : `Practica ${effects}`;
  showDialog('Un rato para agarrarle el truco', copy, true);
  if (accountChoice.value !== 'signed-out') {
    const link = document.createElement('a');
    link.id = 'practice-sample';
    link.className = 'button secondary';
    link.href = `./practice.html?account=${accountChoice.value}`;
    link.textContent = 'Explorar práctica';
    byId('dialog-close').before(link);
  }
}

function showRooms() {
  if (accountChoice.value === 'signed-in') {
    location.href = './rooms.html';
    return;
  }
  let copy = 'Elige una sala y revisa sus condiciones antes de reservar. Ver salas no reserva tu lugar ni mueve una entrada.';
  if (accountChoice.value === 'unverified') {
    copy = 'Confirma tu correo para competir y ver salas. Mientras tanto, puedes explorar los juegos y practicar.';
  } else if (accountChoice.value === 'signed-out') {
    copy = 'Inicia sesión con correo confirmado para ver las salas y competir. Antes de reservar podrás revisar las condiciones y la entrada.';
  }
  showDialog('Primero, conoce la sala', copy, true);
}

function renderAccount() {
  const signedOut = accountChoice.value === 'signed-out';
  const name = longChoice.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : 'Arepita';
  byId('account-button').textContent = signedOut ? 'Entrar ↗' : name;
  byId('account-button').setAttribute('aria-label', signedOut ? 'Entrar' : `Perfil de ${name}`);
  byId('account-notice').hidden = accountChoice.value !== 'unverified';
  byId('welcome-copy').textContent = longChoice.checked
    ? 'Una partidita para estirar los reflejos, compartir con la gente y disfrutar el rato, aunque tu nombre de jugador sea larguísimo.'
    : 'Una partidita, un buen reto y ganas de pasarla bien.';
  byId('game-description').textContent = longChoice.checked
    ? 'Muévete con maña, recoge comida y encuentra tu espacio entre las serpientes de la arena. Si es tu primera vuelta, entra a Práctica y ve agarrándole el truco con calma.'
    : 'Muévete con maña, recoge comida y encuentra tu espacio en la arena.';
}

const messages = {
  empty: ['Todavía no hay juegos por aquí', 'Aún no tenemos juegos para mostrar. Vuelve al catálogo y prueba de nuevo.', 'Ver todos los juegos', '⌕'],
  error: ['No pudimos mostrar los juegos', 'Hubo un tropiezo al mostrar el catálogo. Intenta de nuevo para seguir explorando.', 'Volver a intentar', '!'],
  loading: ['Buscando tu próxima partida…', 'Muestra fija del estado de carga. Puedes mostrar el catálogo cuando quieras; no hay una descarga en curso.', 'Mostrar catálogo', '…'],
};

function renderCatalog() {
  const state = catalogChoice.value;
  const message = messages[state];
  byId('games-grid').hidden = Boolean(message);
  byId('catalog-message').hidden = !message;
  if (message) {
    ['message-title', 'message-copy', 'catalog-recovery', 'message-icon'].forEach((id, index) => {
      byId(id).textContent = message[index];
    });
  }
  const unavailable = state === 'unavailable';
  document.querySelectorAll('[data-action="practice"], [data-action="rooms"]').forEach(button => { button.disabled = unavailable; });
  byId('availability-text').textContent = unavailable ? 'No disponible por ahora' : 'Para jugar';
  byId('detail-unavailable').hidden = !unavailable;
  byId('catalog-feedback').hidden = !['partial', 'success', 'unavailable'].includes(state);
  byId('catalog-feedback').textContent = state === 'partial'
    ? 'ⓘ Puedes explorar Culebreo. Las próximas propuestas siguen en proyecto.'
    : state === 'success' ? '✓ Listo, ya puedes volver a explorar los juegos.' : 'ⓘ Culebreo no está disponible por ahora. Te esperamos de vuelta.';
}

function showView() {
  const detail = location.hash === '#culebreo';
  byId('catalog-view').hidden = detail;
  byId('game-view').hidden = !detail;
  document.title = detail ? 'Culebreo · Juegamuchachón' : 'Juegamuchachón · Juegos';
  (detail ? byId('detail-title') : byId('main')).focus({ preventScroll: true });
}

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  byId('main').focus();
});
byId('view-game').addEventListener('click', () => { location.hash = 'culebreo'; });
byId('back-to-games').addEventListener('click', () => { location.hash = 'juegos'; });
byId('catalog-recovery').addEventListener('click', () => {
  catalogChoice.value = catalogChoice.value === 'error' ? 'success' : 'available';
  renderCatalog();
  byId('view-game').focus();
});
byId('dialog-close').addEventListener('click', () => dialog.close());
accountChoice.addEventListener('change', renderAccount);
catalogChoice.addEventListener('change', renderCatalog);
longChoice.addEventListener('change', renderAccount);
window.addEventListener('hashchange', showView);
document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'account') showAccount();
    if (action === 'practice') showPractice();
    if (action === 'rooms') showRooms();
    if (action === 'ranking') showDialog('El ranking viene más adelante', 'Aquí verás la clasificación de las partidas. Practicar no suma al ranking. Por ahora puedes volver a escoger un juego.');
  });
});
renderAccount();
renderCatalog();
// Keep the skip link first in the initial keyboard order.
if (location.hash === '#culebreo') showView();
