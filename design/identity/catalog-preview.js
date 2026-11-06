import { previewMode, previewFrame } from './catalog-preview-model.mjs';

let activePreview;

// A single owned scene, moved between two hosts. The shared kit owns all art geometry.
export function createCatalogPreview(root) {
  activePreview?.dispose();
  const svg = root.querySelector('svg');
  const fallback = root.querySelector('.preview-fallback');
  const pause = root.querySelector('[data-preview-pause]');
  const staticChoice = root.querySelector('input');
  const retry = root.querySelector('[data-preview-retry]');
  const status = root.querySelector('[data-preview-status]');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { ready:false, failed:false, paused:false, staticChoice:false, reduced:media.matches, visible:false, pageVisible:!document.hidden, attached:true };
  let frame = 0, elapsed = 0, last = null, groups = [], generation = 0, observer, disposed = false;
  const messages = { loading:'Preparando la vista previa. Puedes elegir cómo jugar.', error:'No pudimos mostrar la vista previa. La imagen fija y las acciones siguen disponibles.', static:'Imagen fija. La animación no es necesaria para conocer el juego.', paused:'Vista previa pausada.', suspended:'Vista previa detenida mientras no está visible.', running:'Escena local de muestra. No es una partida en directo.' };
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; last = null; }
  function draw(time) { previewFrame(time).forEach(([x,y],i) => groups[i].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)); }
  function fail() { state.failed = true; update(); }
  function tick(now) {
    frame = 0;
    if (disposed || previewMode(state) !== 'running') return;
    elapsed += last === null ? 0 : Math.min(now-last, 50); last = now;
    try { draw(elapsed); frame = requestAnimationFrame(tick); } catch { fail(); }
  }
  function update() {
    if (disposed) return;
    const mode = previewMode(state);
    root.dataset.mode = mode;
    status.textContent = messages[mode];
    fallback.hidden = state.ready && !state.failed;
    svg.toggleAttribute('hidden', !state.ready || state.failed);
    retry.hidden = !state.failed;
    pause.disabled = !state.ready || state.failed || state.reduced || state.staticChoice;
    pause.textContent = ({ loading:'Preparando vista previa', error:'Vista previa no disponible', static:'Animación desactivada', paused:'Reanudar vista previa' })[mode] || 'Pausar vista previa';
    pause.setAttribute('aria-pressed', String(state.paused));
    if (mode !== 'running') stop();
    else if (!frame) {
      try { frame = requestAnimationFrame(tick); } catch { fail(); }
    }
  }
  function observe() {
    observer?.disconnect();
    state.visible = false;
    observer = new IntersectionObserver(entries => { state.visible = entries[0].isIntersecting; update(); }, { threshold:0.05 });
    observer.observe(svg.parentElement);
  }
  async function prepare() {
    const current = ++generation;
    state.ready = false; state.failed = false; update();
    try {
      const kit = await import('./practice-art.js');
      await Promise.all(Object.values(kit.artSources).map(src => new Promise((resolve,reject) => {
        const image = new Image(); image.onload = () => image.decode().then(resolve,reject); image.onerror = reject; image.src = src;
      })));
      if (disposed || current !== generation) return;
      svg.replaceChildren(); kit.renderArenaBase(svg);
      const food = kit.artElement('g', { class:'preview-food' }, svg);
      const participants = kit.artElement('g', { class:'preview-participants' }, svg);
      kit.renderScene({participants,food,density:'sparse'});
      // Kit appends in back-to-front order: preserve each head/body as a single group.
      groups = [...participants.children];
      draw(elapsed); state.ready = true; update();
    } catch { if (!disposed && current === generation) fail(); }
  }
  function togglePause() { state.paused = !state.paused; update(); }
  function chooseStatic() { state.staticChoice = staticChoice.checked; update(); }
  function reducedChanged() { state.reduced = media.matches; update(); }
  function visibility() { state.pageVisible = !document.hidden; update(); }
  function hide() { state.attached = false; observer?.disconnect(); stop(); update(); }
  function restore() { state.attached = true; state.pageVisible = !document.hidden; observe(); update(); }
  function resize() { if (state.attached) { observe(); update(); } }
  pause.addEventListener('click', togglePause); staticChoice.addEventListener('change', chooseStatic); retry.addEventListener('click', prepare);
  media.addEventListener('change', reducedChanged); document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', hide); window.addEventListener('pageshow', restore); window.addEventListener('resize', resize); window.addEventListener('orientationchange', resize);
  observe(); prepare();
  const controller = {
    move(host) { if (disposed) return; state.attached = Boolean(host); stop(); observer.disconnect(); if(host) { host.append(root); observe(); } update(); },
    dispose() {
      if (disposed) return;
      disposed = true; ++generation; stop(); observer.disconnect();
      pause.removeEventListener('click',togglePause); staticChoice.removeEventListener('change',chooseStatic); retry.removeEventListener('click',prepare);
      media.removeEventListener('change',reducedChanged); document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',hide); window.removeEventListener('pageshow',restore); window.removeEventListener('resize',resize); window.removeEventListener('orientationchange',resize);
      svg.replaceChildren(); root.dataset.mode = 'disposed';
      if (activePreview === controller) activePreview = null;
    },
  };
  activePreview = controller;
  return controller;
}
