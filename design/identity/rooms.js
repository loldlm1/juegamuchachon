import { lobbyPresentation } from './rooms-model.mjs';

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
const readChoice = byId('lobby-read');
const presentation = () => lobbyPresentation(phase, { ready, long: longChoice.checked, read: readChoice.value });

// Native editable geometry. Empty seats have + and a dashed outline; occupied seats
// have a person silhouette; unavailable seats have a cross. Text beside the diagram is authoritative.
function seatArt(occupied, closed = false) {
  return `<svg class="room-seat-art" viewBox="0 0 112 80" aria-hidden="true"><path d="M28 20H84V60H28Z" fill="none" stroke="currentColor" stroke-width="2" opacity=".6"/><path d="m49 40 7-7 7 7-7 7Z" fill="currentColor"/>${[[28,20],[84,20],[28,60],[84,60]].map(([x,y], index) => {
    const state = index < occupied ? 'occupied' : closed ? 'closed' : 'open';
    return `<g class="seat-${state}"><circle cx="${x}" cy="${y}" r="15"/><path d="${index < occupied ? `m${x-3} ${y-4}a3 3 0 1 0 6 0a3 3 0 1 0-6 0m-2 10q0-6 5-6t5 6Z` : closed ? `m${x-4} ${y-4} 8 8m-8 0 8-8` : `M${x-5} ${y}h10m-5-5v10`}"/></g>`;
  }).join('')}</svg>`;
}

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
    card.dataset.state = room.state;
    card.innerHTML = `<div class="room-card-top"><span class="room-number">SALA ${room.id}</span>${seatArt(room.state === 'full' ? 4 : 0, room.state === 'unavailable')}</div><div class="room-card-copy"><span class="status-chip"></span><h3 id="room-${room.id}-title"></h3><p></p><small class="seat-caption">${room.state === 'available' ? '0 ocupadas · 4 libres' : room.state === 'full' ? '4 ocupadas · 0 libres' : 'Reservas cerradas'}</small></div><button class="button secondary" type="button">Ver condiciones</button>`;
    card.querySelector('h3').textContent = roomName(room);
    card.querySelector('.status-chip').textContent = room.label;
    card.querySelector('p').textContent = room.copy;
    card.querySelector('button').addEventListener('click', () => { selected = room; setView('detail'); });
    byId('room-grid').append(card);
  });
}

function renderBalance() {
  const state = presentation();
  byId('available-balance').textContent = `${state.balance.available} chapitas`;
  byId('reserved-balance').textContent = `${state.balance.reserved} chapitas`;
  byId('reserved-help').textContent = state.held ? 'Apartadas para esta sala; todavía no van al bote' : state.committed ? 'Esta entrada ya pasó al bote' : 'No hay entradas apartadas en este ejemplo';
  byId('committed-entry').hidden = !state.committed;
  byId('balance-freshness').hidden = view !== 'lobby' || state.confirmed;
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
  const state = presentation();
  const moment = state.moment;
  byId('lobby-chip').textContent = moment[1];
  byId('lobby-room').textContent = roomName(selected);
  byId('lobby-status').textContent = moment[2];
  byId('lobby-note').textContent = moment[3];
  const held = state.held;
  byId('ready').hidden = !held;
  byId('leave').hidden = !held;
  byId('readiness-help').hidden = !held;
  byId('rejoin').hidden = phase !== 'started';
  byId('find-room').hidden = held || phase === 'started';
  byId('ready').textContent = ready ? 'Quitar Listo' : 'Marcar Listo';
  byId('ready').setAttribute('aria-pressed', String(ready));
  byId('participant-list').replaceChildren();
  byId('lobby-reading').textContent = state.reading;
  byId('lobby-reading').dataset.state = readChoice.value;
  byId('lobby-recovery').hidden = state.confirmed;
  byId('ready').disabled = !state.confirmed;
  byId('leave').disabled = !state.confirmed;
  byId('rejoin').disabled = !state.confirmed;
  byId('lobby-roster').hidden = !state.rows.length;
  byId('lobby-counts').textContent = `${state.counts.occupied} de 4 plazas · ${state.counts.connected} conectado${state.counts.connected === 1 ? '' : 's'} · ${state.committed ? 'plantel fijado' : `${state.counts.ready} listo${state.counts.ready === 1 ? '' : 's'}`}`;
  byId('lobby-seat-diagram').innerHTML = seatArt(state.counts.occupied, state.committed);
  state.rows.forEach((row, index) => {
    const participant = document.createElement('li');
    participant.dataset.self = String(row.self);
    const badge = document.createElement('span');
    badge.className = 'participant-badge'; badge.textContent = row.self ? 'A' : 'G'; badge.setAttribute('aria-hidden', 'true');
    const text = document.createElement('div'); text.className = 'participant-text';
    const title = document.createElement('strong');
    title.textContent = `${row.name}${row.self ? ' · Tú' : ''}`;
    const status = document.createElement('span');
    status.textContent = phase === 'started' ? `${row.connected ? '● Conectado' : '○ Sin conexión'} · plantel fijado` : `${row.connected ? '● Conectado' : '○ Sin conexión'} · ${row.ready ? '✓ Listo' : '— Sin marcar Listo'}`;
    const seat = document.createElement('span'); seat.className = 'participant-seat'; seat.textContent = `Plaza ${index + 1}`;
    text.append(title, status); participant.append(badge, text, seat); byId('participant-list').append(participant);
  });
}

function render() {
  byId('room-list').hidden = view !== 'list';
  byId('room-detail').hidden = view !== 'detail';
  byId('lobby').hidden = view !== 'lobby';
  byId('view-title').textContent = view === 'list' ? 'Escoge tu sala' : view === 'detail' ? 'Antes de reservar' : presentation().moment[0];
  byId('view-intro').textContent = view === 'list' ? 'Consulta las plazas y revisa las condiciones. Elegir una sala todavía no reserva nada.'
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
  readChoice.value = 'fresh';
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
byId('rejoin').addEventListener('click', () => { location.href = './competition.html'; });
phaseChoice.addEventListener('change', () => setMoment(phaseChoice.value));
listChoice.addEventListener('change', () => setView('list'));
longChoice.addEventListener('change', render);
readChoice.addEventListener('change', render);
byId('lobby-recovery').addEventListener('click', () => { readChoice.value = 'fresh'; render(); byId('lobby-reading').focus(); });
byId('list-recovery').addEventListener('click', () => { listChoice.value = 'success'; setView('list'); });
// Reuse saved offer terms and gameplay text; disclosures preserve the held moment.
byId('lobby-saved-terms').replaceChildren(...[...byId('offer-terms').children].map(element => element.cloneNode(true)));
byId('lobby-saved-rules').replaceChildren(...[...byId('game-rules').querySelectorAll('p')].map(paragraph => paragraph.cloneNode(true)));
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('main').focus(); });
render();
