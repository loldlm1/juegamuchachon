// Fixed local presentation fixtures, not room admission, transport or a game clock.
const moments = {
  before: ['Antes de reservar'],
  waiting: ['Tu plaza está reservada', 'En espera', 'Falta otra persona conectada para alcanzar el mínimo de 2. Tu entrada sigue reservada.', 'Puedes marcar Listo o salir y liberar la reserva antes del inicio.'],
  countdown: ['Nos estamos preparando', 'Cuenta regresiva', 'Inicio en 02:35 · 2 participantes conectados de un máximo de 4. Tu entrada sigue reservada.', 'Listo puede adelantar el inicio. Al vencer el plazo, la partida comienza aunque no todos estén listos. Nuevas entradas no alargan el plazo; bajar del mínimo lo reinicia.'],
  started: ['La partida ya comenzó', 'En curso · plantel cerrado', 'La entrada se comprometió una sola vez. Ya no se admiten nuevas entradas ni reemplazos.', 'El tiempo continúa aunque te desconectes. Volver a tu partida no cobra otra entrada y no garantiza devolución.'],
  cancelled: ['La sala fue cancelada', 'Cancelada antes del inicio', 'La sala se canceló antes de comenzar. Se liberaron tu plaza y las 100 chapitas reservadas, sin comisión. No es un premio ni una devolución de entrada comprometida.', 'Tus 500 chapitas de ejemplo vuelven a estar disponibles. Puedes buscar otra sala.'],
  released: ['Reserva liberada', 'Saliste antes del inicio', 'Se liberaron tu plaza y las 100 chapitas reservadas, sin comisión. No es un premio ni una devolución de entrada comprometida.', 'Tus 500 chapitas de ejemplo vuelven a estar disponibles. Puedes buscar otra sala.'],
  'connection-lost': ['Tu reserva se liberó', 'Sin reserva · antes del inicio', 'Antes del inicio se perdió la última conexión de tu cuenta. Se liberaron la plaza y las 100 chapitas reservadas, sin comisión.', 'Puedes consultar otra sala y revisar sus condiciones. No conservas una plaza de espera para reingresar.'],
};
const readings = {
  fresh: '✓ Sala de ejemplo actualizada.',
  loading: '◷ Consultando el estado de tu sala. Conservamos la última vista confirmada; todavía no podemos confirmar cambios.',
  partial: '! No pudimos confirmar toda la sala. Esta es la última vista confirmada; los nombres o conteos pueden haber cambiado.',
  stale: '◷ Última vista confirmada. La sala puede haber cambiado; vuelve a consultar antes de actuar.',
  error: '! No pudimos actualizar tu sala. Conservamos la última vista confirmada; el error no libera ni compromete una entrada.',
};
export function lobbyPresentation(phase, { ready = false, long = false, read = 'fresh' } = {}) {
  const held = phase === 'waiting' || phase === 'countdown';
  const committed = phase === 'started';
  const rows = [];
  if (held || committed) {
    rows.push({ name: long ? 'ArepitaConQuesoYGuasacacaDelÁvila' : 'Arepita', self: true, connected: true, ready: held && ready });
    if (phase !== 'waiting') rows.push({ name: 'Guayoyo', self: false, connected: !committed, ready: false });
  }
  return {
    held, committed, moment: moments[phase], rows,
    balance: { available: held || committed ? 400 : 500, reserved: held ? 100 : 0, committed: committed ? 100 : 0 },
    counts: { occupied: rows.length, connected: rows.filter(row => row.connected).length, ready: rows.filter(row => row.ready).length },
    confirmed: read === 'fresh', reading: readings[read],
  };
}
