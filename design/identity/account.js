const byId = id => document.getElementById(id);
const choice = byId('account-state');
const fixture = byId('account-fixture');
const longContent = byId('long-content');
const feedback = byId('account-feedback');
const panels = [...document.querySelectorAll('[data-panel]')];
const segmenter = new Intl.Segmenter('es', { granularity: 'grapheme' });
const views = {
  login: ['Entra a tu cuenta', 'Entra con tu usuario o correo y sigue encontrando tu próximo reto.', ['idle', 'invalid', 'submitting', 'error', 'confirmed']],
  register: ['Crea tu cuenta', 'Un nombre público, tu correo privado y una contraseña para entrar.', ['idle', 'invalid', 'submitting', 'sent', 'error']],
  verification: ['Confirma tu correo', 'Verifica la dirección que usarás para cuidar tu acceso y competir.', ['idle', 'invalid', 'submitting', 'sent', 'error', 'expired', 'confirm', 'confirmed', 'reauthenticate']],
  recovery: ['Recupera tu acceso', 'Solicita instrucciones para volver con una nueva contraseña.', ['idle', 'invalid', 'submitting', 'sent', 'error']],
  reset: ['Cambia tu contraseña', 'Usa el enlace de recuperación y después inicia sesión.', ['idle', 'invalid', 'submitting', 'expired', 'confirmed']],
  settings: ['Tu cuenta', 'Revisa tus datos y cuida el acceso a tu cuenta.', ['idle', 'invalid', 'submitting', 'sent', 'error', 'expired', 'confirm', 'confirmed', 'reauthenticate']],
  username: ['Un nombre para tu juego', 'Elige cómo te reconocerán en las partidas y el ranking.', ['idle', 'invalid', 'submitting', 'confirmed']],
};
const labels = { idle: 'Listo para completar', invalid: 'Validar campos', submitting: 'En proceso · muestra fija', sent: 'Solicitud recibida · muestra', error: 'No se pudo completar', expired: 'Enlace vencido o inválido', confirm: 'Enlace válido · confirmar', confirmed: 'Confirmado · muestra', reauthenticate: 'Acceso reciente requerido' };
const params = new URLSearchParams(location.search);
const allowedView = value => Object.hasOwn(views, value) ? value : 'login';
let view = allowedView(params.get('view'));
let currentEmail = 'arepita@example.invalid';
let currentUsername = 'Arepita_07';
fixture.value = ['unverified', 'older-terms'].includes(params.get('account')) ? params.get('account') : 'verified';
longContent.checked = params.get('long') === '1';

function validate(form, focus = true) {
  let first;
  for (const field of form.querySelectorAll('[data-rule]')) {
    const value = field.value;
    const bytes = new TextEncoder().encode(value).length;
    const characters = [...segmenter.segment(value)].length;
    let error = '';
    switch (field.dataset.rule) {
      case 'username':
        if (!/^[A-Za-z0-9_]{3,20}$/.test(value)) error = 'Usa de 3 a 20 letras de la A a la Z, números o guiones bajos.';
        break;
      case 'email':
        if (characters > 160 || !/^[^@,;\s\x00]+@[^@,;\s\x00]+$/u.test(value)) error = 'Revisa el correo: debe tener @, sin espacios, y hasta 160 caracteres.';
        if (view === 'settings' && value.toLowerCase() === currentEmail.toLowerCase()) error = 'Escribe un correo distinto al actual.';
        break;
      case 'password': {
        if (characters < 12 || characters > 72 || bytes > 72 || value.includes('\0')) error = 'Usa de 12 a 72 caracteres y hasta 72 bytes UTF-8, sin caracteres nulos.';
        break;
      }
      case 'login-password':
        if (!value || bytes > 72 || value.includes('\0')) error = 'Escribe tu contraseña de hasta 72 bytes, sin caracteres nulos.';
        break;
      case 'confirmation':
        if (!value || value !== form.querySelector('[data-rule="password"]').value) error = 'Las contraseñas deben coincidir.';
        break;
      case 'identifier':
        if (!value.trim() || bytes > 160 || value.includes('\0')) error = 'Escribe tu usuario o correo de hasta 160 bytes UTF-8.';
        break;
      case 'terms':
        if (!field.checked) error = 'Acepta los términos para crear tu cuenta.';
        break;
    }
    field.setAttribute('aria-invalid', String(Boolean(error)));
    const message = byId(`${field.id}-error`);
    message.textContent = error ? `! ${error}` : '';
    message.hidden = !error;
    if (error && !first) first = field;
  }
  if (first && focus) first.focus();
  return !first;
}

const messages = {
  login: { confirmed: '✓ Muestra de acceso correcto. No se inició sesión. Un correo sin confirmar permite explorar y practicar; confirma el correo antes de competir.', error: '! Usuario o contraseña inválidos. Revisa tus datos e intenta de nuevo.' },
  register: { sent: '✓ Muestra de cuenta creada y verificación solicitada. No se creó una cuenta ni se envió correo. Inicia sesión con tu contraseña para confirmar el enlace.', error: '! Muestra: la cuenta se creó, pero no pudimos confirmar el envío del correo. Puedes iniciar sesión con tu contraseña. Espera al menos un minuto antes de solicitar otra verificación. Aquí no se creó una cuenta ni se envió correo.' },
  verification: {
    sent: 'ⓘ Si la cuenta necesita verificación, puedes recibir un enlace de 7 días. Espera al menos un minuto antes de reenviar; también hay límites por hora y por día. Tu enlace anterior sigue vigente hasta caducar. Muestra: no se envió correo.',
    error: '! No pudimos confirmar el envío. Espera al menos un minuto antes de reenviar. Tu enlace anterior sigue vigente hasta caducar. Una falla de correo no habilita la competición sin confirmar.',
    expired: '! El enlace es inválido, caducó o ya fue usado. Los enlaces duran 7 días. Puedes solicitar otra verificación.',
    confirm: 'ⓘ Ejemplo de enlace válido. Inicia sesión en la cuenta de este correo y confirma el enlace en ese navegador. El enlace por sí solo no confirma el correo.',
    reauthenticate: 'ⓘ Inicia sesión en la cuenta de este correo y vuelve a confirmar el enlace. No se ha consumido. Muestra: no se inició sesión ni se confirmó un correo.',
    confirmed: '✓ Correo confirmado en esta muestra. Este paso no inicia sesión ni cambia tu contraseña. En la aplicación puedes continuar con tu sesión o iniciar sesión con tu contraseña.',
  },
  recovery: {
    sent: 'ⓘ Si la cuenta tiene un correo verificado, puedes recibir instrucciones. El enlace dura 15 minutos. Si no llega, intenta más tarde. Espera al menos un minuto antes de pedir otro; también hay límites por hora y por día. Tu enlace anterior sigue vigente hasta caducar. Muestra: no se envió correo.',
    error: '! Si no recibes instrucciones, intenta más tarde. Espera al menos un minuto antes de pedir otro enlace. Tu enlace anterior sigue vigente hasta caducar. Solo el correo verificado puede recibir instrucciones.',
  },
  reset: { expired: '! El enlace es inválido, caducó, ya fue usado o no corresponde a tu sesión. Dura 15 minutos. Solicita otro enlace para continuar.', confirmed: '✓ Muestra: contraseña guardada. En la aplicación tus sesiones anteriores se cerrarán. Inicia sesión con tu nueva contraseña. Aquí no se cambió ninguna contraseña.' },
  settings: { expired: '! El enlace de cambio de correo es inválido, caducó o ya fue usado. Dura 7 días. Conservas tu correo actual. Solicita un nuevo enlace desde Cambiar correo. Muestra: no cambió ninguna cuenta.', sent: 'ⓘ Muestra de confirmación solicitada al nuevo correo. Tu correo actual se conserva hasta que confirmes el cambio con acceso reciente. Abrir el enlace no cambia tu correo. Aquí no se envió correo.', error: '! No pudimos confirmar el envío. Vuelve a intentarlo más tarde y espera al menos un minuto antes de solicitar otro enlace. Conservas tu correo actual.', confirm: 'ⓘ Muestra del enlace para confirmar el nuevo correo. Tu acceso debe estar confirmado recientemente.', confirmed: '✓ Contraseña actualizada en esta muestra. No se guardó ningún cambio en una cuenta real.', reauthenticate: 'ⓘ Confirma tu acceso antes de cambiar el correo o la contraseña.' },
  username: { confirmed: '✓ Nombre guardado en esta muestra. Será público y no se podrá cambiar. Aquí no se modificó una cuenta.' },
};

function renderFixture() {
  byId('public-username').textContent = longContent.checked ? 'ArepitaConQuesoYGuasacacaDelÁvila' : currentUsername;
  byId('current-email').textContent = longContent.checked ? 'arepita.con.queso.y.guasacaca.para.revisar.el.espacio@example.invalid' : currentEmail;
  byId('email-proof').textContent = fixture.value === 'unverified' ? 'ⓘ Correo sin confirmar. Puedes explorar y practicar.' : '✓ Correo confirmado';
  byId('settings-chapitas').href = fixture.value === 'unverified' ? './account.html?view=verification&account=unverified' : './chapitas.html?account=signed-in';
  byId('settings-chapitas').textContent = fixture.value === 'unverified' ? 'Confirmar correo para usar chapitas' : 'Explorar mis chapitas';
  byId('accepted-terms').textContent = fixture.value === 'older-terms' ? 'Versión 2026-10-01 · 1 de noviembre de 2026, 10:00 UTC (datos de muestra)' : 'Versión 2026-11-02 · 3 de noviembre de 2026, 10:00 UTC (datos de muestra)';
}

function renderState(validationForm) {
  if (choice.value === 'invalid') {
    const forms = validationForm instanceof HTMLFormElement ? [validationForm] : [...byId(`${view}-panel`).querySelectorAll('form')];
    const valid = forms.map(form => validate(form, false)).every(Boolean);
    if (valid) choice.value = 'idle';
  }
  const value = choice.value;
  const busy = value === 'submitting';
  const locked = value === 'reauthenticate';
  const panel = byId(`${view}-panel`);
  for (const form of panel.querySelectorAll('form')) {
    form.setAttribute('aria-busy', String(busy));
    for (const button of form.querySelectorAll('button[type="submit"]')) {
      button.dataset.rest ||= button.textContent;
      button.textContent = busy ? button.dataset.busy : button.dataset.rest;
      button.disabled = busy || locked;
    }
  }
  feedback.hidden = value === 'idle';
  feedback.dataset.kind = ['error', 'expired', 'invalid'].includes(value) ? 'error' : 'info';
  feedback.textContent = value === 'invalid' ? '! Revisa los campos indicados para continuar.' : busy ? '… Muestra del estado en proceso. Conservamos tus datos mientras esperas.' : messages[view][value] || '';
  byId('fixture-status').hidden = !busy;
  byId('fixture-status').textContent = busy ? 'Muestra fija: No hay una solicitud en curso. Cambia el estado de muestra para continuar.' : '';
  byId('verification-confirm').hidden = view !== 'verification' || value !== 'confirm';
  byId('verification-form').hidden = view === 'verification' && ['confirm', 'confirmed', 'reauthenticate'].includes(value);
  byId('reset-form').hidden = view === 'reset' && value === 'expired';
  byId('reset-recovery').hidden = view !== 'reset' || value !== 'expired';
  byId('email-confirm').hidden = view !== 'settings' || value !== 'confirm';
  byId('reauthenticate').hidden = !locked;
  renderNext();
}

function renderView(nextView, state = 'idle', focus = false) {
  view = allowedView(nextView);
  panels.forEach(panel => { panel.hidden = panel.dataset.panel !== view; });
  byId('account-title').textContent = views[view][0];
  byId('account-stage').textContent = { login: 'ACCESO', register: 'REGISTRO', verification: 'VERIFICACIÓN', recovery: 'RECUPERACIÓN', reset: 'NUEVA CONTRASEÑA', settings: 'MI CUENTA', username: 'NOMBRE PÚBLICO' }[view];
  byId('account-intro-copy').textContent = views[view][1];
  document.title = `${views[view][0]} · Juegamuchachón`;
  choice.replaceChildren(...views[view][2].map(value => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = labels[value];
    return option;
  }));
  choice.value = views[view][2].includes(state) ? state : 'idle';
  document.querySelectorAll('.specimen-nav a').forEach(link => {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  renderState();
  if (focus) byId('account-title').focus();
}

function viewURL(nextView) {
  const query = new URLSearchParams({ view: nextView });
  query.set('account', fixture.value);
  if (longContent.checked) query.set('long', '1');
  return `?${query}`;
}

function renderNext() {
  const next = byId('account-next');
  next.replaceChildren();
  const value = choice.value;
  const makeLink = (label, destination, localView = false) => {
    const link = document.createElement('a');
    link.className = 'account-link';
    link.textContent = label;
    if (localView) link.dataset.view = destination;
    link.href = localView ? viewURL(destination) : destination;
    next.append(link);
  };
  if (view === 'login' && value === 'confirmed') {
    makeLink('Ver cuenta de muestra', 'settings', true);
    makeLink('Explorar práctica de muestra', './practice.html?account=unverified');
    // A local login result never establishes mailbox proof or an authenticated session.
    makeLink('Confirmar correo para competir', 'verification', true);
  } else if (view === 'register' && ['sent', 'error'].includes(value)) {
    makeLink('Iniciar sesión con contraseña', 'login', true);
  } else if ((view === 'verification' && ['confirmed', 'reauthenticate'].includes(value)) || (view === 'reset' && value === 'confirmed')) {
    makeLink('Iniciar sesión con contraseña', 'login', true);
  } else if (view === 'username' && value === 'confirmed') {
    makeLink('Ver cuenta de muestra', 'settings', true);
  }
  next.hidden = !next.childElementCount;
}

function retainIdentifier(nextView) {
  const from = view === 'register' ? byId('register-email') : byId(`${view}-identifier`);
  const to = byId(`${nextView}-identifier`);
  if (from && to) to.value = from.value;
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-view]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  retainIdentifier(link.dataset.view);
  history.pushState(null, '', viewURL(link.dataset.view));
  renderView(link.dataset.view, 'idle', true);
});
window.addEventListener('popstate', () => renderView(new URLSearchParams(location.search).get('view'), 'idle', true));
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); byId('main').focus(); });
document.querySelectorAll('form').forEach(form => form.addEventListener('submit', event => {
  event.preventDefault();
  if (!validate(form)) {
    choice.value = 'invalid';
    renderState(form);
    return;
  }
  if (view === 'username') {
    currentUsername = byId('incomplete-username').value;
    renderFixture();
  }
  choice.value = form.dataset.success;
  renderState();
  feedback.focus();
}));
choice.addEventListener('change', renderState);
fixture.addEventListener('change', () => { renderFixture(); renderNext(); });
longContent.addEventListener('change', renderFixture);
byId('confirm-verification').addEventListener('click', () => { choice.value = 'confirmed'; renderState(); feedback.focus(); });
byId('confirm-email').addEventListener('click', () => {
  if (!validate(byId('email-form'))) { choice.value = 'invalid'; renderState(byId('email-form')); return; }
  currentEmail = byId('settings-email').value;
  if (fixture.value === 'unverified') fixture.value = 'verified';
  renderFixture();
  choice.value = 'idle';
  renderState();
  feedback.hidden = false;
  feedback.textContent = '✓ Correo actualizado en esta muestra. No cambió ninguna cuenta real.';
  feedback.focus();
});
byId('read-terms').addEventListener('click', () => { byId('terms-dialog').showModal(); byId('terms-title').focus(); });
byId('close-terms').addEventListener('click', () => byId('terms-dialog').close());
renderFixture();
renderView(view, params.get('state'));
