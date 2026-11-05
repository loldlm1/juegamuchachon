// Bounded design fixtures only. No requests, persistence, money or game runtime.
const byId = id => document.getElementById(id);
const rooms = [
  { id: '01', name: 'Una vuelta con la gente', state: 'available', label: 'Disponible · 0 de 4', copy: 'Hay espacio para sumarte. Revisa la entrada y las reglas antes de reservar.' },
  { id: '02', name: 'La mesa está completa', state: 'full', label: 'Llena · 4 de 4', copy: 'Todas las plazas están ocupadas. Puedes revisar sus condiciones o escoger otra sala.' },
  { id: '03', name: 'Nos vemos en la próxima', state: 'unavailable', label: 'No disponible', copy: 'Esta oferta no admite nuevas reservas. Las condiciones siguen visibles para consultarlas.' },
];
let selected = rooms[0];
let phase = 'before';
let view = 'list';
let ready = false;
const phaseChoice = byId('phase-state');
const listChoice = byId('list-state');
const longChoice = byId('long-content');
const messages = {
  empty: ['Todavía no hay salas', 'No hay salas para mostrar en este momento. Puedes volver a consultar o regresar a Culebreo.', 'Volver a consultar'],
  loading: ['Buscando sala para ti…', 'Muestra fija de carga; no hay una consulta en curso. Puedes mostrar las salas de ejemplo cuando quieras.', 'Mostrar salas'],
  error: ['No pudimos mostrar las salas', 'Hubo un tropiezo al cargar esta lista de ejemplo. Vuelve a intentar para consultar las salas.', 'Volver a intentar'],
};
const moments = {
  waiting: ['Tu plaza está reservada', 'En espera', 'Falta otra persona conectada para alcanzar el mínimo de 2. Tu entrada sigue reservada.', 'Puedes marcar Listo o salir y liberar la reserva antes del inicio.'],
  countdown: ['Nos estamos preparando', 'Cuenta regresiva', 'Inicio en 02:35 · 2 participantes conectados de un máximo de 4. Tu entrada sigue reservada.', 'El plazo ya empezó. Listo puede adelantar el inicio; al vencer el plazo, la partida comienza aunque no todos estén listos.'],
  started: ['La partida ya comenzó', 'En curso · plantel cerrado', 'La entrada se comprometió una sola vez. Ya no se admiten nuevas entradas ni reemplazos.', 'El tiempo continúa aunque te desconectes. Volver a tu partida no cobra otra entrada y no garantiza devolución.'],
  cancelled: ['La sala fue cancelada', 'Cancelada antes del inicio', 'La sala se canceló antes de comenzar. Se liberaron tu plaza y las 100 chapitas reservadas, sin comisión. No es un premio ni una devolución de entrada comprometida.', 'Tus 500 chapitas de ejemplo vuelven a estar disponibles. Puedes buscar otra sala.'],
  released: ['Reserva liberada', 'Saliste antes del inicio', 'Se liberaron tu plaza y las 100 chapitas reservadas, sin comisión. No es un premio ni una devolución de entrada comprometida.', 'Tus 500 chapitas de ejemplo vuelven a estar disponibles. Puedes buscar otra sala.'],
};

function roomName(room) {
  return `Sala ${room.id} · ${longChoice.checked ? 'Una vuelta larguísima con ArepitaConQuesoYGuasacacaDelÁvila y toda la gente del barrio' : room.name}`;
}

function renderList() {
  const message = messages[listChoice.value];
  byId('room-grid').hidden = Boolean(message);
  byId('list-message').hidden = !message;
  if (message) {
    ['list-message-title', 'list-message-copy', 'list-recovery'].forEach((id, index) => { byId(id).textContent = message[index]; });
  }
  byId('list-feedback').hidden = !['partial', 'success'].includes(listChoice.value);
  byId('list-feedback').textContent = listChoice.value === 'partial'
    ? 'ⓘ Solo pudimos mostrar parte de las salas. Puedes revisar la oferta visible o volver a consultar.'
    : '✓ Lista de ejemplo recuperada. Revisa las condiciones antes de reservar.';
  byId('room-grid').replaceChildren();
  const visibleRooms = listChoice.value === 'partial' ? rooms.slice(0, 1) : rooms;
  visibleRooms.forEach(room => {
    const card = document.createElement('article');
    card.className = 'room-card';
    card.setAttribute('aria-labelledby', `room-${room.id}-title`);
    // Only fixed, source-controlled SVG/markup enters this template. Names use textContent.
    card.innerHTML = `<div class="room-card-top"><span class="room-number" aria-hidden="true">${room.id}</span><svg class="room-seat-art" viewBox="0 0 44 44" fill="none" aria-hidden="true"><rect x="14" y="14" width="16" height="16" rx="5" stroke="currentColor" stroke-width="2"/><circle cx="22" cy="6" r="3" fill="currentColor"/><circle cx="38" cy="22" r="3" fill="currentColor"/><circle cx="22" cy="38" r="3" fill="currentColor"/><circle cx="6" cy="22" r="3" fill="currentColor"/></svg></div><h3 id="room-${room.id}-title"></h3><span class="status-chip"></span><p></p><button class="button secondary" type="button">Ver condiciones</button>`;
    card.querySelector('h3').textContent = roomName(room);
    card.querySelector('.status-chip').textContent = room.label;
    card.querySelector('p').textContent = room.copy;
    card.querySelector('button').addEventListener('click', () => { selected = room; setView('detail'); });
    byId('room-grid').append(card);
  });
}

function renderBalance() {
  const held = ['waiting', 'countdown'].includes(phase);
  const committed = phase === 'started';
  byId('available-balance').textContent = `${held || committed ? 400 : 500} chapitas`;
  byId('reserved-balance').textContent = `${held ? 100 : 0} chapitas`;
  byId('reserved-help').textContent = held ? 'Apartadas para esta sala; todavía no van al bote' : committed ? 'Esta entrada ya pasó al bote' : 'No hay entradas apartadas en este ejemplo';
  byId('committed-entry').hidden = !committed;
}

function renderDetail() {
  byId('selected-room').textContent = roomName(selected);
  byId('reserve').disabled = selected.state !== 'available';
  byId('room-availability').textContent = selected.state === 'full'
    ? '⊘ Sala llena. No quedan plazas; vuelve a salas para elegir otra.'
    : selected.state === 'unavailable' ? '⊘ No admite nuevas reservas. Vuelve a salas para consultar otra oferta.'
      : '✓ Hay plaza disponible en esta muestra. Revisar las condiciones todavía no reserva tu entrada.';
}

function renderLobby() {
  const moment = moments[phase];
  byId('lobby-chip').textContent = moment[1];
  byId('lobby-room').textContent = roomName(selected);
  byId('lobby-status').textContent = moment[2];
  byId('lobby-note').textContent = moment[3];
  const held = ['waiting', 'countdown'].includes(phase);
  byId('ready').hidden = !held;
  byId('leave').hidden = !held;
  byId('readiness-help').hidden = !held;
  byId('rejoin').hidden = phase !== 'started';
  byId('find-room').hidden = held || phase === 'started';
  byId('ready').textContent = ready ? 'Quitar Listo' : 'Marcar Listo';
  byId('ready').setAttribute('aria-pressed', String(ready));
  byId('participant-list').replaceChildren();
  const names = phase === 'waiting' ? ['Arepita'] : ['Arepita', 'Guayoyo'];
  if (held || phase === 'started') names.forEach((name, index) => {
    const participant = document.createElement('li');
    const badge = document.createElement('span');
    badge.className = 'participant-badge'; badge.textContent = String(index + 1).padStart(2, '0'); badge.setAttribute('aria-hidden', 'true');
    const text = document.createElement('div'); text.className = 'participant-text';
    const title = document.createElement('strong');
    title.textContent = `${index === 0 && longChoice.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : name}${index === 0 ? ' · Tú' : ''}`;
    const status = document.createElement('span');
    status.textContent = phase === 'started' ? 'Participante del plantel fijado' : index === 0 && ready ? '✓ Listo · conectado' : '○ Sin marcar Listo · conectado';
    text.append(title, status); participant.append(badge, text); byId('participant-list').append(participant);
  });
}

function render() {
  byId('room-list').hidden = view !== 'list';
  byId('room-detail').hidden = view !== 'detail';
  byId('lobby').hidden = view !== 'lobby';
  byId('view-title').textContent = view === 'list' ? 'Escoge tu sala' : view === 'detail' ? 'Antes de reservar' : moments[phase][0];
  byId('view-intro').textContent = view === 'list' ? 'Mira quiénes están y revisa las condiciones. Elegir una sala todavía no reserva nada.'
    : view === 'detail' ? 'Conoce la entrada, el plazo y el reparto. Tú decides después de revisarlos.' : 'Tu entrada y estas condiciones siguen visibles en cada momento.';
  renderBalance(); renderList(); renderDetail();
  if (view === 'lobby') renderLobby();
}

function setView(next) {
  view = next;
  if (next !== 'lobby') { phase = 'before'; phaseChoice.value = 'before'; ready = false; }
  byId('reservation-error').hidden = true;
  render();
  byId('view-title').focus({ preventScroll: true });
  byId('main').scrollIntoView({ behavior: 'instant', block: 'start' });
}

function setMoment(next) {
  phase = next; ready = false; selected = rooms[0]; phaseChoice.value = next;
  setView(next === 'before' ? 'detail' : 'lobby');
}

byId('back-to-rooms').addEventListener('click', () => setView('list'));
byId('find-room').addEventListener('click', () => setView('list'));
byId('reserve').addEventListener('click', () => {
  if (byId('reservation-result').value === 'error') { byId('reservation-error').hidden = false; return; }
  setMoment('waiting');
});
byId('ready').addEventListener('click', () => { ready = !ready; renderLobby(); });
byId('leave').addEventListener('click', () => setMoment('released'));
byId('rejoin').addEventListener('click', () => byId('game-pending').showModal());
byId('pending-close').addEventListener('click', () => byId('game-pending').close());
phaseChoice.addEventListener('change', () => setMoment(phaseChoice.value));
listChoice.addEventListener('change', () => setView('list'));
longChoice.addEventListener('change', render);
byId('list-recovery').addEventListener('click', () => { listChoice.value = 'success'; setView('list'); });
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('main').focus(); });
render();
