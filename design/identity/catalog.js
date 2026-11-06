import { createCatalogPreview } from './catalog-preview.js';
import { createRankingController } from './ranking-controller.mjs';
import { createFixtureReader } from './ranking-fixtures.mjs';
const byId = id => document.getElementById(id);
const accountChoice = byId('account-state');
const catalogChoice = byId('catalog-state');
const longChoice = byId('long-content');
const dialog = byId('local-dialog');
const preview = createCatalogPreview(byId('catalog-preview'));
let dialogTrigger;
let ranking;
const rankingReader = createFixtureReader({ scenario: () => byId('ranking-scenario').value, outcome: () => byId('data-state').value });
const ownIdentity = () => accountChoice.value === 'signed-out' ? null : 'A';
function ensureRanking() {
  if (!ranking) ranking = createRankingController({
    root: byId('ranking-component'), reader: rankingReader, ownId: ownIdentity(), longNames: () => longChoice.checked,
    onRender: () => { byId('read-count').textContent = `${rankingReader.count} lecturas locales · ${rankingReader.pending} retenidas · sin consultas al servidor`; },
  });
}


function showDialog(title, copy, returnToGame = false) {
  byId('practice-sample')?.remove();
  byId('account-sample')?.remove();
  byId('chapitas-sample')?.remove();
  byId('dialog-title').textContent = title;
  byId('dialog-copy').textContent = copy;
  byId('dialog-close').textContent = returnToGame ? 'Volver al juego' : 'Cerrar';
  dialogTrigger = document.activeElement;
  dialog.showModal();
  byId('dialog-title').focus();
}

function showAccount() {
  if (accountChoice.value === 'signed-out') {
    showDialog('Qué bueno verte por aquí', 'Inicia sesión para competir y practicar. Explora los juegos con calma y escoge tu próximo reto.');
  } else if (accountChoice.value === 'unverified') {
    showDialog(byId('account-button').textContent, 'Correo sin confirmar. Puedes explorar los juegos y practicar. Confirma tu correo para ver salas, competir y usar las operaciones con chapitas.');
  } else {
    showDialog(byId('account-button').textContent, 'Correo confirmado. Puedes explorar juegos, practicar y revisar las salas antes de reservar.');
    const link = document.createElement('a');
    link.id = 'chapitas-sample';
    link.className = 'button secondary';
    link.href = './chapitas.html?account=signed-in';
    link.textContent = 'Ver mis chapitas';
    byId('dialog-close').before(link);
  }
  const link = document.createElement('a');
  link.id = 'account-sample';
  link.className = 'button secondary';
  const signedOut = accountChoice.value === 'signed-out';
  link.href = signedOut ? './account.html?view=login' : `./account.html?view=settings&account=${accountChoice.value === 'unverified' ? 'unverified' : 'verified'}${longChoice.checked ? '&long=1' : ''}`;
  link.textContent = signedOut ? 'Explorar acceso' : 'Explorar mi cuenta';
  byId('dialog-close').before(link);
}

function addAccountNext() {
  const link = document.createElement('a');
  link.id = 'account-sample';
  link.className = 'button secondary';
  const unverified = accountChoice.value === 'unverified';
  link.href = unverified ? './account.html?view=verification&account=unverified' : './account.html?view=login';
  link.textContent = unverified ? 'Confirmar correo' : 'Explorar acceso';
  byId('dialog-close').before(link);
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
  } else {
    addAccountNext();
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
  addAccountNext();
}

function showChapitas() {
  if (accountChoice.value === 'signed-in') {
    location.href = './chapitas.html?account=signed-in';
    return;
  }
  showDialog('Tus chapitas, con acceso confirmado', accountChoice.value === 'unverified'
    ? 'Confirma tu correo para consultar el saldo y usar las operaciones con chapitas. Mientras tanto, puedes explorar los juegos y practicar.'
    : 'Inicia sesión con correo confirmado para consultar y usar tus chapitas de prueba. Puedes seguir explorando los juegos.');
  addAccountNext();
}

function renderAccount() {
  const signedOut = accountChoice.value === 'signed-out';
  const name = longChoice.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : 'Arepita';
  byId('account-button').textContent = signedOut ? 'Entrar ↗' : name;
  byId('account-button').setAttribute('aria-label', signedOut ? 'Entrar' : `Perfil de ${name}`);
  byId('account-notice').hidden = accountChoice.value !== 'unverified';
  byId('welcome-copy').textContent = longChoice.checked
    ? 'Encuentra tu espacio en la arena, practica a tu ritmo y revisa las condiciones antes de elegir una sala para competir.'
    : 'Entra a la arena. Encuentra tu espacio.';
  byId('game-description').textContent = longChoice.checked
    ? 'Recoge comida, encuentra tu espacio entre cuerpos cada vez más largos y decide cuándo usar el impulso. Si es tu primera vuelta, practica a tu ritmo.'
    : 'Recoge comida, encuentra tu espacio y decide cuándo usar el impulso.';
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
  syncPreview();
  if (message) {
    ['message-title', 'message-copy', 'catalog-recovery', 'message-icon'].forEach((id, index) => {
      byId(id).textContent = message[index];
    });
  }
  const unavailable = state === 'unavailable';
  document.querySelectorAll('[data-action="practice"], [data-action="rooms"]').forEach(button => { button.disabled = unavailable; });
  byId('availability-text').textContent = unavailable ? 'No disponible por ahora' : 'Disponible';
  byId('detail-unavailable').hidden = !unavailable;
  byId('catalog-feedback').hidden = !['partial', 'success', 'unavailable'].includes(state);
  byId('catalog-feedback').textContent = state === 'partial'
    ? 'ⓘ Puedes explorar Culebreo. Las próximas propuestas siguen en proyecto.'
    : state === 'success' ? '✓ Listo, ya puedes volver a explorar los juegos.' : 'ⓘ Culebreo no está disponible por ahora. Te esperamos de vuelta.';
}

const futureConcepts = {
  corredera: {
    title: 'Corredera', genre: 'Carreras de obstáculos',
    short: 'Una propuesta con ganas de carrera. Todavía estamos dándole forma.',
    long: 'Una propuesta de carreras de obstáculos con energía para compartir. La estamos pensando con calma; por ahora puedes conocer su ilustración y volver a los juegos disponibles.',
    alt: 'Personaje coral y ámbar de gesto confiado entre formas escultóricas azules: ilustración conceptual de Corredera',
  },
  'pinta-la-zona': {
    title: 'Pinta la Zona', genre: 'Captura de territorio',
    short: 'Una propuesta para darle color al encuentro. Por ahora, sigue en proyecto.',
    long: 'Una propuesta de captura de territorio para darle color al encuentro. La estamos pensando con calma; por ahora puedes conocer su ilustración y volver a los juegos disponibles.',
    alt: 'Personaje turquesa facetado de gesto sereno sobre planos abstractos de color: ilustración conceptual de Pinta la Zona',
  },
};

// A missing illustration never removes the proposal's name, status or next action.
function bindFutureArtwork() {
  document.querySelectorAll('.future-art, .future-detail-art').forEach(picture => {
    const image = picture.querySelector('img');
    const fallback = picture.nextElementSibling;
    const update = () => {
      const failed = image.complete && image.naturalWidth === 0;
      picture.hidden = failed;
      fallback.hidden = !failed;
    };
    image.addEventListener('load', update);
    image.addEventListener('error', update);
    if (image.complete) update();
  });
  const title = byId('future-title-art');
  const updateTitle = () => {
    const failed = title.complete && title.naturalWidth === 0;
    title.hidden = failed;
    byId('future-title-text').classList.toggle('visually-hidden', !failed);
  };
  title.addEventListener('load', updateTitle);
  title.addEventListener('error', updateTitle);
  if (title.complete) updateTitle();
}

function renderFutureConcept() {
  document.querySelectorAll('[data-future-description]').forEach(element => {
    const concept = futureConcepts[element.dataset.futureDescription];
    element.textContent = longChoice.checked ? concept.long : concept.short;
  });
  const key = location.hash.slice(1);
  const concept = Object.hasOwn(futureConcepts, key) ? futureConcepts[key] : null;
  if (!concept) return false;
  byId('future-title-text').textContent = concept.title;
  byId('future-title-art').src = `./exports/${key}-title.svg`;
  byId('future-genre').textContent = concept.genre;
  byId('future-description').textContent = longChoice.checked ? concept.long : concept.short;
  byId('future-cover').src = `./exports/${key}-cover.webp`;
  byId('future-cover-small').srcset = `./exports/${key}-cover-small.webp`;
  byId('future-cover').alt = concept.alt;
  byId('future-next-copy').textContent = catalogChoice.value === 'unavailable'
    ? 'Culebreo tampoco está disponible por ahora. Puedes conocerlo y volver más adelante.'
    : 'Mientras esta idea toma forma, puedes conocer Culebreo y sus opciones.';
  return concept;
}

function syncPreview() {
  const detail = location.hash === '#culebreo';
  const future = Object.hasOwn(futureConcepts, location.hash.slice(1));
  preview.move(future || (!detail && messages[catalogChoice.value]) ? null : byId(detail ? 'detail-preview-slot' : 'catalog-preview-slot'));
}

function showView() {
  const detail = location.hash === '#culebreo';
  const future = renderFutureConcept();
  byId('catalog-view').hidden = detail || Boolean(future);
  byId('game-view').hidden = !detail;
  byId('future-view').hidden = !future;
  if (detail) ensureRanking();
  syncPreview();
  document.title = detail ? 'Culebreo · Juegamuchachón' : future ? `${future.title} · Juegamuchachón` : 'Juegamuchachón · Juegos';
  (detail ? byId('detail-title') : future ? byId('future-detail-title') : byId('main')).focus({ preventScroll: !future });
}

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  byId('main').focus();
});
byId('view-game').addEventListener('click', () => { location.hash = 'culebreo'; });
function returnFromFutureConcept() { location.hash = 'juegos'; }
byId('future-back').addEventListener('click', returnFromFutureConcept);
byId('back-to-games').addEventListener('click', () => { location.hash = 'juegos'; });
byId('catalog-recovery').addEventListener('click', () => {
  catalogChoice.value = catalogChoice.value === 'error' ? 'success' : 'available';
  renderCatalog();
  byId('view-game').focus();
});
byId('dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => dialogTrigger?.focus());
accountChoice.addEventListener('change', () => { renderAccount(); ranking?.reset(ownIdentity()); });
catalogChoice.addEventListener('change', renderCatalog);
catalogChoice.addEventListener('change', renderFutureConcept);
longChoice.addEventListener('change', renderAccount);
longChoice.addEventListener('change', () => ranking?.render());
longChoice.addEventListener('change', renderFutureConcept);
window.addEventListener('hashchange', showView);
byId('apply-ranking-scenario').addEventListener('click', () => { if (location.hash === '#culebreo') { ensureRanking(); ranking.reset(ownIdentity()); } });
byId('release-ranking-read').addEventListener('click', () => { rankingReader.release(); ranking?.render(); });
window.catalogRankingReview = Object.freeze({ release: (index = 0) => { rankingReader.release(index); ranking?.render(); }, get reads() { return rankingReader.count; }, get pending() { return rankingReader.pending; } });
document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'account') showAccount();
    if (action === 'chapitas') showChapitas();
    if (action === 'practice') showPractice();
    if (action === 'rooms') showRooms();
    if (action === 'ranking') location.href = './ranking.html';
  });
});
byId('retired-treatment-notice').hidden = new URLSearchParams(location.search).get('treatment') !== 'clean';
bindFutureArtwork();
renderAccount();
renderCatalog();
// Keep the skip link first in the initial keyboard order.
if (location.hash === '#culebreo' || Object.hasOwn(futureConcepts, location.hash.slice(1))) showView();
